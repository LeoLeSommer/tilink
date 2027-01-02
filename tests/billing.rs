use app::models::{Page, Subscription, User};
use app::pages::document::PageDocument;
use laravel::http::Method;
use laravel::http::client;
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::{Timestamp, ToSpan};
use serde_json::json;
use sha2::{Digest, Sha256};

const SECRET_KEY: &str = "***";
const WEBHOOK_SECRET: &str = "whsec_test_secret";
const API_BASE: &str = "https://stripe.test";

fn billing_app() -> Application {
    app::testing::configure()
        .with_envs([
            ("STRIPE_SECRET_KEY", SECRET_KEY),
            ("STRIPE_WEBHOOK_SECRET", WEBHOOK_SECRET),
            ("STRIPE_PRICE_MONTHLY", "price_monthly_test"),
            ("STRIPE_PRICE_ANNUAL", "price_annual_test"),
            ("STRIPE_API_BASE", API_BASE),
        ])
        .create()
}

fn unconfigured_app() -> Application {
    app::testing::configure()
        .with_envs([
            ("STRIPE_SECRET_KEY", ""),
            ("STRIPE_WEBHOOK_SECRET", ""),
            ("STRIPE_PRICE_MONTHLY", ""),
            ("STRIPE_PRICE_ANNUAL", ""),
            ("STRIPE_API_BASE", API_BASE),
        ])
        .create()
}

fn period_end(offset_seconds: i64) -> Timestamp {
    Timestamp::from_second(laravel::now().timestamp().as_second() + offset_seconds).expect("a valid timestamp")
}

async fn seed_subscription(user: &User, status: &str, end: Option<Timestamp>) -> laravel::Result<Subscription> {
    create!(Subscription {
        user_id: user.id as i64,
        stripe_customer_id: None::<String>,
        stripe_subscription_id: None::<String>,
        status: status,
        interval: "monthly",
        price_id: None::<String>,
        current_period_end: end,
        cancel_at_period_end: false,
    })
    .await
}

fn sign(secret: &str, timestamp: i64, body: &str) -> String {
    let mut block = [0u8; 64];
    if secret.len() > 64 {
        block[..32].copy_from_slice(&Sha256::digest(secret.as_bytes()));
    } else {
        block[..secret.len()].copy_from_slice(secret.as_bytes());
    }
    let mut ipad = [0x36u8; 64];
    let mut opad = [0x5cu8; 64];
    for i in 0..64 {
        ipad[i] ^= block[i];
        opad[i] ^= block[i];
    }
    let mut inner = ipad.to_vec();
    inner.extend_from_slice(format!("{timestamp}.{body}").as_bytes());
    let digest = Sha256::digest(&inner);
    let mut outer = opad.to_vec();
    outer.extend_from_slice(&digest);

    format!("t={timestamp},v1={}", hex::encode(Sha256::digest(&outer)))
}

fn subscription_event(
    event_type: &str,
    subscription_id: &str,
    user_id: Option<&str>,
    status: &str,
    interval: &str,
    end: i64,
    cancel_at_period_end: bool,
) -> String {
    subscription_payload(
        event_type,
        subscription_id,
        "cus_test",
        user_id,
        status,
        interval,
        end,
        cancel_at_period_end,
    )
}

#[allow(clippy::too_many_arguments)]
fn subscription_payload(
    event_type: &str,
    subscription_id: &str,
    customer_id: &str,
    user_id: Option<&str>,
    status: &str,
    interval: &str,
    end: i64,
    cancel_at_period_end: bool,
) -> String {
    let metadata = match user_id {
        Some(user_id) => json!({ "user_id": user_id }),
        None => json!({}),
    };
    let recurring = if interval == "annual" { "year" } else { "month" };

    json!({
        "id": "evt_test",
        "type": event_type,
        "data": {
            "object": {
                "id": subscription_id,
                "customer": customer_id,
                "status": status,
                "metadata": metadata,
                "items": {
                    "data": [{
                        "price": { "id": format!("price_{interval}"), "recurring": { "interval": recurring } },
                        "current_period_end": end
                    }]
                },
                "cancel_at_period_end": cancel_at_period_end
            }
        }
    })
    .to_string()
}

fn legacy_subscription_event(subscription_id: &str, user_id: &str, status: &str, end: i64) -> String {
    json!({
        "id": "evt_legacy",
        "type": "customer.subscription.created",
        "data": {
            "object": {
                "id": subscription_id,
                "customer": "cus_legacy",
                "status": status,
                "metadata": { "user_id": user_id },
                "items": { "data": [{ "price": { "id": "price_monthly", "recurring": { "interval": "month" } } }] },
                "current_period_end": end,
                "cancel_at_period_end": false
            }
        }
    })
    .to_string()
}

async fn post_webhook(app: &Application, body: &str, header: Option<String>) -> laravel::testing::TestResponse {
    let mut request = app
        .post("/stripe/webhook")
        .header("content-type", "application/json")
        .body(body.to_owned());
    if let Some(header) = header {
        request = request.header("stripe-signature", header);
    }
    request.await
}

#[laravel::test]
async fn premium_entitlement_follows_subscription_status_and_period(app: Application) -> laravel::Result<()> {
    for status in ["trialing", "active", "past_due"] {
        let user = User::factory().create().await?;
        seed_subscription(&user, status, Some(period_end(3_600))).await?;
        assert!(user.premium().await?, "{status} with a future period grants premium");
    }

    let canceled = User::factory().create().await?;
    seed_subscription(&canceled, "canceled", Some(period_end(3_600))).await?;
    assert!(!canceled.premium().await?);

    let expired = User::factory().create().await?;
    seed_subscription(&expired, "active", Some(period_end(-3_600))).await?;
    assert!(!expired.premium().await?);

    let missing = User::factory().create().await?;
    assert!(!missing.premium().await?);

    app.assert_database_count("subscriptions", 5).await;

    Ok(())
}

#[laravel::test]
async fn checkout_rejects_guests(app: Application) {
    app.post("/premium/checkout")
        .json(json!({ "interval": "monthly" }))
        .await
        .assert_status(401);
}

#[laravel::test(app = billing_app)]
async fn checkout_rejects_unknown_intervals(app: Application) -> laravel::Result<()> {
    let http = client::fake().with(
        "*/v1/checkout/sessions",
        json!({ "url": "https://checkout.stripe.com/cs_test" }),
    );
    let user = User::factory().create().await?;

    app.post("/premium/checkout")
        .acting_as(&user)
        .json(json!({ "interval": "weekly" }))
        .await
        .assert_status(422)
        .assert_json(json!({ "error": "invalid_interval" }));

    app.post("/premium/checkout")
        .acting_as(&user)
        .json(json!({}))
        .await
        .assert_status(422)
        .assert_json(json!({ "error": "invalid_interval" }));

    http.assert_nothing_sent();

    Ok(())
}

#[laravel::test(app = unconfigured_app)]
async fn checkout_requires_billing_configuration(app: Application) -> laravel::Result<()> {
    let http = client::fake();
    let user = User::factory().create().await?;

    app.post("/premium/checkout")
        .acting_as(&user)
        .json(json!({ "interval": "monthly" }))
        .await
        .assert_status(503)
        .assert_json(json!({ "error": "billing_unconfigured" }));

    http.assert_nothing_sent();

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn checkout_creates_a_monthly_stripe_session(app: Application) -> laravel::Result<()> {
    let http = client::fake().with(
        "*/v1/checkout/sessions",
        json!({ "url": "https://checkout.stripe.com/c/pay/cs_monthly" }),
    );
    let user = User::factory().create().await?;
    let app_url = laravel::config().app.url.trim_end_matches('/').to_owned();
    create!(Page {
        slug: "lea",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    app.post("/premium/checkout")
        .acting_as(&user)
        .json(json!({ "interval": "monthly" }))
        .await
        .assert_ok()
        .assert_json(json!({ "url": "https://checkout.stripe.com/c/pay/cs_monthly" }));

    let user_id = user.id.to_string();
    http.assert_sent(|request| {
        let data = request.data();
        let fields = data.as_object().expect("a form body");
        request.method() == Method::POST
            && request.url() == format!("{API_BASE}/v1/checkout/sessions")
            && request.has_header("authorization", &format!("Bearer {SECRET_KEY}"))
            && fields.len() == 11
            && data["mode"] == "subscription"
            && data["line_items[0][price]"] == "price_monthly_test"
            && data["line_items[0][quantity]"] == "1"
            && data["subscription_data[trial_period_days]"] == "14"
            && data["subscription_data[metadata][user_id]"] == user_id
            && data["metadata[user_id]"] == user_id
            && data["client_reference_id"] == user_id
            && data["customer_email"] == user.email
            && data["allow_promotion_codes"] == "true"
            && data["success_url"] == format!("{app_url}/lea?premium=success")
            && data["cancel_url"] == format!("{app_url}/lea?premium=cancel")
            && !fields.contains_key("payment_method_collection")
    });

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn checkout_sends_users_without_a_page_to_onboarding(app: Application) -> laravel::Result<()> {
    let http = client::fake().with(
        "*/v1/checkout/sessions",
        json!({ "url": "https://checkout.stripe.com/c/pay/cs_annual" }),
    );
    let user = User::factory().create().await?;
    let app_url = laravel::config().app.url.trim_end_matches('/').to_owned();

    app.post("/premium/checkout")
        .acting_as(&user)
        .json(json!({ "interval": "annual" }))
        .await
        .assert_ok()
        .assert_json(json!({ "url": "https://checkout.stripe.com/c/pay/cs_annual" }));

    http.assert_sent(|request| {
        let data = request.data();
        request.method() == Method::POST
            && data["line_items[0][price]"] == "price_annual_test"
            && data["subscription_data[trial_period_days]"] == "14"
            && data["success_url"] == format!("{app_url}/onboarding/slug?premium=success")
            && data["cancel_url"] == format!("{app_url}/onboarding/slug?premium=cancel")
            && data["allow_promotion_codes"] == "true"
    });

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn portal_requires_a_subscription_customer(app: Application) -> laravel::Result<()> {
    let http = client::fake();
    let user = User::factory().create().await?;

    app.post("/premium/portal")
        .acting_as(&user)
        .await
        .assert_status(409)
        .assert_json(json!({ "error": "no_subscription" }));

    seed_subscription(&user, "active", Some(period_end(3_600))).await?;

    app.post("/premium/portal")
        .acting_as(&user)
        .await
        .assert_status(409)
        .assert_json(json!({ "error": "no_subscription" }));

    http.assert_nothing_sent();

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn portal_creates_a_billing_portal_session(app: Application) -> laravel::Result<()> {
    let http = client::fake().with(
        "*/v1/billing_portal/sessions",
        json!({ "url": "https://billing.stripe.com/p/session_test" }),
    );
    let user = User::factory().create().await?;
    let app_url = laravel::config().app.url.trim_end_matches('/').to_owned();
    create!(Subscription {
        user_id: user.id as i64,
        stripe_customer_id: Some("cus_test".to_owned()),
        stripe_subscription_id: Some("sub_test".to_owned()),
        status: "active".to_owned(),
        interval: "monthly".to_owned(),
        price_id: Some("price_monthly_test".to_owned()),
        current_period_end: Some(period_end(3_600)),
        cancel_at_period_end: false,
    })
    .await?;

    app.post("/premium/portal")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_json(json!({ "url": "https://billing.stripe.com/p/session_test" }));

    http.assert_sent(|request| {
        let data = request.data();
        request.method() == Method::POST
            && request.url() == format!("{API_BASE}/v1/billing_portal/sessions")
            && request.has_header("authorization", &format!("Bearer {SECRET_KEY}"))
            && data["customer"] == "cus_test"
            && data["return_url"] == format!("{app_url}/premium")
    });

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_rejects_invalid_signatures(app: Application) -> laravel::Result<()> {
    let now = laravel::now().timestamp().as_second();
    let body = subscription_event(
        "customer.subscription.created",
        "sub_test",
        Some("1"),
        "trialing",
        "monthly",
        now + 86_400,
        false,
    );

    post_webhook(&app, &body, None)
        .await
        .assert_status(400)
        .assert_json(json!({ "error": "invalid_signature" }));

    post_webhook(&app, &body, Some(format!("t={now},v1=deadbeef")))
        .await
        .assert_status(400)
        .assert_json(json!({ "error": "invalid_signature" }));

    let stale = now - 301;
    let stale_header = sign(WEBHOOK_SECRET, stale, &body);
    post_webhook(&app, &body, Some(stale_header))
        .await
        .assert_status(400)
        .assert_json(json!({ "error": "invalid_signature" }));

    app.assert_database_count("subscriptions", 0).await;

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_upserts_subscriptions_through_the_lifecycle(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let user_id = user.id.to_string();
    let now = laravel::now().timestamp().as_second();

    let created = subscription_event(
        "customer.subscription.created",
        "sub_lifecycle",
        Some(&user_id),
        "trialing",
        "monthly",
        now + 86_400,
        false,
    );
    post_webhook(&app, &created, Some(sign(WEBHOOK_SECRET, now, &created)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_lifecycle"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.user_id, user.id as i64);
    assert_eq!(row.stripe_customer_id.as_deref(), Some("cus_test"));
    assert_eq!(row.status, "trialing");
    assert_eq!(row.interval, "monthly");
    assert_eq!(row.price_id.as_deref(), Some("price_monthly"));
    assert_eq!(row.current_period_end.map(Timestamp::as_second), Some(now + 86_400));
    assert!(!row.cancel_at_period_end);

    post_webhook(&app, &created, Some(sign(WEBHOOK_SECRET, now, &created)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));
    app.assert_database_count("subscriptions", 1).await;

    let updated = subscription_event(
        "customer.subscription.updated",
        "sub_lifecycle",
        Some(&user_id),
        "active",
        "annual",
        now + 2_592_000,
        true,
    );
    post_webhook(&app, &updated, Some(sign(WEBHOOK_SECRET, now, &updated)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_lifecycle"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.status, "active");
    assert_eq!(row.interval, "annual");
    assert_eq!(row.price_id.as_deref(), Some("price_annual"));
    assert_eq!(row.current_period_end.map(Timestamp::as_second), Some(now + 2_592_000));
    assert!(row.cancel_at_period_end);
    app.assert_database_count("subscriptions", 1).await;

    let deleted = subscription_event(
        "customer.subscription.deleted",
        "sub_lifecycle",
        Some(&user_id),
        "active",
        "annual",
        now + 2_592_000,
        false,
    );
    post_webhook(&app, &deleted, Some(sign(WEBHOOK_SECRET, now, &deleted)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_lifecycle"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.status, "canceled");
    app.assert_database_count("subscriptions", 1).await;

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_sets_activated_at_once_and_never_moves_it(app: Application) -> laravel::Result<()> {
    app.freeze_second();
    let user = User::factory().create().await?;
    let user_id = user.id.to_string();
    let period_end = laravel::now().timestamp().as_second() + 86_400;

    let trialing = subscription_event(
        "customer.subscription.created",
        "sub_activation",
        Some(&user_id),
        "trialing",
        "monthly",
        period_end,
        false,
    );
    let now = laravel::now().timestamp().as_second();
    post_webhook(&app, &trialing, Some(sign(WEBHOOK_SECRET, now, &trialing)))
        .await
        .assert_ok();

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_activation"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.activated_at.map(Timestamp::as_second), None);

    app.travel(1.hours());
    let active = subscription_event(
        "customer.subscription.updated",
        "sub_activation",
        Some(&user_id),
        "active",
        "monthly",
        period_end + 3_600,
        false,
    );
    let activated_second = laravel::now().timestamp().as_second();
    post_webhook(&app, &active, Some(sign(WEBHOOK_SECRET, activated_second, &active)))
        .await
        .assert_ok();

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_activation"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.activated_at.map(Timestamp::as_second), Some(activated_second));

    app.travel(2.hours());
    let active_again = subscription_event(
        "customer.subscription.updated",
        "sub_activation",
        Some(&user_id),
        "active",
        "annual",
        period_end + 86_400,
        true,
    );
    let later_second = laravel::now().timestamp().as_second();
    post_webhook(
        &app,
        &active_again,
        Some(sign(WEBHOOK_SECRET, later_second, &active_again)),
    )
    .await
    .assert_ok();

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_activation"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.activated_at.map(Timestamp::as_second), Some(activated_second));

    app.travel(1.hours());
    let deleted = subscription_event(
        "customer.subscription.deleted",
        "sub_activation",
        Some(&user_id),
        "active",
        "annual",
        period_end + 86_400,
        false,
    );
    let canceled_second = laravel::now().timestamp().as_second();
    post_webhook(&app, &deleted, Some(sign(WEBHOOK_SECRET, canceled_second, &deleted)))
        .await
        .assert_ok();

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_activation"))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.status, "canceled");
    assert_eq!(row.activated_at.map(Timestamp::as_second), Some(activated_second));

    let direct_user = User::factory().create().await?;
    let direct_active = subscription_event(
        "customer.subscription.created",
        "sub_direct_active",
        Some(&direct_user.id.to_string()),
        "active",
        "monthly",
        period_end + 86_400,
        false,
    );
    let now = laravel::now().timestamp().as_second();
    post_webhook(&app, &direct_active, Some(sign(WEBHOOK_SECRET, now, &direct_active)))
        .await
        .assert_ok();

    let row = Subscription::first_where(Subscription::stripe_subscription_id.eq("sub_direct_active"))
        .await?
        .expect("the direct active subscription row exists");
    assert_eq!(row.activated_at.map(Timestamp::as_second), Some(now));

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_ignores_unknown_users_and_unrelated_events(app: Application) -> laravel::Result<()> {
    let now = laravel::now().timestamp().as_second();

    let missing_user = subscription_event(
        "customer.subscription.created",
        "sub_unknown",
        Some("999999"),
        "active",
        "monthly",
        now + 86_400,
        false,
    );
    post_webhook(&app, &missing_user, Some(sign(WEBHOOK_SECRET, now, &missing_user)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let missing_metadata = subscription_event(
        "customer.subscription.created",
        "sub_no_meta",
        None,
        "active",
        "monthly",
        now + 86_400,
        false,
    );
    post_webhook(
        &app,
        &missing_metadata,
        Some(sign(WEBHOOK_SECRET, now, &missing_metadata)),
    )
    .await
    .assert_ok()
    .assert_json(json!({ "received": true }));

    let user = User::factory().create().await?;
    let unrelated = subscription_event(
        "invoice.paid",
        "sub_invoice",
        Some(&user.id.to_string()),
        "active",
        "monthly",
        now + 86_400,
        false,
    );
    post_webhook(&app, &unrelated, Some(sign(WEBHOOK_SECRET, now, &unrelated)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    app.assert_database_count("subscriptions", 0).await;

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_grants_premium_for_a_trialing_subscription_with_an_item_period_end(
    app: Application,
) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let user_id = user.id.to_string();
    let now = laravel::now().timestamp().as_second();
    let end = now + 86_400;
    create!(Page {
        slug: "lea",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    let body = subscription_event(
        "customer.subscription.created",
        "sub_trial",
        Some(&user_id),
        "trialing",
        "monthly",
        end,
        false,
    );
    post_webhook(&app, &body, Some(sign(WEBHOOK_SECRET, now, &body)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let row = Subscription::first_where(Subscription::user_id.eq(user.id as i64))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.current_period_end.map(Timestamp::as_second), Some(end));
    assert!(row.grants_premium());
    assert!(user.premium().await?);

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("premium", json!(true));

    app.get("/lea")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("branded", json!(false));

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_falls_back_to_the_legacy_top_level_period_end(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let now = laravel::now().timestamp().as_second();
    let end = now + 86_400;
    let body = legacy_subscription_event("sub_legacy", &user.id.to_string(), "active", end);

    post_webhook(&app, &body, Some(sign(WEBHOOK_SECRET, now, &body)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let row = Subscription::first_where(Subscription::user_id.eq(user.id as i64))
        .await?
        .expect("the subscription row exists");
    assert_eq!(row.current_period_end.map(Timestamp::as_second), Some(end));
    assert!(row.grants_premium());

    Ok(())
}

#[laravel::test(app = billing_app)]
async fn webhook_replaces_the_users_row_on_a_new_subscription_id(app: Application) -> laravel::Result<()> {
    app.freeze_second();
    let user = User::factory().create().await?;
    let user_id = user.id.to_string();
    let now = laravel::now().timestamp().as_second();

    let first = subscription_payload(
        "customer.subscription.created",
        "sub_first",
        "cus_first",
        Some(&user_id),
        "active",
        "monthly",
        now + 86_400,
        false,
    );
    post_webhook(&app, &first, Some(sign(WEBHOOK_SECRET, now, &first)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    let row = Subscription::first_where(Subscription::user_id.eq(user.id as i64))
        .await?
        .expect("the per-user subscription row exists");
    assert_eq!(row.stripe_subscription_id.as_deref(), Some("sub_first"));
    assert_eq!(row.activated_at.map(Timestamp::as_second), Some(now));

    app.travel(1.hours());
    let second_second = laravel::now().timestamp().as_second();
    let second = subscription_payload(
        "customer.subscription.created",
        "sub_second",
        "cus_second",
        Some(&user_id),
        "trialing",
        "annual",
        second_second + 86_400,
        true,
    );
    post_webhook(&app, &second, Some(sign(WEBHOOK_SECRET, second_second, &second)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    app.assert_database_count("subscriptions", 1).await;
    let row = Subscription::first_where(Subscription::user_id.eq(user.id as i64))
        .await?
        .expect("the per-user subscription row exists");
    assert_eq!(row.stripe_subscription_id.as_deref(), Some("sub_second"));
    assert_eq!(row.stripe_customer_id.as_deref(), Some("cus_second"));
    assert_eq!(row.status, "trialing");
    assert_eq!(row.interval, "annual");
    assert_eq!(row.price_id.as_deref(), Some("price_annual"));
    assert_eq!(
        row.current_period_end.map(Timestamp::as_second),
        Some(second_second + 86_400)
    );
    assert!(row.cancel_at_period_end);
    assert_eq!(row.activated_at.map(Timestamp::as_second), None);

    app.travel(1.hours());
    let active_second = laravel::now().timestamp().as_second();
    let active = subscription_payload(
        "customer.subscription.updated",
        "sub_second",
        "cus_second",
        Some(&user_id),
        "active",
        "annual",
        active_second + 2_592_000,
        false,
    );
    post_webhook(&app, &active, Some(sign(WEBHOOK_SECRET, active_second, &active)))
        .await
        .assert_ok()
        .assert_json(json!({ "received": true }));

    app.assert_database_count("subscriptions", 1).await;
    let row = Subscription::first_where(Subscription::user_id.eq(user.id as i64))
        .await?
        .expect("the per-user subscription row exists");
    assert_eq!(row.stripe_subscription_id.as_deref(), Some("sub_second"));
    assert_eq!(row.activated_at.map(Timestamp::as_second), Some(active_second));

    Ok(())
}

#[laravel::test]
async fn premium_prop_is_shared_with_inertia_pages(app: Application) -> laravel::Result<()> {
    let premium_user = User::factory().create().await?;
    seed_subscription(&premium_user, "active", Some(period_end(3_600))).await?;
    let free_user = User::factory().create().await?;

    app.get("/")
        .acting_as(&premium_user)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("premium", json!(true));

    app.get("/")
        .acting_as(&free_user)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("premium", json!(false));

    app.get("/")
        .await
        .assert_inertia()
        .component("Landing")
        .equals("premium", json!(false));

    Ok(())
}
