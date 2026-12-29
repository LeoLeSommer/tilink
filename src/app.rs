use laravel::foundation::ApplicationBuilder;
use laravel::head::{Head, OgType, TwitterCard};
use laravel::mail::MailerDefinition;
use laravel::{Application, inertia, model};

use crate::config::services::{Brevo, Proxy};
use crate::http::middleware::{CaptureAttribution, HandleInertiaRequests, example_middleware};
use crate::mailers::brevo::BrevoTransport;
use crate::models::User;
use crate::routes;

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(migrations())
        .with_services(|app| {
            app.mail().extend("brevo", async |app, _definition: MailerDefinition| {
                let settings = app.config().section::<Brevo>().clone();

                Ok(BrevoTransport::new(settings))
            });
        })
        .with_schema(laravel::db::schema!("database/schema"))
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
        })
        .with_routing(|routing, _| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .channels(routes::channels::routes)
                .health("/up");
        })
        .with_middleware(|middleware, config| {
            let trusted_proxies = &config.section::<Proxy>().trusted;
            if !trusted_proxies.is_empty()
                && let Err(error) = middleware.try_trust_proxies(trusted_proxies)
            {
                tracing::warn!("ignoring TRUSTED_PROXIES: {error}");
            }
            middleware.web(|web| {
                web.append(inertia::middleware(HandleInertiaRequests))
                    .append(CaptureAttribution)
                    .append(example_middleware);
            });
        })
        .with_head(|head, _| {
            head.defaults(
                Head::new()
                    .title_template("%s · Tilink")
                    .description("A personalized grid of widgets.")
                    .canonical()
                    .og_type(OgType::Website)
                    .og_site_name("Tilink")
                    .twitter_card(TwitterCard::SummaryLargeImage),
            );
        })
}

pub fn create() -> Application {
    configure().create()
}
