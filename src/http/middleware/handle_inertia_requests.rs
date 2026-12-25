use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::json;

use crate::config::services::{AppSettings, Media};
use crate::http::locale;
use crate::models::{Page as PageRecord, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let config = laravel::config();
        let settings = config.section::<AppSettings>();
        let media = config.section::<Media>();
        let user: Option<User> = request.user().await?;
        let premium = match &user {
            Some(user) => {
                if is_demo_stats_page(request, user, settings).await? {
                    true
                } else {
                    user.premium().await?
                }
            }
            None => false,
        };
        let auth = json!({
            "user": user.map(|user| json!({
                "id": user.id,
                "email": user.email,
                "name": user.name,
            })),
        });
        let csrf_token = request
            .session()
            .ok()
            .map(|session| session.token())
            .unwrap_or_default();

        Ok(props! {
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            locale => locale::from_request(request),
            mediaBaseUrl => media.base_url.clone(),
            defaultSlug => settings.default_page_slug.clone(),
            csrfToken => csrf_token,
            auth => auth,
            premium => premium,
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}

async fn is_demo_stats_page(request: &Request, user: &User, settings: &AppSettings) -> laravel::Result<bool> {
    let Some(slug) = request.path().strip_prefix('/') else {
        return Ok(false);
    };

    if slug.is_empty() || slug.contains('/') || !settings.is_demo_stats_page(slug) {
        return Ok(false);
    }

    let page = PageRecord::first_where(PageRecord::slug.eq(slug)).await?;

    Ok(page.is_some_and(|page| page.owner_id == Some(user.id as i64)))
}
