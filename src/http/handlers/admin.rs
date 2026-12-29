use std::collections::BTreeMap;

use laravel::db::{self, col};
use laravel::head::{self, Head};
use laravel::http::IntoResponse;
use laravel::inertia::{self, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::{Dates, Timestamp, ToSpan, civil::Date, tz::TimeZone};
use serde::Serialize;

use crate::http::admin::is_admin;
use crate::http::locale;
use crate::models::{AbuseReport, Page, User};

#[derive(Serialize)]
struct FunnelStep {
    key: &'static str,
    count: i64,
}

#[derive(Serialize)]
struct SourceRow {
    source: String,
    visits: i64,
    signups: i64,
    trials: i64,
    premiums: i64,
}

#[derive(Default)]
struct SourceTotals {
    visits: i64,
    signups: i64,
    trials: i64,
    premiums: i64,
}

#[derive(db::FromRow)]
struct SourceCount {
    source: Option<String>,
    total: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ReportRow {
    id: i64,
    page_slug: String,
    page_suspended: bool,
    reason: String,
    details: String,
    reporter_email: Option<String>,
    created_at: Timestamp,
}

pub async fn funnel(request: Request) -> laravel::Result<Response> {
    let Some(user): Option<User> = request.user().await? else {
        return Err(laravel::abort(404));
    };
    if !is_admin(&user) {
        return Err(laravel::abort(404));
    }

    let range_days = range_days(&request);
    let today = laravel::time::today();
    let start_day = today.minus((range_days - 1).days());
    // Both civil day buckets and timestamps use UTC calendar days; the end bound is tomorrow 00:00 UTC.
    let start_at = midnight_utc(start_day)?;
    let end_at = midnight_utc(today.plus(1.days()))?;

    let visits_total: Option<i64> = db::table("site_visit_days")
        .filter(col("day").ge(start_day) & col("day").le(today))
        .sum("count")
        .await?;

    let signups_total: u64 = db::table("users")
        .filter(col("created_at").ge(start_at) & col("created_at").lt(end_at))
        .count()
        .await?;

    let slugs_total: u64 = db::table("pages")
        .filter(col("owner_id").is_not_null() & col("created_at").ge(start_at) & col("created_at").lt(end_at))
        .count()
        .await?;

    let edited_total: u64 = db::table("pages")
        .filter(col("edited_at").ge(start_at) & col("edited_at").lt(end_at))
        .count()
        .await?;

    let trials_total: u64 = db::table("subscriptions")
        .filter(col("created_at").ge(start_at) & col("created_at").lt(end_at))
        .count()
        .await?;

    let premiums_total: u64 = db::table("subscriptions")
        .filter(col("activated_at").ge(start_at) & col("activated_at").lt(end_at))
        .count()
        .await?;

    let mut by_source: BTreeMap<String, SourceTotals> = BTreeMap::new();

    let visit_rows: Vec<SourceCount> = db::table("site_visit_days")
        .filter(col("day").ge(start_day) & col("day").le(today))
        .select(("source", col("count").sum().alias("total")))
        .group_by(["source"])
        .get()
        .await?;
    for row in visit_rows {
        by_source.entry(row.source.unwrap_or_default()).or_default().visits += row.total;
    }

    let signup_rows: Vec<SourceCount> = db::table("users")
        .filter(col("created_at").ge(start_at) & col("created_at").lt(end_at))
        .select(("acquisition_source as source", col("*").count().alias("total")))
        .group_by(["acquisition_source"])
        .get()
        .await?;
    for row in signup_rows {
        by_source.entry(row.source.unwrap_or_default()).or_default().signups += row.total;
    }

    let trial_rows: Vec<SourceCount> = db::table("subscriptions")
        .join("users", col("users.id").eq(col("subscriptions.user_id")))
        .filter(col("subscriptions.created_at").ge(start_at) & col("subscriptions.created_at").lt(end_at))
        .select(("users.acquisition_source as source", col("*").count().alias("total")))
        .group_by(["users.acquisition_source"])
        .get()
        .await?;
    for row in trial_rows {
        by_source.entry(row.source.unwrap_or_default()).or_default().trials += row.total;
    }

    let premium_rows: Vec<SourceCount> = db::table("subscriptions")
        .join("users", col("users.id").eq(col("subscriptions.user_id")))
        .filter(col("subscriptions.activated_at").ge(start_at) & col("subscriptions.activated_at").lt(end_at))
        .select(("users.acquisition_source as source", col("*").count().alias("total")))
        .group_by(["users.acquisition_source"])
        .get()
        .await?;
    for row in premium_rows {
        by_source.entry(row.source.unwrap_or_default()).or_default().premiums += row.total;
    }

    let mut source_rows: Vec<SourceRow> = by_source
        .into_iter()
        .map(|(source, totals)| SourceRow {
            source,
            visits: totals.visits,
            signups: totals.signups,
            trials: totals.trials,
            premiums: totals.premiums,
        })
        .collect();
    source_rows.sort_by(|a, b| b.visits.cmp(&a.visits).then_with(|| a.source.cmp(&b.source)));

    let steps = [
        ("visit", visits_total.unwrap_or(0)),
        ("login", signups_total as i64),
        ("slug", slugs_total as i64),
        ("edited", edited_total as i64),
        ("trial", trials_total as i64),
        ("premium", premiums_total as i64),
    ]
    .into_iter()
    .map(|(key, count)| FunnelStep { key, count })
    .collect::<Vec<_>>();

    let locale = locale::from_request(&request);
    head::merge(
        Head::new()
            .title(locale::translate(locale, "admin.metaTitle"))
            .hidden_from_robots(),
    );

    Ok(inertia::render(
        "Admin/Funnel",
        props! {
            rangeDays => range_days,
            steps,
            sources => source_rows,
            locale,
        },
    )
    .with_view_data("locale", locale)
    .into_response())
}

pub async fn reports(request: Request) -> laravel::Result<Response> {
    require_admin(&request).await?;

    let open_reports = AbuseReport::query()
        .filter(AbuseReport::status.eq("open"))
        .order_by(AbuseReport::created_at.desc())
        .order_by(AbuseReport::id.desc())
        .get()
        .await?;

    let page_ids: Vec<_> = open_reports.iter().map(|report| report.page_id).collect();
    let pages = if page_ids.is_empty() {
        Vec::new()
    } else {
        Page::query().filter(Page::id.is_in(&page_ids)).get().await?
    };

    let rows: Vec<ReportRow> = open_reports
        .into_iter()
        .filter_map(|report| {
            let page = pages.iter().find(|page| page.id == report.page_id)?;

            Some(ReportRow {
                id: report.id,
                page_slug: page.slug.clone(),
                page_suspended: page.suspended_at.is_some(),
                reason: report.reason,
                details: report.details,
                reporter_email: report.reporter_email,
                created_at: report.created_at,
            })
        })
        .collect();

    let locale = locale::from_request(&request);
    head::merge(
        Head::new()
            .title(locale::translate(locale, "admin.reports.metaTitle"))
            .hidden_from_robots(),
    );

    Ok(inertia::render(
        "Admin/Reports",
        props! {
            reports => rows,
            locale,
        },
    )
    .with_view_data("locale", locale)
    .into_response())
}

pub async fn suspend_report(Params(id): Params<i64>, request: Request) -> laravel::Result<Redirect> {
    require_admin(&request).await?;

    let report = AbuseReport::first_where(AbuseReport::id.eq(id)).await?.or_abort(404)?;
    let mut page = Page::first_where(Page::id.eq(report.page_id)).await?.or_abort(404)?;
    let page_id = page.id;
    let now = laravel::now().timestamp();

    if page.suspended_at.is_none() {
        update!(page {
            suspended_at: Some(now)
        })
        .await?;
    }

    let open = AbuseReport::query().filter(AbuseReport::page_id.eq(page_id) & AbuseReport::status.eq("open"));
    update!(open {
        status: "actioned",
        handled_at: Some(now)
    })
    .await?;

    Ok(Redirect::to("/admin/reports"))
}

pub async fn dismiss_report(Params(id): Params<i64>, request: Request) -> laravel::Result<Redirect> {
    require_admin(&request).await?;

    let mut report = AbuseReport::first_where(AbuseReport::id.eq(id)).await?.or_abort(404)?;
    let now = laravel::now().timestamp();

    update!(report {
        status: "dismissed",
        handled_at: Some(now)
    })
    .await?;

    Ok(Redirect::to("/admin/reports"))
}

async fn require_admin(request: &Request) -> laravel::Result<()> {
    let Some(user): Option<User> = request.user().await? else {
        return Err(laravel::abort(404));
    };

    if !is_admin(&user) {
        return Err(laravel::abort(404));
    }

    Ok(())
}

fn range_days(request: &Request) -> i64 {
    let days = request.uri().query().and_then(|query| {
        url::form_urlencoded::parse(query.as_bytes())
            .filter(|(key, _)| key == "days")
            .map(|(_, value)| value.into_owned())
            .last()
    });

    match days.as_deref() {
        Some("7") => 7,
        Some("90") => 90,
        _ => 30,
    }
}

fn midnight_utc(day: Date) -> laravel::Result<Timestamp> {
    day.to_zoned_datetime(TimeZone::UTC)
        .map(|zoned| zoned.timestamp())
        .map_err(|error| laravel::Error::msg(error.to_string()))
}
