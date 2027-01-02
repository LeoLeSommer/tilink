use laravel::head::{self, Head};
use laravel::http::IntoResponse;
use laravel::inertia::{self, props};
use laravel::prelude::*;
use serde::Deserialize;
use serde_json::json;

use crate::analytics;
use crate::config::services::AppSettings;
use crate::http::locale;
use crate::models::{Page as PageRecord, Subscription, User};
use crate::pages::document::PageDocument;
use crate::pages::{slug, store};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdatePage {
    pub revision: i32,
    pub content: PageDocument,
    #[serde(default)]
    pub onboarding_complete: bool,
}

pub async fn home(request: Request) -> laravel::Result<Response> {
    let locale = locale::from_request(&request);
    let user: Option<User> = request.user().await?;
    if user.is_none() {
        let visit = analytics::Attribution::from_request(&request);
        if let Err(error) = analytics::record_site_visit(laravel::time::today(), &visit).await {
            tracing::warn!(%error, "failed to record site visit");
        }
    }
    let (dashboard_href, has_page) = match user {
        Some(user) => {
            let page = PageRecord::first_where(PageRecord::owner_id.eq(user.id as i64)).await?;
            match page {
                Some(page) => (Some(format!("/{}", page.slug)), true),
                None => (Some("/onboarding/slug".to_owned()), false),
            }
        }
        None => (None, false),
    };
    let showcase = showcase_pages().await?;

    head::merge(
        Head::new()
            .exact_title(locale::translate(locale, "meta.landingTitle"))
            .description(locale::translate(locale, "meta.landingDescription")),
    );

    Ok(inertia::render(
        "Landing",
        props! {
            locale,
            dashboardHref => dashboard_href,
            hasPage => has_page,
            showcase,
            baseUrl => laravel::config().app.url.clone(),
        },
    )
    .with_view_data("locale", locale)
    .into_response())
}

async fn showcase_pages() -> laravel::Result<Vec<serde_json::Value>> {
    let slugs: Vec<String> = laravel::config()
        .section::<AppSettings>()
        .showcase_slugs
        .iter()
        .map(|slug| slug.trim().to_owned())
        .filter(|slug| !slug.is_empty())
        .collect();

    if slugs.is_empty() {
        return Ok(Vec::new());
    }

    let pages = PageRecord::query().filter(PageRecord::slug.is_in(&slugs)).get().await?;

    Ok(slugs
        .iter()
        .filter_map(|slug| pages.iter().find(|page| &page.slug == slug))
        .map(|page| {
            json!({
                "slug": page.slug,
                "name": page.content.profile.name.trim(),
                "description": page.content.profile.description.trim(),
            })
        })
        .collect())
}

pub async fn show(Params(raw_slug): Params<String>, request: Request) -> laravel::Result<Response> {
    let Some(slug) = slug::normalize(&raw_slug) else {
        return Err(laravel::abort(404));
    };

    if slug != raw_slug {
        return Ok(Redirect::to(format!("/{slug}")).into_response());
    }

    let page = PageRecord::first_where(PageRecord::slug.eq(&slug))
        .await?
        .or_abort(404)?;

    if page.suspended_at.is_some() {
        return Err(laravel::abort(451));
    }

    let viewer: Option<User> = request.user().await?;
    let is_owner = page
        .owner_id
        .is_some_and(|owner_id| viewer.as_ref().is_some_and(|user| user.id as i64 == owner_id));

    if !is_owner {
        let referrer_host = analytics::referrer_host(&request);
        let country = analytics::client_country(&request);

        if let Err(error) = analytics::record_page_view(page.id, laravel::time::today(), &referrer_host, &country).await
        {
            tracing::warn!(%error, page = %page.slug, "failed to record page view");
        }
    }

    let onboarding = page.onboarded_at.is_none() && is_owner;
    let owner_premium = match page.owner_id {
        Some(owner_id) => Subscription::first_where(Subscription::user_id.eq(owner_id))
            .await?
            .is_some_and(|subscription| subscription.grants_premium()),
        None => false,
    };
    let branded = !owner_premium;
    let content = page.content.for_plan(owner_premium);
    let locale = locale::from_request(&request);
    let title = if page.content.profile.name.trim().is_empty() {
        "Tilink".to_owned()
    } else {
        page.content.profile.name.trim().to_owned()
    };
    let description = if page.content.profile.description.trim().is_empty() {
        locale::translate(locale, "meta.defaultDescription").to_owned()
    } else {
        page.content.profile.description.trim().to_owned()
    };
    let unedited = page.edited_at.is_none();

    let mut head = if page.content.profile.name.trim().is_empty() {
        Head::new().exact_title("Tilink")
    } else {
        Head::new().title(&title)
    };

    head = head.description(&description);
    head::merge(head);

    if unedited {
        head::merge(Head::new().hidden_from_robots());
    }

    let page_url = format!("{}/{}", laravel::config().app.url.trim_end_matches('/'), page.slug);
    let mut response = inertia::render(
        "Pages/Show",
        props! {
            slug => &page.slug,
            pageUrl => page_url,
            content => &content,
            revision => page.revision,
            edited => !unedited,
            ownerId => page.owner_id,
            onboarding => onboarding,
            branded,
            locale => locale,
        },
    )
    .with_view_data("locale", locale);

    if unedited {
        response = response
            .with_header("cache-control", "no-store")
            .with_header("x-robots-tag", "noindex");
    }

    Ok(response.into_response())
}

pub async fn update(Params(raw_slug): Params<String>, request: Request) -> laravel::Result<Response> {
    let Some(slug) = slug::normalize(&raw_slug) else {
        return Err(laravel::abort(404));
    };

    if slug != raw_slug {
        return Err(laravel::abort(404));
    }

    let page = PageRecord::first_where(PageRecord::slug.eq(&slug))
        .await?
        .or_abort(404)?;

    if page.suspended_at.is_some() {
        return Ok(Json(json!({ "error": "suspended" })).with_status(451));
    }

    let Some(user): Option<User> = request.user().await? else {
        return Ok(Json(json!({ "error": "unauthenticated" })).with_status(401));
    };

    if page.owner_id != Some(user.id as i64) {
        return Ok(Json(json!({ "error": "forbidden" })).with_status(403));
    }

    let body = request.content().or_abort(400)?;
    let input: UpdatePage = match serde_json::from_slice(body) {
        Ok(input) => input,
        Err(_) => {
            return Ok(Json(json!({ "error": "invalid_body" })).with_status(422));
        }
    };

    let mut content = input.content;
    let onboarding_complete = input.onboarding_complete;

    content.normalize();

    if onboarding_complete {
        content.profile.name = content.profile.name.trim().to_owned();

        if content.profile.name.is_empty() {
            return Ok(
                Json(json!({ "error": "invalid_document", "errors": ["profile.name: required"] })).with_status(422),
            );
        }
    }

    if let Err(errors) = content.validate(user.premium().await?, Some(&page.content)) {
        return Ok(Json(json!({ "error": "invalid_document", "errors": errors })).with_status(422));
    }

    match store::save_document(page, content, input.revision, onboarding_complete).await? {
        Some(updated) => Ok(Json(json!({
            "revision": updated.revision,
            "edited": true,
        }))
        .into_response()),
        None => {
            let current = PageRecord::first_where(PageRecord::slug.eq(&slug))
                .await?
                .or_abort(404)?;

            Ok(Json(json!({
                "error": "stale_revision",
                "revision": current.revision,
            }))
            .with_status(409))
        }
    }
}
