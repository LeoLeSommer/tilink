use laravel::Application;
use laravel::http::{Method, client};
use laravel::mail::{self, Message};
use serde_json::json;

fn app_with_brevo() -> Application {
    app::testing::configure()
        .with_envs([
            ("MAIL_MAILER", "brevo"),
            ("BREVO_API_KEY", "xkeysib-test"),
            ("MAIL_FROM_ADDRESS", "hello@tilink.fr"),
            ("MAIL_FROM_NAME", "Tilink"),
        ])
        .create()
}

fn app_without_brevo_key() -> Application {
    app::testing::configure()
        .with_envs([("MAIL_MAILER", "brevo"), ("BREVO_API_KEY", "")])
        .create()
}

#[laravel::test]
async fn the_sign_in_mail_leads_with_the_code_and_keeps_the_link(_app: Application) -> laravel::Result<()> {
    let url = "https://tilink.test/auth/magic-link/token";
    let email = mail::render(app::mail::MagicLink {
        code: "012345".into(),
        url: url.into(),
    })?;

    assert_eq!(email.subject(), "Your Tilink sign-in code: 012345");

    let html = email.html().expect("the mail has an HTML body");
    assert!(html.contains("012345"));
    assert!(html.contains(url));

    let text = email.text().expect("the mail has a plain-text body");
    assert!(text.contains("012345"));
    assert!(text.contains(url));

    Ok(())
}

#[laravel::test]
async fn the_suggestion_notification_renders_the_message_and_both_addresses(_app: Application) -> laravel::Result<()> {
    let email = mail::render(app::mail::SuggestionReceived {
        message: "Add a dark mode <script>alert(1)</script>".into(),
        account_email: "taylor@example.com".into(),
        reply_email: "reply@example.com".into(),
    })?;

    assert_eq!(email.subject(), "New Tilink suggestion");

    let html = email.html().expect("the mail has an HTML body");
    assert!(html.contains("Add a dark mode"));
    assert!(html.contains("taylor@example.com"));
    assert!(html.contains("reply@example.com"));
    assert!(html.contains("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert!(!html.contains("<script>alert(1)</script>"));

    let text = email.text().expect("the mail has a plain-text body");
    assert!(text.contains("Add a dark mode"));
    assert!(text.contains("taylor@example.com"));
    assert!(text.contains("reply@example.com"));

    Ok(())
}

#[laravel::test(app = app_with_brevo)]
async fn brevo_sends_the_email_through_its_api(_app: Application) -> laravel::Result<()> {
    let http = client::fake().with(
        "api.brevo.com/v3/smtp/email",
        client::response()
            .status(201)
            .json(json!({ "messageId": "<201@smtp-relay.mailin.fr>" })),
    );

    let sent = mail::to("taylor@example.com")
        .send(
            Message::new()
                .subject("Your Tilink sign-in link")
                .html("<p>Sign in</p>")
                .text("Sign in"),
        )
        .await?;

    assert_eq!(sent.id(), Some("<201@smtp-relay.mailin.fr>"));
    http.assert_sent_count(1);
    http.assert_sent(|request| {
        request.method() == Method::POST
            && request.url() == "https://api.brevo.com/v3/smtp/email"
            && request.has_header("api-key", "xkeysib-test")
            && request.data()["sender"]["email"] == "hello@tilink.fr"
            && request.data()["sender"]["name"] == "Tilink"
            && request.data()["to"][0]["email"] == "taylor@example.com"
            && request.data()["subject"] == "Your Tilink sign-in link"
            && request.data()["htmlContent"] == "<p>Sign in</p>"
            && request.data()["textContent"] == "Sign in"
    });

    Ok(())
}

#[laravel::test(app = app_with_brevo)]
async fn brevo_reports_a_provider_rejection(_app: Application) {
    let http = client::fake().with(
        "api.brevo.com/v3/smtp/email",
        client::response().status(400).json(json!({
            "code": "invalid_parameter",
            "message": "Sender is not valid",
        })),
    );

    let error = mail::to("taylor@example.com")
        .send(Message::new().subject("Hello").text("Hello"))
        .await
        .unwrap_err();

    let error = format!("{error:#}");
    assert!(
        error.contains("Sender is not valid"),
        "the error carries Brevo's message: {error}"
    );
    http.assert_sent_count(1);
}

#[laravel::test(app = app_without_brevo_key)]
async fn a_missing_brevo_key_fails_the_send_not_the_startup(_app: Application) {
    let error = mail::to("taylor@example.com")
        .send(Message::new().subject("Hello").text("Hello"))
        .await
        .unwrap_err();

    assert!(
        error.to_string().contains("BREVO_API_KEY"),
        "the error names the missing variable: {error}"
    );
}
