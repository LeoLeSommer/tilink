use app::mail::SuggestionReceived;
use app::models::{Suggestion, User};
use laravel::mail;
use laravel::testing::prelude::*;

fn app_with_support() -> Application {
    app::testing::configure()
        .with_env("SUPPORT_EMAIL", "aide@example.com")
        .create()
}

fn app_without_support_email() -> Application {
    app::testing::configure().with_env("SUPPORT_EMAIL", "").create()
}

fn app_with_broken_mailer() -> Application {
    app::testing::configure()
        .with_envs([
            ("SUPPORT_EMAIL", "aide@example.com"),
            ("MAIL_MAILER", "brevo"),
            ("BREVO_API_KEY", ""),
        ])
        .create()
}

#[laravel::test(app = app_with_support)]
async fn guests_cannot_submit_a_suggestion(app: Application) -> laravel::Result<()> {
    let mail_fake = mail::fake();

    app.post("/suggestions")
        .form([("message", "Ajoutez un widget calendrier")])
        .await
        .assert_redirect_to("/login");

    app.assert_database_count("suggestions", 0).await;
    mail_fake.assert_nothing_sent();

    Ok(())
}

#[laravel::test(app = app_with_support)]
async fn a_valid_suggestion_is_stored_trimmed_and_notified(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mail_fake = mail::fake();

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "   Ajoutez un widget calendrier   ")])
        .await
        .assert_redirect_back_without_errors();

    let rows = Suggestion::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].user_id, Some(user.id as i64));
    assert_eq!(rows[0].message, "Ajoutez un widget calendrier");
    assert_eq!(rows[0].email, None);

    mail_fake.assert_sent_times::<SuggestionReceived>(1);
    mail_fake.assert_sent_where::<SuggestionReceived>(|sent| {
        sent.has_to("aide@example.com")
            && sent.subject() == "New Tilink suggestion"
            && sent.mailable().message == "Ajoutez un widget calendrier"
            && sent.mailable().account_email == user.email
            && sent.mailable().reply_email == user.email
            && sent
                .html()
                .is_some_and(|html| html.contains("Ajoutez un widget calendrier") && html.contains(&user.email))
            && sent
                .text()
                .is_some_and(|text| text.contains("Ajoutez un widget calendrier") && text.contains(&user.email))
    });

    Ok(())
}

#[laravel::test(app = app_with_support)]
async fn an_optional_reply_email_is_stored_trimmed_and_used_as_reply_address(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mail_fake = mail::fake();

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([
            ("message", "Une idée pour le thème sombre"),
            ("email", "  reply@example.com  "),
        ])
        .await
        .assert_redirect_back_without_errors();

    let row = Suggestion::first_where(Suggestion::user_id.eq(user.id as i64))
        .await?
        .expect("the suggestion was stored");
    assert_eq!(row.email.as_deref(), Some("reply@example.com"));

    mail_fake.assert_sent_where::<SuggestionReceived>(|sent| {
        sent.has_to("aide@example.com")
            && sent.mailable().reply_email == "reply@example.com"
            && sent.mailable().account_email == user.email
    });

    Ok(())
}

#[laravel::test(app = app_with_support)]
async fn invalid_suggestions_create_nothing_and_send_no_mail(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mail_fake = mail::fake();
    let too_long_message = "a".repeat(2001);
    let too_long_email = format!("{}@example.com", "a".repeat(250));

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "   court   ")])
        .await
        .assert_redirect_back_with_errors(&["message"]);

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "")])
        .await
        .assert_redirect_back_with_errors(&["message"]);

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", too_long_message.as_str())])
        .await
        .assert_redirect_back_with_errors(&["message"]);

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "Une idée pour le thème sombre"), ("email", "not-an-email")])
        .await
        .assert_redirect_back_with_errors(&["email"]);

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([
            ("message", "Une idée pour le thème sombre"),
            ("email", too_long_email.as_str()),
        ])
        .await
        .assert_redirect_back_with_errors(&["email"]);

    app.assert_database_count("suggestions", 0).await;
    mail_fake.assert_nothing_sent();

    Ok(())
}

#[laravel::test(app = app_without_support_email)]
async fn an_empty_support_email_stores_the_suggestion_without_mail(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mail_fake = mail::fake();

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "Une idée sans adresse support")])
        .await
        .assert_redirect_back_without_errors();

    app.assert_database_count("suggestions", 1).await;
    mail_fake.assert_nothing_sent();

    Ok(())
}

#[laravel::test(app = app_with_broken_mailer)]
async fn a_mail_failure_still_stores_the_suggestion_and_redirects(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "Une idée malgré la panne d'e-mail")])
        .await
        .assert_redirect_back_without_errors();

    app.assert_database_count("suggestions", 1).await;

    Ok(())
}

#[laravel::test(app = app_with_support)]
async fn suggestions_are_throttled_to_five_per_minute(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let mail_fake = mail::fake();

    for _ in 0..5 {
        app.post("/suggestions")
            .acting_as(&user)
            .from("/default")
            .form([("message", "Une idée pour Tilink")])
            .await
            .assert_redirect_back_without_errors();
    }

    app.post("/suggestions")
        .acting_as(&user)
        .from("/default")
        .form([("message", "Une idée pour Tilink")])
        .await
        .assert_status(429);

    app.assert_database_count("suggestions", 5).await;
    mail_fake.assert_sent_times::<SuggestionReceived>(5);

    Ok(())
}
