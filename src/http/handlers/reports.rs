use laravel::head::{self, Head};
use laravel::inertia::{self, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::locale;
use crate::models::{AbuseReport, Page as PageRecord};
use crate::pages::slug;

const ALLOWED_REASONS: [&str; 5] = ["illegal", "impersonation", "harassment", "spam", "other"];

#[laravel::input]
#[validate(anyone)]
pub struct StoreReport {
    #[validate(required, one_of("illegal", "impersonation", "harassment", "spam", "other"))]
    pub reason: String,
    #[validate(required, min_length(10), max_length(2000))]
    pub details: String,
    #[validate(email, max_length(254))]
    pub reporter_email: Option<String>,
}

pub async fn show(Params(raw_slug): Params<String>, request: Request) -> laravel::Result<Response> {
    let Some(slug) = slug::normalize(&raw_slug) else {
        return Err(laravel::abort(404));
    };

    if slug != raw_slug {
        return Ok(Redirect::to(format!("/report/{slug}")).into_response());
    }

    let page = find_reportable_page(&slug).await?;
    let page_name = {
        let name = page.content.profile.name.trim();

        if name.is_empty() { None } else { Some(name.to_owned()) }
    };
    let sent = sent_flag(&request);
    let locale = locale::from_request(&request);

    head::merge(
        Head::new()
            .title(locale::translate(locale, "report.metaTitle"))
            .description(locale::translate(locale, "report.metaDescription")),
    );

    Ok(inertia::render(
        "Report",
        props! {
            locale,
            slug => &page.slug,
            pageName => page_name,
            sent,
        },
    )
    .with_view_data("locale", locale)
    .into_response())
}

pub async fn store(Params(raw_slug): Params<String>, request: Request) -> laravel::Result<Redirect> {
    let Some(slug) = slug::normalize(&raw_slug) else {
        return Err(laravel::abort(404));
    };

    if slug != raw_slug {
        return Err(laravel::abort(404));
    }

    let page = find_reportable_page(&slug).await?;
    let form: StoreReport = request.validate().await?;
    let reason = form.reason.trim().to_owned();

    if !ALLOWED_REASONS.contains(&reason.as_str()) {
        invalid!(reason => "The selected reason is invalid.");
    }

    let details = form.details.trim();

    if details.chars().count() < 10 || details.chars().count() > 2000 {
        invalid!(details => "The details field must be between 10 and 2000 characters.");
    }

    let reporter_email = form
        .reporter_email
        .as_deref()
        .map(str::trim)
        .filter(|email| !email.is_empty())
        .map(str::to_owned);

    create!(AbuseReport {
        page_id: page.id,
        reason,
        details,
        reporter_email,
    })
    .await?;

    Ok(Redirect::to(format!("/report/{slug}?sent=1")))
}

async fn find_reportable_page(slug: &str) -> laravel::Result<PageRecord> {
    let page = PageRecord::first_where(PageRecord::slug.eq(slug))
        .await?
        .or_abort(404)?;

    if page.suspended_at.is_some() {
        return Err(laravel::abort(404));
    }

    Ok(page)
}

fn sent_flag(request: &Request) -> bool {
    request.uri().query().is_some_and(|query| {
        url::form_urlencoded::parse(query.as_bytes()).any(|(key, value)| key == "sent" && value == "1")
    })
}
