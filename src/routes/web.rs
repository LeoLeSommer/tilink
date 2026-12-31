use laravel::http::middleware::{LimitUploads, PreventRequestForgery, Throttle};
use laravel::prelude::*;

use crate::http::handlers::{
    admin, billing, legal, magic_links, media, onboarding, outbound, pages, premium, reports, seo, sessions, social,
    stats, suggestions, support,
};

pub fn routes(route: &mut Router) {
    route.get("/", pages::home);
    route.get("/robots.txt", seo::robots);
    route.get("/sitemap.xml", seo::sitemap);
    route.get("/favicon.ico", seo::favicon_ico);
    route.get("/favicon.png", seo::favicon_png);
    route.get("/login", sessions::create);
    route.post("/login", magic_links::store);
    route
        .post("/login/code", magic_links::verify)
        .middleware(Throttle::per_minute(30));
    route
        .get("/auth/magic-link/{token}", magic_links::show)
        .middleware(Throttle::per_minute(30));
    route.get("/auth/google/redirect", social::google_redirect);
    route.get("/auth/google/callback", social::google_callback);
    route.post("/logout", sessions::destroy);
    route.middleware(laravel::auth::Authenticate).group(|route| {
        route.get("/onboarding/slug", onboarding::create);
        route.post("/onboarding/slug", onboarding::store);
        route
            .post("/suggestions", suggestions::store)
            .middleware(Throttle::per_minute(5));
    });
    route.get("/premium", premium::show);
    route.post("/premium/checkout", billing::checkout);
    route.post("/premium/portal", billing::portal);
    route
        .post("/stripe/webhook", billing::webhook)
        .without_middleware::<PreventRequestForgery>();
    route.get("/out/{slug}/{card}", outbound::show);
    route.get("/{slug}/stats", stats::show);
    route.get("/legal/notice", legal::notice);
    route.get("/legal/terms", legal::terms);
    route.get("/legal/privacy", legal::privacy);
    route.get("/contact", support::contact);
    route.get("/faq", support::faq);
    route.get("/report/{slug}", reports::show);
    route
        .post("/report/{slug}", reports::store)
        .middleware(Throttle::per_minute(10));
    route.get("/admin/funnel", admin::funnel);
    route.get("/admin/reports", admin::reports);
    route.post("/admin/reports/{id}/suspend", admin::suspend_report);
    route.post("/admin/reports/{id}/dismiss", admin::dismiss_report);
    route.get("/{slug}", pages::show);
    route.patch("/{slug}", pages::update);
    route
        .post("/{slug}/media", media::store)
        .middleware(LimitUploads::megabytes(64));

    route.fallback(async || laravel::abort(404));
}
