use app::mail::MagicLink;
use app::models::{MagicLinkToken, Page, User};
use app::pages::document::PageDocument;
use laravel::auth::social::{self, Provider};
use laravel::mail;
use laravel::model::create;
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use sha2::{Digest, Sha256};

const GOOGLE_ERROR: &str = "Google sign-in could not be completed. Please try again.";

fn app_with_google() -> Application {
    app::testing::configure()
        .with_envs([
            ("GOOGLE_CLIENT_ID", "test-client-id"),
            ("GOOGLE_CLIENT_SECRET", "test-client-secret"),
            ("GOOGLE_REDIRECT_URI", "/auth/google/callback"),
        ])
        .create()
}

fn link_path(url: &str) -> String {
    url[url.find("/auth/magic-link/").expect("the mail contains a magic link")..].to_owned()
}

async fn request_link(app: &Application, email: &str) -> String {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", email)])
        .await
        .assert_redirect_to("/login");

    let url = mail_fake.sent::<MagicLink>()[0].mailable().url.clone();

    link_path(&url)
}

async fn request_code(app: &Application, email: &str) -> String {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", email)])
        .await
        .assert_redirect_to("/login");

    mail_fake.sent::<MagicLink>()[0].mailable().code.clone()
}

async fn assert_code_rejected(app: &Application, email: &str, code: &str) {
    let response = app
        .post("/login/code")
        .from("/login")
        .form([("email", email), ("code", code)])
        .await;
    response.assert_redirect_to("/login").assert_guest();

    app.get("/login")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("Login")
        .flash("sent", true)
        .flash("email", email)
        .flash("error", "This sign-in code is invalid or has expired.");
}

#[laravel::test]
async fn the_login_page_titles_the_document(app: Application) {
    app.get("/login").await.assert_head().title("Sign in · Tilink");
}

#[laravel::test]
async fn the_login_page_localizes_its_title_and_description(app: Application) {
    app.get("/login")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Connectez-vous · Tilink")
        .meta("description", "Une grille personnalisée de widgets.");
}

#[laravel::test]
async fn the_onboarding_page_titles_the_document(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/onboarding/slug")
        .acting_as(&user)
        .await
        .assert_head()
        .title("Choose your page link · Tilink");

    Ok(())
}

#[laravel::test]
async fn the_onboarding_page_localizes_its_title_and_description(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/onboarding/slug")
        .acting_as(&user)
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Choisissez le lien de votre page · Tilink")
        .meta("description", "Une grille personnalisée de widgets.");

    Ok(())
}

#[laravel::test]
async fn requesting_a_magic_link_emails_a_sign_in_link(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    let response = app.post("/login").form([("email", " Taylor@Example.com ")]).await;
    response.assert_redirect_to("/login");

    app.get("/login")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("Login")
        .flash("sent", true)
        .flash("email", "taylor@example.com");

    mail_fake.assert_sent_where::<MagicLink>(|sent| {
        sent.has_to("taylor@example.com")
            && sent
                .mailable()
                .url
                .starts_with(&format!("{}/auth/magic-link/", laravel::config().app.url))
    });

    app.assert_database_count("magic_link_tokens", 1).await;

    let token = MagicLinkToken::first_where(MagicLinkToken::email.eq("taylor@example.com"))
        .await?
        .expect("the token was stored");
    assert!(token.used_at.is_none());
    assert_eq!(token.token_hash.len(), 64);
    assert!(token.token_hash.chars().all(|c| c.is_ascii_hexdigit()));
    assert_eq!(token.attempts, 0);

    let sent = &mail_fake.sent::<MagicLink>()[0];
    let code = sent.mailable().code.clone();
    let url = sent.mailable().url.clone();

    assert_eq!(code.len(), 6);
    assert!(code.bytes().all(|b| b.is_ascii_digit()));

    let html = sent.html().expect("the email has an HTML body");
    assert!(html.contains(&code));
    assert!(html.contains("/auth/magic-link/"));
    let text = sent.text().expect("the email has a plain-text body");
    assert!(text.contains(&code));
    assert!(text.contains(&url));

    let code_hash = token.code_hash.expect("the code hash is stored");
    let code_salt = token.code_salt.expect("the code salt is stored");
    assert_eq!(code_hash.len(), 64);
    assert!(code_hash.chars().all(|c| c.is_ascii_hexdigit()));
    assert_ne!(code_hash, code);
    assert_ne!(code_salt, code);
    assert!(!token.token_hash.contains(&code));
    assert!(!url.ends_with(&token.token_hash));
    assert!(!html.contains(&token.token_hash));

    Ok(())
}

#[laravel::test]
async fn a_magic_link_creates_the_user_and_onboards_them(app: Application) -> laravel::Result<()> {
    let path = request_link(&app, "new@example.com").await;

    let response = app.get(&path).await;
    response.assert_redirect_to("/onboarding/slug").assert_authenticated();

    let user = User::first_where(User::email.eq("new@example.com"))
        .await?
        .expect("the user was created");
    assert!(user.email_verified_at.is_some());
    assert_eq!(user.name, "");
    app.assert_database_count("users", 1).await;

    let onboarding = app.get("/onboarding/slug").with_cookies_from(&response).await;
    onboarding
        .assert_inertia()
        .component("Slug")
        .equals("baseUrl", laravel::config().app.url.clone())
        .equals("auth.user.id", json!(user.id));

    app.post("/onboarding/slug")
        .with_cookies_from(&response)
        .form([("slug", "My Page")])
        .await
        .assert_redirect_to("/my-page");

    app.assert_database_has(
        "pages",
        json!({
            "slug": "my-page",
            "owner_id": user.id as i64,
        }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn a_magic_link_signs_in_an_existing_account_on_its_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    let path = request_link(&app, &user.email).await;

    app.get(&path)
        .await
        .assert_redirect_to("/mine")
        .assert_authenticated_as(&user);

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_magic_link_works_only_once(app: Application) -> laravel::Result<()> {
    let path = request_link(&app, "once@example.com").await;

    app.get(&path)
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    let replay = app.get(&path).await;
    replay.assert_redirect_to("/login").assert_guest();

    app.get("/login")
        .with_cookies_from(&replay)
        .await
        .assert_inertia()
        .component("Login")
        .flash("error", "This sign-in link is invalid or has expired.");

    Ok(())
}

#[laravel::test]
async fn a_valid_code_signs_in_an_existing_account_on_its_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    let code = request_code(&app, &user.email).await;

    app.post("/login/code")
        .from("/login")
        .form([("email", user.email.as_str()), ("code", code.as_str())])
        .await
        .assert_redirect_to("/mine")
        .assert_authenticated_as(&user);

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_valid_code_creates_the_user_and_onboards_them(app: Application) -> laravel::Result<()> {
    let code = request_code(&app, "new@example.com").await;

    let response = app
        .post("/login/code")
        .from("/login")
        .form([("email", "new@example.com"), ("code", code.as_str())])
        .await;
    response.assert_redirect_to("/onboarding/slug").assert_authenticated();

    let user = User::first_where(User::email.eq("new@example.com"))
        .await?
        .expect("the user was created");
    assert!(user.email_verified_at.is_some());
    assert_eq!(user.name, "");
    app.assert_database_count("users", 1).await;

    app.get("/onboarding/slug")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("Slug")
        .equals("auth.user.id", json!(user.id));

    Ok(())
}

#[laravel::test]
async fn a_code_with_leading_zeros_signs_in(app: Application) -> laravel::Result<()> {
    let code = "000123";
    let salt = "salt-for-leading-zeros";
    let code_hash = hex::encode(Sha256::digest(format!("{salt}:{code}")));
    let token_hash = hex::encode(Sha256::digest("leading-zeros-token"));

    create!(MagicLinkToken {
        email: "zeros@example.com",
        token_hash,
        code_hash: Some(code_hash),
        code_salt: Some(salt.to_owned()),
        expires_at: laravel::now().plus(15.minutes()),
    })
    .await?;

    app.post("/login/code")
        .from("/login")
        .form([("email", "zeros@example.com"), ("code", code)])
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_code_must_be_six_digits(app: Application) {
    app.post("/login/code")
        .from("/login")
        .form([("email", "short@example.com"), ("code", "12345")])
        .await
        .assert_redirect_back_with_errors(&["code"]);

    app.assert_database_count("users", 0).await;
}

#[laravel::test]
async fn five_wrong_codes_invalidate_the_code(app: Application) -> laravel::Result<()> {
    let code = request_code(&app, "wrong@example.com").await;
    let wrong = if code == "000000" { "000001" } else { "000000" };

    for _ in 0..5 {
        assert_code_rejected(&app, "wrong@example.com", wrong).await;
    }

    let token = MagicLinkToken::first_where(MagicLinkToken::email.eq("wrong@example.com"))
        .await?
        .expect("the token was stored");
    assert_eq!(token.attempts, 5);
    assert!(token.used_at.is_none());

    assert_code_rejected(&app, "wrong@example.com", &code).await;
    app.assert_database_count("users", 0).await;

    Ok(())
}

#[laravel::test]
async fn an_expired_code_is_rejected(app: Application) -> laravel::Result<()> {
    let code = request_code(&app, "late-code@example.com").await;

    app.travel(16.minutes());

    assert_code_rejected(&app, "late-code@example.com", &code).await;
    app.assert_database_count("users", 0).await;

    Ok(())
}

#[laravel::test]
async fn a_new_login_request_invalidates_previous_codes_and_links(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", "again@example.com")])
        .await
        .assert_redirect_to("/login");
    let first = mail_fake.sent::<MagicLink>()[0].clone();
    let first_code = first.mailable().code.clone();
    let first_path = link_path(&first.mailable().url);

    app.post("/login")
        .form([("email", "again@example.com")])
        .await
        .assert_redirect_to("/login");
    let second_code = mail_fake.sent::<MagicLink>()[1].mailable().code.clone();

    assert_code_rejected(&app, "again@example.com", &first_code).await;
    app.get(&first_path).await.assert_redirect_to("/login");

    app.post("/login/code")
        .from("/login")
        .form([("email", "again@example.com"), ("code", second_code.as_str())])
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn using_the_code_consumes_the_link_and_vice_versa(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", "pair@example.com")])
        .await
        .assert_redirect_to("/login");
    let sent = mail_fake.sent::<MagicLink>()[0].clone();
    let code = sent.mailable().code.clone();
    let path = link_path(&sent.mailable().url);

    app.post("/login/code")
        .from("/login")
        .form([("email", "pair@example.com"), ("code", code.as_str())])
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    let link_replay = app.get(&path).await;
    link_replay.assert_redirect_to("/login").assert_guest();
    app.get("/login")
        .with_cookies_from(&link_replay)
        .await
        .assert_inertia()
        .component("Login")
        .flash("error", "This sign-in link is invalid or has expired.");

    app.post("/login")
        .form([("email", "pair@example.com")])
        .await
        .assert_redirect_to("/login");
    let second = mail_fake.sent::<MagicLink>()[1].clone();
    let second_code = second.mailable().code.clone();
    let second_path = link_path(&second.mailable().url);

    app.get(&second_path)
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    assert_code_rejected(&app, "pair@example.com", &second_code).await;

    Ok(())
}

#[laravel::test]
async fn code_verifications_are_rate_limited_per_ip(app: Application) {
    for _ in 0..30 {
        app.post("/login/code")
            .form([("email", "throttle@example.com"), ("code", "000000")])
            .await
            .assert_redirect_to("/login");
    }

    app.post("/login/code")
        .form([("email", "throttle@example.com"), ("code", "000000")])
        .await
        .assert_status(429);
}

#[laravel::test]
async fn expired_and_invalid_magic_links_redirect_to_login(app: Application) -> laravel::Result<()> {
    let path = request_link(&app, "late@example.com").await;

    app.travel(16.minutes());

    app.get(&path).await.assert_redirect_to("/login");
    app.get("/auth/magic-link/not-a-real-token")
        .await
        .assert_redirect_to("/login");

    app.assert_database_count("users", 0).await;

    Ok(())
}

#[laravel::test]
async fn magic_link_requests_are_rate_limited_per_email(app: Application) {
    for _ in 0..3 {
        app.post("/login")
            .form([("email", "rate@example.com")])
            .await
            .assert_redirect_to("/login");
    }

    app.post("/login")
        .form([("email", "rate@example.com")])
        .await
        .assert_status(429);
}

#[laravel::test]
async fn magic_link_redemptions_are_rate_limited_per_ip(app: Application) {
    for _ in 0..30 {
        app.get("/auth/magic-link/not-a-real-token")
            .await
            .assert_redirect_to("/login");
    }

    app.get("/auth/magic-link/not-a-real-token").await.assert_status(429);
}

#[laravel::test]
async fn guests_are_redirected_to_login_from_onboarding(app: Application) {
    app.get("/onboarding/slug").await.assert_redirect_to("/login");

    app.post("/onboarding/slug")
        .form([("slug", "mine")])
        .await
        .assert_redirect_to("/login");
}

#[laravel::test]
async fn onboarding_rejects_taken_and_reserved_slugs(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Page {
        slug: "taken",
        content: PageDocument::default(),
    })
    .await?;

    app.post("/onboarding/slug")
        .acting_as(&user)
        .from("/onboarding/slug")
        .form([("slug", "taken")])
        .await
        .assert_redirect_back_with_errors(&["slug"]);

    app.post("/onboarding/slug")
        .acting_as(&user)
        .from("/onboarding/slug")
        .form([("slug", "api")])
        .await
        .assert_redirect_back_with_errors(&["slug"]);

    app.assert_database_count("pages", 1).await;

    Ok(())
}

#[laravel::test]
async fn onboarding_redirects_a_user_who_already_owns_a_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Page {
        slug: "existing",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    app.get("/onboarding/slug")
        .acting_as(&user)
        .await
        .assert_redirect_to("/existing");

    app.post("/onboarding/slug")
        .acting_as(&user)
        .form([("slug", "another")])
        .await
        .assert_redirect_to("/existing");

    app.assert_database_count("pages", 1).await;

    Ok(())
}

#[laravel::test]
async fn logging_out_clears_the_session(app: Application) -> laravel::Result<()> {
    let path = request_link(&app, "bye@example.com").await;
    let login = app.get(&path).await;
    login.assert_redirect_to("/onboarding/slug");

    let logout = app.post("/logout").with_cookies_from(&login).await;
    logout.assert_redirect_to("/").assert_guest();

    app.get("/onboarding/slug")
        .with_cookies_from(&logout)
        .await
        .assert_redirect_to("/login");

    Ok(())
}

#[laravel::test]
async fn signed_in_users_visiting_login_are_redirected_to_their_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    app.get("/login").acting_as(&user).await.assert_redirect_to("/mine");

    let new_user = User::factory().create().await?;
    app.get("/login")
        .acting_as(&new_user)
        .await
        .assert_redirect_to("/onboarding/slug");

    Ok(())
}

#[laravel::test]
async fn the_landing_page_links_signed_in_users_to_their_dashboard(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("dashboardHref", json!("/onboarding/slug"));

    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    app.get("/")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("dashboardHref", json!("/mine"));

    Ok(())
}

fn dev_login_app(extra_env: impl IntoIterator<Item = (&'static str, &'static str)>) -> Application {
    app::testing::configure().with_envs(extra_env).create()
}

fn app_with_dev_login() -> Application {
    dev_login_app([("DEV_LOGIN_EMAIL", "dev@example.com"), ("DEV_LOGIN_SLUG", "default")])
}

fn app_with_dev_login_and_blank_slug() -> Application {
    dev_login_app([("DEV_LOGIN_EMAIL", "dev@example.com"), ("DEV_LOGIN_SLUG", "")])
}

fn app_with_dev_login_and_invalid_slug() -> Application {
    dev_login_app([("DEV_LOGIN_EMAIL", "dev@example.com"), ("DEV_LOGIN_SLUG", "api")])
}

fn app_with_dev_login_and_unset_slug() -> Application {
    dev_login_app([("DEV_LOGIN_EMAIL", "dev@example.com")])
}

fn app_with_blank_dev_login_email() -> Application {
    dev_login_app([("DEV_LOGIN_EMAIL", "")])
}

#[laravel::test(app = app_with_dev_login)]
async fn dev_login_signs_in_the_configured_email_and_creates_its_page(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    let response = app.post("/login").form([("email", " DEV@Example.com ")]).await;
    response.assert_redirect_to("/default").assert_authenticated();
    mail_fake.assert_sent_times::<MagicLink>(0);
    app.assert_database_count("magic_link_tokens", 0).await;

    let user = User::first_where(User::email.eq("dev@example.com"))
        .await?
        .expect("the dev user was created");
    assert!(user.email_verified_at.is_some());
    response.assert_authenticated_as(&user);

    let page = Page::first_where(Page::slug.eq("default"))
        .await?
        .expect("the dev page was created");
    assert_eq!(page.owner_id, Some(user.id as i64));
    assert!(page.onboarded_at.is_some());

    for _ in 0..4 {
        app.post("/login")
            .form([("email", "dev@example.com")])
            .await
            .assert_redirect_to("/default")
            .assert_authenticated_as(&user);
    }

    mail_fake.assert_sent_times::<MagicLink>(0);
    app.assert_database_count("users", 1).await;
    app.assert_database_count("pages", 1).await;
    app.assert_database_count("magic_link_tokens", 0).await;

    Ok(())
}

#[laravel::test]
async fn dev_login_is_disabled_when_the_email_is_unset(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/login");

    mail_fake.assert_sent_times::<MagicLink>(1);
    app.assert_database_count("users", 0).await;
    app.assert_database_count("magic_link_tokens", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_blank_dev_login_email)]
async fn dev_login_is_disabled_when_the_email_is_blank(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/login");

    mail_fake.assert_sent_times::<MagicLink>(1);
    app.assert_database_count("users", 0).await;
    app.assert_database_count("magic_link_tokens", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login)]
async fn dev_login_leaves_other_emails_on_the_magic_link_flow(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    app.post("/login")
        .form([("email", "other@example.com")])
        .await
        .assert_redirect_to("/login");

    mail_fake.assert_sent_times::<MagicLink>(1);
    app.assert_database_count("users", 0).await;
    app.assert_database_count("magic_link_tokens", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login)]
async fn dev_login_never_takes_over_a_slug_owned_by_another_user(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    create!(Page {
        slug: "default",
        content: PageDocument::default(),
        owner_id: Some(owner.id as i64),
    })
    .await?;

    let response = app.post("/login").form([("email", "dev@example.com")]).await;
    response.assert_redirect_to("/onboarding/slug").assert_authenticated();

    let user = User::first_where(User::email.eq("dev@example.com"))
        .await?
        .expect("the dev user was created");
    response.assert_authenticated_as(&user);

    let page = Page::first_where(Page::slug.eq("default"))
        .await?
        .expect("the page still exists");
    assert_eq!(page.owner_id, Some(owner.id as i64));
    app.assert_database_count("pages", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login)]
async fn dev_login_falls_back_for_an_ownerless_seed_page(app: Application) -> laravel::Result<()> {
    create!(Page {
        slug: "default",
        content: PageDocument::default(),
    })
    .await?;

    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated();

    let page = Page::first_where(Page::slug.eq("default"))
        .await?
        .expect("the page still exists");
    assert!(page.owner_id.is_none());
    app.assert_database_count("pages", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login)]
async fn dev_login_falls_back_to_the_existing_page_when_the_slug_is_taken(app: Application) -> laravel::Result<()> {
    let other = User::factory().create().await?;
    create!(Page {
        slug: "default",
        content: PageDocument::default(),
        owner_id: Some(other.id as i64),
    })
    .await?;
    create!(User {
        name: "Dev",
        email: "dev@example.com",
        email_verified_at: laravel::now(),
        password: "password",
    })
    .await?;
    let dev = User::first_where(User::email.eq("dev@example.com"))
        .await?
        .expect("the dev user exists");
    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(dev.id as i64),
    })
    .await?;

    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/mine")
        .assert_authenticated_as(&dev);

    app.assert_database_count("pages", 2).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login_and_blank_slug)]
async fn dev_login_blank_slug_falls_back_to_default(app: Application) -> laravel::Result<()> {
    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/default")
        .assert_authenticated();

    app.assert_database_has("pages", json!({ "slug": "default" })).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login_and_unset_slug)]
async fn dev_login_unset_slug_falls_back_to_default(app: Application) -> laravel::Result<()> {
    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/default")
        .assert_authenticated();

    app.assert_database_has("pages", json!({ "slug": "default" })).await;

    Ok(())
}

#[laravel::test(app = app_with_dev_login_and_invalid_slug)]
async fn dev_login_invalid_slug_falls_back_to_default(app: Application) -> laravel::Result<()> {
    app.post("/login")
        .form([("email", "dev@example.com")])
        .await
        .assert_redirect_to("/default")
        .assert_authenticated();

    app.assert_database_has("pages", json!({ "slug": "default" })).await;

    Ok(())
}

#[laravel::test]
async fn the_shared_auth_prop_exposes_the_signed_in_user(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/onboarding/slug")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Slug")
        .equals("auth.user.id", json!(user.id))
        .equals("auth.user.email", json!(user.email))
        .equals("auth.user.name", json!(user.name));

    app.get("/login")
        .await
        .assert_inertia()
        .component("Login")
        .equals("auth.user", json!(null));

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn google_redirect_sends_the_user_to_google(app: Application) {
    let social = social::fake();

    app.get("/auth/google/redirect").await.assert_redirect();

    social.assert_redirected(Provider::GOOGLE);
}

#[laravel::test(app = app_with_google)]
async fn a_google_login_creates_the_user_once_and_signs_in(app: Application) -> laravel::Result<()> {
    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-123")
            .name("Taylor")
            .verified_email("google-new@example.com"),
    );

    let response = app.get("/auth/google/callback").await;
    response.assert_redirect_to("/onboarding/slug").assert_authenticated();

    let user = User::first_where(User::email.eq("google-new@example.com"))
        .await?
        .expect("the user was created");
    assert_eq!(user.name, "Taylor");
    assert!(user.email_verified_at.is_some());
    assert_eq!(user.provider, Some(Provider::GOOGLE));
    assert_eq!(user.provider_id.as_deref(), Some("google-123"));
    app.assert_database_count("users", 1).await;

    app.get("/auth/google/callback")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated_as(&user);

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn a_google_account_links_an_existing_account_by_verified_email(app: Application) -> laravel::Result<()> {
    let user = User::factory().unverified().create().await?;

    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-456").verified_email(user.email.as_str()),
    );

    app.get("/auth/google/callback")
        .await
        .assert_redirect_to("/onboarding/slug")
        .assert_authenticated_as(&user);

    app.assert_database_count("users", 1).await;

    let linked = User::first_where(User::email.eq(&user.email))
        .await?
        .expect("the account still exists");
    assert_eq!(linked.id, user.id);
    assert!(linked.email_verified_at.is_some());
    assert_eq!(linked.provider, Some(Provider::GOOGLE));
    assert_eq!(linked.provider_id.as_deref(), Some("google-456"));

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn a_google_account_signs_in_an_existing_account_on_its_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-789").verified_email(user.email.as_str()),
    );

    app.get("/auth/google/callback")
        .await
        .assert_redirect_to("/mine")
        .assert_authenticated_as(&user);

    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn a_cancelled_google_login_returns_to_login_with_an_error(app: Application) -> laravel::Result<()> {
    let _social = social::fake().denied(Provider::GOOGLE);

    let response = app.get("/auth/google/callback").await;
    response.assert_redirect_to("/login").assert_guest();

    app.get("/login")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("Login")
        .flash("error", GOOGLE_ERROR);

    app.assert_database_count("users", 0).await;

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn a_google_callback_with_a_bad_state_returns_to_login(app: Application) -> laravel::Result<()> {
    let response = app.get("/auth/google/callback?state=unexpected").await;
    response.assert_redirect_to("/login").assert_guest();

    app.get("/login")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("Login")
        .flash("error", GOOGLE_ERROR);

    app.assert_database_count("users", 0).await;

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn an_unverified_google_email_returns_to_login_with_an_error(app: Application) -> laravel::Result<()> {
    let _social = social::fake().with(
        Provider::GOOGLE,
        social::User::fake("google-unverified").unverified_email("unverified@example.com"),
    );

    let response = app.get("/auth/google/callback").await;
    response.assert_redirect_to("/login").assert_guest();

    app.get("/login")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("Login")
        .flash("error", GOOGLE_ERROR);

    app.assert_database_count("users", 0).await;

    Ok(())
}

#[laravel::test(app = app_with_google)]
async fn the_login_page_shows_the_google_button_when_configured(app: Application) {
    app.get("/login")
        .await
        .assert_inertia()
        .component("Login")
        .equals("googleEnabled", json!(true));
}

#[laravel::test]
async fn the_login_page_hides_the_google_button_when_not_configured(app: Application) {
    app.get("/login")
        .await
        .assert_inertia()
        .component("Login")
        .equals("googleEnabled", json!(false));

    app.get("/auth/google/redirect").await.assert_status(404);
}

fn google_app_with_trusted_proxies(trusted_proxies: &'static str) -> Application {
    app::testing::configure()
        .with_envs([
            ("GOOGLE_CLIENT_ID", "test-client-id"),
            ("GOOGLE_CLIENT_SECRET", "test-client-secret"),
            ("GOOGLE_REDIRECT_URI", "/auth/google/callback"),
            ("TRUSTED_PROXIES", trusted_proxies),
        ])
        .create()
}

fn app_with_trusted_gateway() -> Application {
    google_app_with_trusted_proxies("10.0.0.1")
}

fn app_with_empty_trusted_proxies() -> Application {
    google_app_with_trusted_proxies("")
}

fn app_with_an_invalid_trusted_proxy() -> Application {
    google_app_with_trusted_proxies("not-an-ip")
}

#[laravel::test(app = app_with_trusted_gateway)]
async fn a_trusted_proxy_builds_the_google_redirect_uri_over_https(app: Application) {
    app.get("/auth/google/redirect")
        .with_ip([10, 0, 0, 1])
        .header("x-forwarded-proto", "https")
        .await
        .assert_redirect_contains("redirect_uri=https%3A%2F%2F")
        .assert_redirect_contains("%2Fauth%2Fgoogle%2Fcallback");
}

#[laravel::test(app = app_with_empty_trusted_proxies)]
async fn an_empty_trusted_proxies_setting_ignores_the_forwarded_scheme(app: Application) {
    app.get("/auth/google/redirect")
        .with_ip([10, 0, 0, 1])
        .header("x-forwarded-proto", "https")
        .await
        .assert_redirect_contains("redirect_uri=http%3A%2F%2F")
        .assert_redirect_contains("%2Fauth%2Fgoogle%2Fcallback");
}

#[laravel::test(app = app_with_trusted_gateway)]
async fn an_untrusted_peer_cannot_set_the_forwarded_scheme(app: Application) {
    app.get("/auth/google/redirect")
        .with_ip([10, 0, 0, 2])
        .header("x-forwarded-proto", "https")
        .await
        .assert_redirect_contains("redirect_uri=http%3A%2F%2F")
        .assert_redirect_contains("%2Fauth%2Fgoogle%2Fcallback");
}

#[laravel::test(app = app_with_an_invalid_trusted_proxy)]
async fn an_invalid_trusted_proxy_entry_is_ignored(app: Application) {
    app.get("/auth/google/redirect")
        .with_ip([10, 0, 0, 1])
        .header("x-forwarded-proto", "https")
        .await
        .assert_redirect_contains("redirect_uri=http%3A%2F%2F")
        .assert_redirect_contains("%2Fauth%2Fgoogle%2Fcallback");
}

fn csrf_token_from(response: &TestResponse) -> String {
    let html = response.text();
    let marker = "<meta name=\"csrf-token\" content=\"";
    let start = html.find(marker).expect("the page renders the csrf meta tag") + marker.len();
    let rest = &html[start..];
    let end = rest.find('"').expect("the csrf meta tag has a closing quote");
    rest[..end].to_owned()
}

#[laravel::test]
async fn a_native_login_form_with_the_csrf_token_reaches_the_code_step(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    let login_page = app.get("/login").await;
    login_page.assert_ok();
    let token = csrf_token_from(&login_page);
    login_page
        .assert_inertia()
        .component("Login")
        .equals("csrfToken", token.clone());

    let response = app
        .post("/login")
        .with_cookies_from(&login_page)
        .header("sec-fetch-site", "cross-site")
        .form([("_token", token.as_str()), ("email", "native@example.com")])
        .await;
    response.assert_redirect_to("/login").assert_guest();

    let sent_page = app.get("/login").with_cookies_from(&response).await;
    sent_page
        .assert_ok()
        .assert_inertia()
        .component("Login")
        .flash("sent", true)
        .flash("email", "native@example.com")
        .equals("csrfToken", &token);
    assert_eq!(csrf_token_from(&sent_page), token);

    mail_fake.assert_sent_where::<MagicLink>(|sent| sent.has_to("native@example.com"));
    app.assert_database_count("magic_link_tokens", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_native_code_form_signs_in_and_reports_a_wrong_code(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    let login_page = app.get("/login").await;
    let token = csrf_token_from(&login_page);
    let response = app
        .post("/login")
        .with_cookies_from(&login_page)
        .header("sec-fetch-site", "cross-site")
        .form([("_token", token.as_str()), ("email", "native@example.com")])
        .await;
    response.assert_redirect_to("/login");

    let sent_page = app.get("/login").with_cookies_from(&response).await;
    let sent_token = csrf_token_from(&sent_page);
    let code = mail_fake.sent::<MagicLink>()[0].mailable().code.clone();
    let wrong = if code == "000000" { "000001" } else { "000000" };

    let rejected = app
        .post("/login/code")
        .with_cookies_from(&sent_page)
        .header("sec-fetch-site", "cross-site")
        .form([
            ("_token", sent_token.as_str()),
            ("email", "native@example.com"),
            ("code", wrong),
        ])
        .await;
    rejected.assert_redirect_to("/login").assert_guest();

    app.get("/login")
        .with_cookies_from(&rejected)
        .await
        .assert_inertia()
        .component("Login")
        .flash("sent", true)
        .flash("email", "native@example.com")
        .flash("error", "This sign-in code is invalid or has expired.");

    let signed_in = app
        .post("/login/code")
        .with_cookies_from(&sent_page)
        .header("sec-fetch-site", "cross-site")
        .form([
            ("_token", sent_token.as_str()),
            ("email", "native@example.com"),
            ("code", code.as_str()),
        ])
        .await;
    signed_in.assert_redirect_to("/onboarding/slug").assert_authenticated();
    app.assert_database_count("users", 1).await;

    Ok(())
}

#[laravel::test]
async fn native_sign_in_forms_without_a_valid_csrf_token_are_rejected(app: Application) -> laravel::Result<()> {
    let login_page = app.get("/login").await;

    app.post("/login")
        .with_cookies_from(&login_page)
        .header("sec-fetch-site", "cross-site")
        .form([("email", "native@example.com")])
        .await
        .assert_status(403)
        .assert_header("x-csrf-error", "token-mismatch");

    app.post("/login")
        .with_cookies_from(&login_page)
        .header("sec-fetch-site", "cross-site")
        .form([("_token", "forged"), ("email", "native@example.com")])
        .await
        .assert_status(403)
        .assert_header("x-csrf-error", "token-mismatch");

    app.post("/login/code")
        .with_cookies_from(&login_page)
        .header("sec-fetch-site", "cross-site")
        .form([("email", "native@example.com"), ("code", "123456")])
        .await
        .assert_status(403)
        .assert_header("x-csrf-error", "token-mismatch");

    app.assert_database_count("magic_link_tokens", 0).await;
    app.assert_database_count("users", 0).await;

    Ok(())
}
