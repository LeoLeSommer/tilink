use laravel::head::{self, Head};
use laravel::inertia::{self, props};
use laravel::prelude::*;

use crate::config::services::Support;
use crate::http::locale;

const CONTACT: (&str, &str, &str) = ("Contact", "support.contact.title", "support.contact.description");

const FAQ: (&str, &str, &str) = ("Faq", "faq.title", "faq.description");

pub async fn contact(request: Request) -> laravel::Result<Response> {
    show(request, CONTACT).await
}

pub async fn faq(request: Request) -> laravel::Result<Response> {
    show(request, FAQ).await
}

async fn show(
    request: Request,
    (component, title_key, description_key): (&str, &'static str, &'static str),
) -> laravel::Result<Response> {
    let locale = locale::from_request(&request);
    let config = laravel::config();
    let support = config.section::<Support>();
    let support_email = support.contact_email();

    head::merge(
        Head::new()
            .title(locale::translate(locale, title_key))
            .description(locale::translate(locale, description_key)),
    );

    Ok(
        inertia::render(component, props! { locale, supportEmail => support_email })
            .with_view_data("locale", locale)
            .into_response(),
    )
}
