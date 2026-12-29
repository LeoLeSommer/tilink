use app::analytics::Attribution;
use app::mail::MagicLink;
use app::models::User;
use laravel::auth::social::{self, Provider};
use laravel::mail;
use laravel::model::create;
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use serde_json::{Value, json};

fn app_with_google() -> Application {
    app::testing::configure()
        .with_envs([
            ("GOOGLE_CLIENT_ID", "test-client-id"),
            ("GOOGLE_CLIENT_SECRET", "test-client-secret"),
            ("GOOGLE_REDIRECT_URI", "/auth/google/callback"),
        ])
        .create()
}

fn assert_acquisition(
    user: &User,
    source: Option<&str>,
    medium: Option<&str>,
    campaign: Option<&str>,
    referrer: Option<&str>,
) {
    assert_eq!(user.acquisition_source.as_deref(), source);
    assert_eq!(user.acquisition_medium.as_deref(), medium);
    assert_eq!(user.acquisition_campaign.as_deref(), campaign);
    assert_eq!(user.acquisition_referrer_host.as_deref(), referrer);
}

async fn find_user(email: &str) -> laravel::Result<User> {
    Ok(User::first_where(User::email.eq(email))
        .await?
        .expect("the user exists"))
}

async fn request_code_with_cookies(app: &Application, email: &str, previous: &TestResponse) -> (String, TestResponse) {
    let mail_fake = mail::fake();
    let response = app
        .post("/login")
        .with_cookies_from(previous)
        .from("/login")
        .form([("email", email)])
        .await;
    response.assert_redirect_to("/login");

    let code = mail_fake.sent::<MagicLink>()[0].mailable().code.clone();
    (code, response)
}

async fn request_magic_link_with_cookies(
    app: &Application,
    email: &str,
    previous: &TestResponse,
) -> (String, TestResponse) {
    let mail_fake = mail::fake();
    let response = app
        .post("/login")
        .with_cookies_from(previous)
        .from("/login")
        .form([("email", email)])
        .await;
    response.assert_redirect_to("/login");

    let url = mail_fake.sent::<MagicLink>()[0].mailable().url.clone();
    let path = url[url.find("/auth/magic-link/").expect("the mail contains a magic link")..].to_owned();
    (path, response)
}

async fn verify_code_with_cookies(app: &Application, email: &str, code: &str, previous: &TestResponse) -> TestResponse {
    let response = app
        .post("/login/code")
        .with_cookies_from(previous)
        .from("/login")
        .form([("email", email), ("code", code)])
        .await;
    response.assert_authenticated();
    response
}

#[laravel::test]
async fn first_touch_attribution_wins_for_the_session_and_ignores_extra_params(
    app: Application,
) -> laravel::Result<()> {
    let first = app
        .get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch&utm_content=ad-1&utm_term=music")
        .header("referer", "https://www.instagram.com/p/abc")
        .await;
    first
        .assert_ok()
        .assert_session_has("attribution.source", "instagram")
        .assert_session_where("attribution", |visit: Attribution| {
            visit
                == Attribution {
                    source: "instagram".to_owned(),
                    medium: "social".to_owned(),
                    campaign: "launch".to_owned(),
                    referrer_host: "instagram.com".to_owned(),
                }
        });
    first.assert_session_where("attribution", |visit: Value| {
        visit.as_object().is_some_and(|map| {
            map.len() == 4
                && map.contains_key("source")
                && map.contains_key("medium")
                && map.contains_key("campaign")
                && map.contains_key("referrer_host")
        })
    });

    let second = app
        .get("/login?utm_source=youtube&utm_medium=cpc&utm_campaign=other")
        .with_cookies_from(&first)
        .await;
    second
        .assert_ok()
        .assert_session_has("attribution.source", "instagram")
        .assert_session_has("attribution.medium", "social")
        .assert_session_has("attribution.campaign", "launch");

    let plain = app.get("/login").with_cookies_from(&second).await;
    plain.assert_ok().assert_session_has("attribution.source", "instagram");

    Ok(())
}

#[laravel::test]
async fn non_get_and_utm_free_requests_do_not_store_session_attribution(app: Application) -> laravel::Result<()> {
    app.get("/").await.assert_ok().assert_session_missing("attribution");

    let mail_fake = mail::fake();
    app.post("/login?utm_source=instagram&utm_medium=social")
        .form([("email", "post@example.com")])
        .await
        .assert_redirect_to("/login")
        .assert_session_missing("attribution");
    mail_fake.assert_sent_times::<MagicLink>(1);

    Ok(())
}

#[laravel::test]
async fn campaign_values_are_trimmed_and_truncated_by_characters(app: Application) -> laravel::Result<()> {
    let long_source = "é".repeat(80);
    let encoded_source: String =
        url::form_urlencoded::byte_serialize(format!("  {long_source}  ").as_bytes()).collect();
    let url = format!("/?utm_source={encoded_source}&utm_medium=%20social%20&utm_campaign=%20launch%20");

    let response = app.get(&url).await;
    response
        .assert_ok()
        .assert_session_where("attribution", move |visit: Attribution| {
            visit.source == "é".repeat(64) && visit.medium == "social" && visit.campaign == "launch"
        });

    Ok(())
}

#[laravel::test]
async fn email_code_sign_in_copies_session_attribution_to_a_new_user(app: Application) -> laravel::Result<()> {
    let landing = app
        .get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .header("referer", "https://www.instagram.com/p/abc")
        .await;
    landing
        .assert_ok()
        .assert_session_has("attribution.source", "instagram");

    let (code, login) = request_code_with_cookies(&app, "new-code@example.com", &landing).await;
    verify_code_with_cookies(&app, "new-code@example.com", &code, &login)
        .await
        .assert_redirect_to("/onboarding/slug");

    let user = find_user("new-code@example.com").await?;
    assert_acquisition(
        &user,
        Some("instagram"),
        Some("social"),
        Some("launch"),
        Some("instagram.com"),
    );

    Ok(())
}

#[laravel::test]
async fn email_code_sign_in_never_overwrites_an_existing_user(app: Application) -> laravel::Result<()> {
    create!(User {
        name: "Existing",
        email: "existing-code@example.com",
        email_verified_at: laravel::now(),
        password: "password",
        acquisition_source: Some("newsletter".to_owned()),
        acquisition_medium: Some("email".to_owned()),
        acquisition_campaign: Some("spring".to_owned()),
        acquisition_referrer_host: Some("example.com".to_owned()),
    })
    .await?;

    let landing = app
        .get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .header("referer", "https://www.instagram.com/")
        .await;
    let (code, login) = request_code_with_cookies(&app, "existing-code@example.com", &landing).await;
    verify_code_with_cookies(&app, "existing-code@example.com", &code, &login).await;

    let user = find_user("existing-code@example.com").await?;
    assert_acquisition(
        &user,
        Some("newsletter"),
        Some("email"),
        Some("spring"),
        Some("example.com"),
    );
    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn verifying_an_unverified_existing_user_does_not_copy_attribution(app: Application) -> laravel::Result<()> {
    create!(User {
        name: "Pending",
        email: "pending@example.com",
        email_verified_at: None,
        password: "password",
    })
    .await?;

    let landing = app
        .get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .await;
    let (code, login) = request_code_with_cookies(&app, "pending@example.com", &landing).await;
    verify_code_with_cookies(&app, "pending@example.com", &code, &login).await;

    let user = find_user("pending@example.com").await?;
    assert!(user.email_verified_at.is_some());
    assert_acquisition(&user, None, None, None, None);
    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn email_code_sign_in_without_attribution_stores_null_columns(app: Application) -> laravel::Result<()> {
    let landing = app.get("/").await;
    let (code, login) = request_code_with_cookies(&app, "plain-code@example.com", &landing).await;
    verify_code_with_cookies(&app, "plain-code@example.com", &code, &login).await;

    let user = find_user("plain-code@example.com").await?;
    assert_acquisition(&user, None, None, None, None);
    app.assert_database_has(
        "users",
        json!({
            "email": "plain-code@example.com",
            "acquisition_source": null,
            "acquisition_medium": null,
            "acquisition_campaign": null,
            "acquisition_referrer_host": null,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn magic_link_sign_in_copies_session_attribution_to_a_new_user(app: Application) -> laravel::Result<()> {
    let landing = app
        .get("/?utm_source=newsletter&utm_medium=email&utm_campaign=winter")
        .header("referer", "https://letters.example.net/issue/1")
        .await;
    let (path, login) = request_magic_link_with_cookies(&app, "new-link@example.com", &landing).await;

    app.get(&path)
        .with_cookies_from(&login)
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    let user = find_user("new-link@example.com").await?;
    assert_acquisition(
        &user,
        Some("newsletter"),
        Some("email"),
        Some("winter"),
        Some("letters.example.net"),
    );

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn google_callback_copies_session_attribution_to_a_new_user(app: Application) -> laravel::Result<()> {
    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-attr-new")
            .name("Taylor")
            .verified_email("google-attr-new@example.com"),
    );

    let landing = app
        .get("/?utm_source=google&utm_medium=cpc&utm_campaign=brand")
        .header("referer", "https://www.google.com/search?q=tilink")
        .await;
    let response = app.get("/auth/google/callback").with_cookies_from(&landing).await;
    response.assert_redirect_to("/onboarding/slug").assert_authenticated();

    let user = find_user("google-attr-new@example.com").await?;
    assert_acquisition(&user, Some("google"), Some("cpc"), Some("brand"), Some("google.com"));

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn google_callback_without_attribution_stores_null_columns(app: Application) -> laravel::Result<()> {
    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-attr-none")
            .name("Taylor")
            .verified_email("google-attr-none@example.com"),
    );

    app.get("/auth/google/callback")
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    let user = find_user("google-attr-none@example.com").await?;
    assert_acquisition(&user, None, None, None, None);

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn google_callback_never_overwrites_an_existing_user(app: Application) -> laravel::Result<()> {
    create!(User {
        name: "Linked",
        email: "google-linked@example.com",
        email_verified_at: None,
        password: "password",
        acquisition_source: Some("partner".to_owned()),
        acquisition_medium: None,
        acquisition_campaign: None,
        acquisition_referrer_host: None,
    })
    .await?;

    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-attr-existing")
            .name("Taylor")
            .verified_email("google-linked@example.com"),
    );

    let landing = app
        .get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .await;
    app.get("/auth/google/callback")
        .with_cookies_from(&landing)
        .await
        .assert_authenticated_as(&find_user("google-linked@example.com").await?);

    let user = find_user("google-linked@example.com").await?;
    assert_acquisition(&user, Some("partner"), None, None, None);
    assert!(user.email_verified_at.is_some());
    app.assert_database_count("users", 1).await;

    Ok(())
}
