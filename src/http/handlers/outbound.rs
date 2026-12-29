use laravel::prelude::*;

use crate::analytics;
use crate::models::Page as PageRecord;
use crate::pages::slug;

pub async fn show(Params((raw_slug, card_id)): Params<(String, String)>) -> laravel::Result<Response> {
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
        return Err(laravel::abort(451));
    }

    let Some(url) = page.content.link_url(&card_id).map(str::to_owned) else {
        return Err(laravel::abort(404));
    };

    if let Err(error) = analytics::record_link_click(page.id, &card_id, laravel::time::today()).await {
        tracing::warn!(%error, page = %page.slug, card = %card_id, "failed to record link click");
    }

    Ok(Redirect::to(url)
        .with_header("cache-control", "no-store")
        .into_response())
}
