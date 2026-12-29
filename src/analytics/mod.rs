mod geoip;

use laravel::db::{self, col, excluded, values};
use laravel::prelude::*;
use laravel::str::Uuid;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};
use url::Url;

use crate::config::services::Analytics;

pub const ATTRIBUTION_SESSION_KEY: &str = "attribution";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Attribution {
    pub source: String,
    pub medium: String,
    pub campaign: String,
    pub referrer_host: String,
}

impl Attribution {
    pub fn from_request(request: &Request) -> Self {
        Self {
            source: campaign_param(request, "utm_source", 64),
            medium: campaign_param(request, "utm_medium", 64),
            campaign: campaign_param(request, "utm_campaign", 96),
            referrer_host: referrer_host(request),
        }
    }
}

pub async fn record_page_view(page_id: Uuid, day: Date, referrer_host: &str, country: &str) -> laravel::Result<()> {
    db::table("page_view_days")
        .upsert(
            values! {
                page_id: page_id,
                day: day,
                referrer_host: referrer_host,
                country: country,
                count: 1,
            },
            ["page_id", "day", "referrer_host", "country"],
            values! { count: col("page_view_days.count") + excluded("count") },
        )
        .await?;

    Ok(())
}

pub async fn record_link_click(page_id: Uuid, card_id: &str, day: Date) -> laravel::Result<()> {
    db::table("link_click_days")
        .upsert(
            values! {
                page_id: page_id,
                card_id: card_id,
                day: day,
                count: 1,
            },
            ["page_id", "card_id", "day"],
            values! { count: col("link_click_days.count") + excluded("count") },
        )
        .await?;

    Ok(())
}

pub async fn record_site_visit(day: Date, visit: &Attribution) -> laravel::Result<()> {
    db::table("site_visit_days")
        .upsert(
            values! {
                day: day,
                source: visit.source.as_str(),
                medium: visit.medium.as_str(),
                campaign: visit.campaign.as_str(),
                referrer_host: visit.referrer_host.as_str(),
                count: 1,
            },
            ["day", "source", "medium", "campaign", "referrer_host"],
            values! { count: col("site_visit_days.count") + excluded("count") },
        )
        .await?;

    Ok(())
}

pub async fn prune(cutoff: Date) -> laravel::Result<()> {
    db::table("page_view_days")
        .filter(col("day").lt(cutoff))
        .delete()
        .await?;
    db::table("link_click_days")
        .filter(col("day").lt(cutoff))
        .delete()
        .await?;
    db::table("site_visit_days")
        .filter(col("day").lt(cutoff))
        .delete()
        .await?;

    Ok(())
}

pub fn has_campaign_params(request: &Request) -> bool {
    let Some(query) = request.uri().query() else {
        return false;
    };

    url::form_urlencoded::parse(query.as_bytes())
        .any(|(key, _)| key == "utm_source" || key == "utm_medium" || key == "utm_campaign")
}

pub fn session_attribution(session: &Session) -> Option<Attribution> {
    session.get::<Attribution>(ATTRIBUTION_SESSION_KEY).map(|mut visit| {
        visit.source = visit.source.chars().take(64).collect();
        visit.medium = visit.medium.chars().take(64).collect();
        visit.campaign = visit.campaign.chars().take(96).collect();
        visit.referrer_host = visit.referrer_host.chars().take(255).collect();
        visit
    })
}

pub fn referrer_host(request: &Request) -> String {
    let Some(header) = request.header("referer") else {
        return String::new();
    };
    let Ok(url) = Url::parse(header) else {
        return String::new();
    };
    let Some(host) = url.host_str() else {
        return String::new();
    };
    let host = normalize_host(host);

    if host.is_empty() || host == normalize_host(&request.host()) || app_host().is_some_and(|own| own == host) {
        return String::new();
    }

    host
}

pub fn client_country(request: &Request) -> String {
    let analytics = laravel::config().section::<Analytics>().clone();

    geoip::country(request.ip(), &analytics.geoip_db_path)
}

fn campaign_param(request: &Request, name: &str, max_chars: usize) -> String {
    let value = request.uri().query().and_then(|query| {
        url::form_urlencoded::parse(query.as_bytes())
            .filter(|(key, _)| key == name)
            .map(|(_, value)| value.into_owned())
            .last()
    });

    value.unwrap_or_default().trim().chars().take(max_chars).collect()
}

fn normalize_host(host: &str) -> String {
    let lower = host.trim().to_ascii_lowercase();

    lower.strip_prefix("www.").unwrap_or(&lower).to_owned()
}

fn app_host() -> Option<String> {
    let config = laravel::config();
    let url = Url::parse(&config.app.url).ok()?;

    url.host_str().map(normalize_host)
}
