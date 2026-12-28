use laravel::testing::prelude::*;
use serde_json::json;

const PAGES: [(&str, &str); 3] = [
    ("/legal/notice", "Legal/Notice"),
    ("/legal/terms", "Legal/Terms"),
    ("/legal/privacy", "Legal/Privacy"),
];

fn unconfigured_app() -> Application {
    app::testing::configure()
        .with_envs([
            ("LEGAL_NAME", ""),
            ("LEGAL_SIRET", ""),
            ("LEGAL_ADDRESS", ""),
            ("LEGAL_EMAIL", ""),
            ("LEGAL_PHONE", ""),
            ("HOST_NAME", ""),
            ("HOST_ADDRESS", ""),
            ("HOST_PHONE", ""),
        ])
        .create()
}

fn configured_app() -> Application {
    app::testing::configure()
        .with_envs([
            ("LEGAL_NAME", "Alice Martin"),
            ("LEGAL_SIRET", "123 456 789 00012"),
            ("LEGAL_ADDRESS", "1 rue de l'Exemple, 75000 Paris"),
            ("LEGAL_EMAIL", "legal@example.com"),
            ("LEGAL_PHONE", "+33 6 12 34 56 78"),
            ("HOST_NAME", "Example Host"),
            ("HOST_ADDRESS", "2 rue du Serveur, 69000 Lyon"),
            ("HOST_PHONE", "09 72 64 68 01"),
        ])
        .create()
}

#[laravel::test(app = unconfigured_app)]
async fn the_legal_pages_render_with_placeholders_when_identity_is_unset(app: Application) {
    let placeholders = json!({
        "name": "[LEGAL_NAME]",
        "siret": "[LEGAL_SIRET]",
        "address": "[LEGAL_ADDRESS]",
        "email": "[LEGAL_EMAIL]",
        "phone": "[LEGAL_PHONE]",
        "hostName": "[HOST_NAME]",
        "hostAddress": "[HOST_ADDRESS]",
        "hostPhone": "[HOST_PHONE]",
    });

    for (path, component) in PAGES {
        app.get(path)
            .await
            .assert_inertia()
            .component(component)
            .equals("locale", "en")
            .equals("legal", placeholders.clone());
    }
}

#[laravel::test(app = configured_app)]
async fn the_legal_pages_interpolate_the_configured_identity(app: Application) {
    let identity = json!({
        "name": "Alice Martin",
        "siret": "123 456 789 00012",
        "address": "1 rue de l'Exemple, 75000 Paris",
        "email": "legal@example.com",
        "phone": "+33 6 12 34 56 78",
        "hostName": "Example Host",
        "hostAddress": "2 rue du Serveur, 69000 Lyon",
        "hostPhone": "09 72 64 68 01",
    });

    for (path, component) in PAGES {
        app.get(path)
            .await
            .assert_inertia()
            .component(component)
            .equals("locale", "en")
            .equals("legal", identity.clone());
    }
}

#[laravel::test]
async fn the_legal_pages_localize_their_head_for_french_and_english(app: Application) {
    app.get("/legal/notice")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Mentions légales · Tilink")
        .meta(
            "description",
            "Mentions légales de Tilink : éditeur, hébergement, propriété intellectuelle et contact.",
        );
    app.get("/legal/notice")
        .header("accept-language", "en-US,en;q=0.9")
        .await
        .assert_inertia()
        .component("Legal/Notice")
        .equals("locale", "en");

    app.get("/legal/terms")
        .header("accept-language", "fr")
        .await
        .assert_head()
        .title("Conditions générales d'utilisation et de vente · Tilink")
        .meta(
            "description",
            "Conditions générales d'utilisation et de vente de Tilink : offre gratuite, abonnement Premium, rétractation et responsabilité.",
        );
    app.get("/legal/terms")
        .await
        .assert_head()
        .title("Terms of use and sale · Tilink");

    app.get("/legal/privacy")
        .header("accept-language", "fr")
        .await
        .assert_head()
        .title("Politique de confidentialité · Tilink")
        .meta(
            "description",
            "Politique de confidentialité de Tilink : données traitées, bases légales, destinataires, durées de conservation et droits RGPD.",
        );
    app.get("/legal/privacy")
        .await
        .assert_head()
        .title("Privacy policy · Tilink");
}

#[laravel::test]
async fn the_legal_pages_are_public_and_indexable(app: Application) {
    for (path, _) in PAGES {
        app.get(path)
            .await
            .assert_ok()
            .assert_dont_see_html("noindex")
            .assert_see_html("Tilink");
    }

    app.get("/legal/privacy")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_see_html("Politique de confidentialité");
}
