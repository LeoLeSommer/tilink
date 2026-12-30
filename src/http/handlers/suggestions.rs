use laravel::auth::Authenticated;
use laravel::mail;
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::invalid;

use crate::config::services::Support;
use crate::mail::SuggestionReceived;
use crate::models::{Suggestion, User};

const MESSAGE_MIN_CHARS: usize = 10;
const MESSAGE_MAX_CHARS: usize = 2000;

#[laravel::input]
#[validate(authenticated)]
pub struct SubmitSuggestion {
    #[validate(required, max_length(2000))]
    pub message: String,
    #[validate(email, max_length(254))]
    pub email: Option<String>,
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<SubmitSuggestion>) -> laravel::Result<Redirect> {
    let message = form.message.trim();

    if !(MESSAGE_MIN_CHARS..=MESSAGE_MAX_CHARS).contains(&message.chars().count()) {
        invalid!(message => "The message field must be between 10 and 2000 characters.");
    }

    let email = form
        .email
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_owned);

    create!(Suggestion {
        user_id: Some(user.id as i64),
        email: email.clone(),
        message,
    })
    .await?;

    let config = laravel::config();
    let support = config.section::<Support>();
    let recipient = support.email.trim();

    if recipient.is_empty() {
        tracing::warn!("SUPPORT_EMAIL is empty; skipping the suggestion notification");
    } else {
        let account_email = user.email.clone();
        let reply_email = email.unwrap_or_else(|| account_email.clone());
        let notification = SuggestionReceived {
            message: message.to_owned(),
            account_email,
            reply_email,
        };

        if let Err(error) = mail::to(recipient).send(notification).await {
            tracing::warn!(%error, "failed to send the suggestion notification");
        }
    }

    Ok(Redirect::back())
}
