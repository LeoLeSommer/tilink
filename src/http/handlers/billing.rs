use laravel::config::Section;
use laravel::http::IntoResponse;
use laravel::http::client;
use laravel::model::{row, update};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::Deserialize;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

use crate::config::services::Stripe;
use crate::models::{Page as PageRecord, Subscription, User};

#[derive(Deserialize)]
struct CheckoutRequest {
    interval: Option<String>,
}

pub async fn checkout(stripe: Section<Stripe>, request: Request) -> laravel::Result<Response> {
    let Some(user): Option<User> = request.user().await? else {
        return Ok(error(401, "unauthenticated"));
    };

    let interval = request
        .content()
        .and_then(|bytes| serde_json::from_slice::<CheckoutRequest>(bytes).ok())
        .and_then(|input| input.interval);
    let price = match interval.as_deref() {
        Some("monthly") => stripe.price_monthly.trim(),
        Some("annual") => stripe.price_annual.trim(),
        _ => return Ok(error(422, "invalid_interval")),
    };

    if stripe.secret_key.trim().is_empty() || price.is_empty() {
        return Ok(error(503, "billing_unconfigured"));
    }

    let base = stripe.api_base.trim().trim_end_matches('/');
    let app_url = laravel::config().app.url.trim_end_matches('/').to_owned();
    let page = PageRecord::first_where(PageRecord::owner_id.eq(user.id as i64)).await?;
    let path = match page {
        Some(page) => format!("/{}", page.slug),
        None => "/onboarding/slug".to_owned(),
    };
    let user_id = user.id.to_string();
    let fields = [
        ("mode", "subscription".to_owned()),
        ("line_items[0][price]", price.to_owned()),
        ("line_items[0][quantity]", "1".to_owned()),
        ("subscription_data[trial_period_days]", "14".to_owned()),
        ("subscription_data[metadata][user_id]", user_id.clone()),
        ("metadata[user_id]", user_id.clone()),
        ("client_reference_id", user_id),
        ("customer_email", user.email.clone()),
        ("allow_promotion_codes", "true".to_owned()),
        ("success_url", format!("{app_url}{path}?premium=success")),
        ("cancel_url", format!("{app_url}{path}?premium=cancel")),
    ];
    let response = client::post(format!("{base}/v1/checkout/sessions"))
        .token(&stripe.secret_key)
        .form(fields)
        .ensure_successful()
        .await?;
    let session: Value = response.json()?;
    match session["url"].as_str() {
        Some(url) => Ok(Json(json!({ "url": url })).into_response()),
        None => Ok(error(502, "stripe_error")),
    }
}

pub async fn portal(stripe: Section<Stripe>, request: Request) -> laravel::Result<Response> {
    let Some(user): Option<User> = request.user().await? else {
        return Ok(error(401, "unauthenticated"));
    };

    let subscription = Subscription::first_where(Subscription::user_id.eq(user.id as i64)).await?;
    let Some(customer_id) = subscription
        .and_then(|subscription| subscription.stripe_customer_id)
        .filter(|id| !id.trim().is_empty())
    else {
        return Ok(error(409, "no_subscription"));
    };

    if stripe.secret_key.trim().is_empty() {
        return Ok(error(503, "billing_unconfigured"));
    }

    let base = stripe.api_base.trim().trim_end_matches('/');
    let app_url = laravel::config().app.url.trim_end_matches('/').to_owned();
    let response = client::post(format!("{base}/v1/billing_portal/sessions"))
        .token(&stripe.secret_key)
        .form([("customer", customer_id), ("return_url", format!("{app_url}/premium"))])
        .ensure_successful()
        .await?;
    let session: Value = response.json()?;
    match session["url"].as_str() {
        Some(url) => Ok(Json(json!({ "url": url })).into_response()),
        None => Ok(error(502, "stripe_error")),
    }
}

pub async fn webhook(stripe: Section<Stripe>, request: Request) -> laravel::Result<Response> {
    if stripe.webhook_secret.trim().is_empty() {
        return Ok(error(503, "billing_unconfigured"));
    }

    let Some(payload) = request.content() else {
        return Ok(error(400, "invalid_signature"));
    };
    let Some(signature) = request.header("stripe-signature") else {
        return Ok(error(400, "invalid_signature"));
    };

    let now = laravel::now().timestamp().as_second();
    if !verify_signature(&stripe.webhook_secret, signature, payload, now) {
        return Ok(error(400, "invalid_signature"));
    }

    let Ok(event) = serde_json::from_slice::<Value>(payload) else {
        return Ok(error(400, "invalid_payload"));
    };
    let deleted = match event["type"].as_str() {
        Some("customer.subscription.created" | "customer.subscription.updated") => false,
        Some("customer.subscription.deleted") => true,
        _ => return Ok(received()),
    };

    let object = &event["data"]["object"];
    let Some(subscription_id) = object["id"].as_str().filter(|id| !id.is_empty()) else {
        return Ok(received());
    };
    let user_id = match &object["metadata"]["user_id"] {
        Value::String(id) => id.parse::<i64>().ok(),
        Value::Number(number) => number.as_i64(),
        _ => None,
    };
    let Some(user_id) = user_id else {
        return Ok(received());
    };
    if User::find(user_id).await?.is_none() {
        return Ok(received());
    }

    let status = if deleted {
        "canceled".to_owned()
    } else {
        object["status"].as_str().unwrap_or_default().to_owned()
    };
    let interval = match object["items"]["data"][0]["price"]["recurring"]["interval"].as_str() {
        Some("month") => "monthly",
        Some("year") => "annual",
        _ => "",
    }
    .to_owned();
    let price_id = object["items"]["data"][0]["price"]["id"].as_str().map(str::to_owned);
    let current_period_end = object["items"]["data"][0]["current_period_end"]
        .as_i64()
        .or_else(|| object["current_period_end"].as_i64())
        .and_then(|seconds| Timestamp::from_second(seconds).ok());
    let cancel_at_period_end = object["cancel_at_period_end"].as_bool().unwrap_or(false);
    let stripe_customer_id = object["customer"].as_str().map(str::to_owned);
    let is_active = status == "active";

    let existing = Subscription::first_where(Subscription::user_id.eq(user_id)).await?;
    let same_subscription = existing
        .as_ref()
        .is_some_and(|subscription| subscription.stripe_subscription_id.as_deref() == Some(subscription_id));
    let activated_at = if same_subscription {
        existing.and_then(|subscription| subscription.activated_at)
    } else {
        None
    };

    let rows = row!([Subscription {
        user_id,
        stripe_customer_id,
        stripe_subscription_id: Some(subscription_id.to_owned()),
        status,
        interval,
        price_id,
        current_period_end,
        cancel_at_period_end,
    }]);
    Subscription::upsert(
        rows,
        [Subscription::user_id],
        (
            Subscription::stripe_customer_id,
            Subscription::stripe_subscription_id,
            Subscription::status,
            Subscription::interval,
            Subscription::price_id,
            Subscription::current_period_end,
        ),
    )
    .await?;

    let subscription = Subscription::query().filter(Subscription::user_id.eq(user_id));
    update!(subscription {
        cancel_at_period_end,
        activated_at,
    })
    .await?;

    if is_active {
        let unactivated = Subscription::query()
            .filter(Subscription::stripe_subscription_id.eq(subscription_id))
            .filter(Subscription::activated_at.is_null());
        update!(unactivated {
            activated_at: laravel::now()
        })
        .await?;
    }

    Ok(received())
}

fn received() -> Response {
    Json(json!({ "received": true })).into_response()
}

fn error(status: u16, code: &str) -> Response {
    Json(json!({ "error": code })).with_status(status)
}

fn verify_signature(secret: &str, header: &str, payload: &[u8], now: i64) -> bool {
    let mut timestamp: Option<i64> = None;
    let mut signatures: Vec<&str> = Vec::new();
    for part in header.split(',') {
        let Some((key, value)) = part.trim().split_once('=') else {
            continue;
        };
        match key.trim() {
            "t" => timestamp = value.trim().parse::<i64>().ok(),
            "v1" => signatures.push(value.trim()),
            _ => {}
        }
    }

    let Some(timestamp) = timestamp else {
        return false;
    };
    if now.abs_diff(timestamp) > 300 {
        return false;
    }

    let expected = hmac_sha256_hex(secret.as_bytes(), timestamp, payload);
    signatures
        .iter()
        .any(|signature| constant_time_eq(signature.as_bytes(), expected.as_bytes()))
}

fn hmac_sha256_hex(key: &[u8], timestamp: i64, payload: &[u8]) -> String {
    let mut block = [0u8; 64];
    if key.len() > block.len() {
        block[..32].copy_from_slice(&Sha256::digest(key));
    } else {
        block[..key.len()].copy_from_slice(key);
    }

    let mut message = timestamp.to_string().into_bytes();
    message.push(b'.');
    message.extend_from_slice(payload);

    let mut ipad = [0x36u8; 64];
    let mut opad = [0x5cu8; 64];
    for i in 0..block.len() {
        ipad[i] ^= block[i];
        opad[i] ^= block[i];
    }
    let mut inner = Vec::with_capacity(block.len() + message.len());
    inner.extend_from_slice(&ipad);
    inner.extend_from_slice(&message);
    let digest = Sha256::digest(&inner);

    let mut outer = Vec::with_capacity(opad.len() + digest.len());
    outer.extend_from_slice(&opad);
    outer.extend_from_slice(&digest);

    hex::encode(Sha256::digest(&outer))
}

fn constant_time_eq(left: &[u8], right: &[u8]) -> bool {
    if left.len() != right.len() {
        return false;
    }

    let difference = left
        .iter()
        .zip(right)
        .fold(0u8, |difference, (left, right)| difference | (left ^ right));

    difference == 0
}
