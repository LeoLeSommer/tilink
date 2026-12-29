use app::models::User;
use laravel::testing::prelude::*;

const PAGES: [(&str, &str); 2] = [("/contact", "Contact"), ("/faq", "Faq")];

fn unconfigured_support_app() -> Application {
    app::testing::configure().with_envs([("SUPPORT_EMAIL", "")]).create()
}

fn blank_support_app() -> Application {
    app::testing::configure().with_envs([("SUPPORT_EMAIL", "   ")]).create()
}

fn configured_support_app() -> Application {
    app::testing::configure()
        .with_envs([("SUPPORT_EMAIL", "aide@example.com")])
        .create()
}

#[laravel::test(app = unconfigured_support_app)]
async fn the_help_pages_render_the_placeholder_when_support_email_is_unset(app: Application) {
    for (path, component) in PAGES {
        app.get(path).await.assert_ok().assert_dont_see_html("noindex");

        app.get(path)
            .await
            .assert_inertia()
            .component(component)
            .equals("locale", "en")
            .equals("supportEmail", "[SUPPORT_EMAIL]");
    }

    app.get("/contact").await.assert_ok().assert_see_html("[SUPPORT_EMAIL]");
}

#[laravel::test(app = blank_support_app)]
async fn whitespace_only_support_email_renders_the_placeholder(app: Application) {
    app.get("/contact")
        .await
        .assert_inertia()
        .component("Contact")
        .equals("supportEmail", "[SUPPORT_EMAIL]");
}

#[laravel::test(app = configured_support_app)]
async fn the_help_pages_pass_the_configured_support_email(app: Application) {
    for (path, component) in PAGES {
        app.get(path)
            .await
            .assert_inertia()
            .component(component)
            .equals("supportEmail", "aide@example.com");
    }

    app.get("/contact")
        .await
        .assert_ok()
        .assert_see_html("aide@example.com");
}

#[laravel::test]
async fn the_help_pages_switch_locale_and_head_from_accept_language(app: Application) {
    app.get("/contact")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_inertia()
        .component("Contact")
        .equals("locale", "fr");

    app.get("/contact")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_ok()
        .assert_dont_see_html("noindex")
        .assert_head()
        .title("Contact · Tilink")
        .meta(
            "description",
            "Contacter l'équipe Tilink par e-mail\u{00A0}: réponse sous deux jours ouvrés.",
        );

    app.get("/contact")
        .header("accept-language", "en-US,en;q=0.9")
        .await
        .assert_head()
        .title("Contact · Tilink")
        .meta(
            "description",
            "Contact the Tilink team by email: replies within two working days.",
        );

    app.get("/faq")
        .header("accept-language", "fr")
        .await
        .assert_inertia()
        .component("Faq")
        .equals("locale", "fr");

    app.get("/faq")
        .header("accept-language", "fr")
        .await
        .assert_head()
        .title("Foire aux questions · Tilink");

    app.get("/faq")
        .header("accept-language", "en-US,en;q=0.9")
        .await
        .assert_inertia()
        .component("Faq")
        .equals("locale", "en");

    app.get("/faq")
        .header("accept-language", "en-US,en;q=0.9")
        .await
        .assert_head()
        .title("FAQ · Tilink");
}

#[laravel::test]
async fn faq_and_contact_routes_win_over_slug_pages_and_cannot_be_claimed(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    for (path, component) in PAGES {
        app.get(path).await.assert_ok().assert_inertia().component(component);
    }

    for slug in ["faq", "contact", "FAQ", "Contact"] {
        app.post("/onboarding/slug")
            .acting_as(&user)
            .from("/onboarding/slug")
            .form([("slug", slug)])
            .await
            .assert_redirect_back_with_errors(&["slug"]);
    }

    app.assert_database_count("pages", 0).await;

    Ok(())
}
