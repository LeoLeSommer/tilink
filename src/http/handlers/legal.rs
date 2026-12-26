use laravel::head::{self, Head};
use laravel::inertia::{self, props};
use laravel::prelude::*;

use crate::config::services::Legal;
use crate::http::locale;

const NOTICE: (&str, &str, &str) = ("Legal/Notice", "legal.notice.title", "legal.notice.description");

const TERMS: (&str, &str, &str) = ("Legal/Terms", "legal.terms.title", "legal.terms.description");

const PRIVACY: (&str, &str, &str) = ("Legal/Privacy", "legal.privacy.title", "legal.privacy.description");

pub async fn notice(request: Request) -> laravel::Result<Response> {
    show(request, NOTICE).await
}

pub async fn terms(request: Request) -> laravel::Result<Response> {
    show(request, TERMS).await
}

pub async fn privacy(request: Request) -> laravel::Result<Response> {
    show(request, PRIVACY).await
}

async fn show(
    request: Request,
    (component, title_key, description_key): (&str, &'static str, &'static str),
) -> laravel::Result<Response> {
    let locale = locale::from_request(&request);
    let config = laravel::config();
    let legal = config.section::<Legal>();

    head::merge(
        Head::new()
            .title(locale::translate(locale, title_key))
            .description(locale::translate(locale, description_key)),
    );

    Ok(inertia::render(component, props! { locale, legal => legal.identity() })
        .with_view_data("locale", locale)
        .into_response())
}
