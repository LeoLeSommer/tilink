use laravel::mail::Mailable;

#[derive(Mailable)]
#[mail(subject = "Your Tilink sign-in code: {code}")]
pub struct MagicLink {
    pub code: String,
    pub url: String,
}

#[derive(Mailable)]
#[mail(subject = "New Tilink suggestion")]
pub struct SuggestionReceived {
    pub message: String,
    pub account_email: String,
    pub reply_email: String,
}
