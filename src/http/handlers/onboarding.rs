use laravel::auth::Authenticated;
use laravel::head::{self, Head};
use laravel::inertia::{self, props};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::http::locale;
use crate::models::{Page as PageRecord, User};
use crate::pages::document::PageDocument;
use crate::pages::slug;

#[laravel::input]
#[validate(authenticated)]
pub struct ChooseSlug {
    #[validate(required, max_length(64))]
    pub slug: String,
}

pub async fn create(user: Authenticated<User>, request: Request) -> laravel::Result<Response> {
    if let Some(page) = PageRecord::first_where(PageRecord::owner_id.eq(user.id as i64)).await? {
        return Ok(Redirect::to(format!("/{}", page.slug)).into_response());
    }

    let locale = locale::from_request(&request);

    head::merge(
        Head::new()
            .title(locale::translate(locale, "slug.description"))
            .description(locale::translate(locale, "meta.defaultDescription")),
    );

    Ok(
        inertia::render("Slug", props! { locale, baseUrl => laravel::config().app.url.clone() })
            .with_view_data("locale", locale)
            .into_response(),
    )
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<ChooseSlug>) -> laravel::Result<Redirect> {
    if let Some(page) = PageRecord::first_where(PageRecord::owner_id.eq(user.id as i64)).await? {
        return Ok(Redirect::to(format!("/{}", page.slug)));
    }

    let Some(slug) = slug::normalize(&form.slug) else {
        invalid!(slug => "This address is not available.");
    };

    if PageRecord::first_where(PageRecord::slug.eq(&slug)).await?.is_some() {
        invalid!(slug => "This address is already taken.");
    }

    create!(PageRecord {
        slug: &slug,
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    Ok(Redirect::to(format!("/{slug}")))
}
