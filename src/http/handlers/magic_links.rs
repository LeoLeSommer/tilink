use laravel::auth::Auth;
use laravel::inertia;
use laravel::mail;
use laravel::model::create;
use laravel::model::update;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::str::random;
use laravel::time::ZonedDateTime;
use laravel::validation::ValidRequest;
use sha2::{Digest, Sha256};

use crate::analytics;
use crate::config::services::DevLogin;
use crate::mail::MagicLink;
use crate::models::{MagicLinkToken, Page, User};
use crate::pages::document::PageDocument;
use crate::pages::slug;

const CODE_DIGITS: usize = 6;
const CODE_MAX_ATTEMPTS: i64 = 5;
const CODE_ERROR: &str = "This sign-in code is invalid or has expired.";
const DEFAULT_DEV_LOGIN_SLUG: &str = "default";

#[laravel::input]
#[validate(anyone)]
pub struct RequestMagicLink {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct VerifyCode {
    #[transform(lowercase)]
    #[validate(required, email)]
    pub email: String,
    #[validate(required, digits(6))]
    pub code: String,
}

pub async fn store(auth: Auth<User>, request: ValidRequest<RequestMagicLink>) -> laravel::Result<Redirect> {
    let email = request.email.clone();
    let ip = request.request().ip();

    let config = laravel::config();
    let dev_login = config.section::<DevLogin>();
    if dev_login.matches(&email) {
        let session = request.request().session()?;
        return dev_sign_in(&auth, session, &email, &dev_login.slug).await;
    }

    rate_limit::attempt(&format!("magic-link:email:{email}"), Limit::per_minute(3)).await??;
    rate_limit::attempt(&format!("magic-link:ip:{ip}"), Limit::per_minute(10)).await??;

    let now = laravel::now();

    let pending = MagicLinkToken::query()
        .filter(MagicLinkToken::email.eq(&email))
        .filter(MagicLinkToken::used_at.is_null());
    update!(pending { used_at: now.clone() }).await?;

    let token = random(64);
    let token_hash = hash_token(&token);
    let code = generate_code();
    let code_salt = random(16);
    let code_hash = hash_code(&code_salt, &code);

    create!(MagicLinkToken {
        email: &email,
        token_hash: &token_hash,
        code_hash,
        code_salt,
        expires_at: now.plus(15.minutes()),
    })
    .await?;

    let url = format!("{}/auth/magic-link/{token}", laravel::config().app.url);
    mail::to(&email).send(MagicLink { code, url }).await?;

    inertia::flash("sent", true)?;
    inertia::flash("email", &email)?;

    Ok(Redirect::to("/login"))
}

pub async fn verify(auth: Auth<User>, request: ValidRequest<VerifyCode>) -> laravel::Result<Redirect> {
    let email = request.email.clone();
    let code = request.code.clone();

    let pending = MagicLinkToken::query()
        .filter(MagicLinkToken::email.eq(&email))
        .filter(MagicLinkToken::used_at.is_null())
        .filter(MagicLinkToken::expires_at.gt(laravel::now()))
        .order_by(MagicLinkToken::id.desc())
        .first()
        .await?;

    let Some(mut token) = pending else {
        return reject_code(&email).await;
    };

    let matches = token.attempts < CODE_MAX_ATTEMPTS
        && match (token.code_hash.as_deref(), token.code_salt.as_deref()) {
            (Some(hash), Some(salt)) => constant_time_eq(hash, &hash_code(salt, &code)),
            _ => false,
        };

    if !matches {
        if token.code_hash.is_some() && token.attempts < CODE_MAX_ATTEMPTS {
            update!(token { attempts += 1 }).await?;
        }

        return reject_code(&email).await;
    }

    let now = laravel::now();
    update!(token { used_at: now.clone() }).await?;

    complete_sign_in(&auth, request.request().session()?, &email, now).await
}

pub async fn show(Params(token): Params<String>, auth: Auth<User>, session: Session) -> laravel::Result<Redirect> {
    let Some(mut token) = find_valid_token(&token).await? else {
        inertia::flash("error", "This sign-in link is invalid or has expired.")?;

        return Ok(Redirect::to("/login"));
    };

    let now = laravel::now();
    update!(token { used_at: now.clone() }).await?;

    complete_sign_in(&auth, &session, &token.email, now).await
}

async fn complete_sign_in(
    auth: &Auth<User>,
    session: &Session,
    email: &str,
    now: ZonedDateTime,
) -> laravel::Result<Redirect> {
    let user = find_or_create_verified_user(session, email, now).await?;

    auth.login(&user).await?;

    post_sign_in_redirect(&user).await
}

async fn dev_sign_in(
    auth: &Auth<User>,
    session: &Session,
    email: &str,
    configured_slug: &str,
) -> laravel::Result<Redirect> {
    let slug = slug::normalize(configured_slug).unwrap_or_else(|| DEFAULT_DEV_LOGIN_SLUG.to_owned());
    let now = laravel::now();
    let user = find_or_create_verified_user(session, email, now.clone()).await?;

    auth.login(&user).await?;

    match Page::first_where(Page::slug.eq(&slug)).await? {
        Some(page) if page.owner_id == Some(user.id as i64) => Ok(Redirect::to(format!("/{}", page.slug))),
        Some(_) => post_sign_in_redirect(&user).await,
        None => {
            create!(Page {
                slug: &slug,
                content: PageDocument::default(),
                owner_id: Some(user.id as i64),
                onboarded_at: Some(now),
            })
            .await?;

            Ok(Redirect::to(format!("/{slug}")))
        }
    }
}

async fn find_or_create_verified_user(session: &Session, email: &str, now: ZonedDateTime) -> laravel::Result<User> {
    match User::first_where(User::email.eq(email)).await? {
        Some(user) if user.email_verified_at.is_some() => Ok(user),
        Some(mut user) => {
            update!(user {
                email_verified_at: now.clone()
            })
            .await?;

            Ok(user)
        }
        None => {
            let (acquisition_source, acquisition_medium, acquisition_campaign, acquisition_referrer_host) =
                match analytics::session_attribution(session) {
                    Some(visit) => (
                        Some(visit.source),
                        Some(visit.medium),
                        Some(visit.campaign),
                        Some(visit.referrer_host),
                    ),
                    None => (None, None, None, None),
                };

            Ok(create!(User {
                name: "",
                email,
                email_verified_at: now,
                password: random(64),
                acquisition_source,
                acquisition_medium,
                acquisition_campaign,
                acquisition_referrer_host,
            })
            .await?)
        }
    }
}

async fn post_sign_in_redirect(user: &User) -> laravel::Result<Redirect> {
    if let Some(page) = Page::first_where(Page::owner_id.eq(user.id as i64)).await? {
        return Ok(Redirect::to(format!("/{}", page.slug)));
    }

    Ok(Redirect::to("/onboarding/slug"))
}

async fn reject_code(email: &str) -> laravel::Result<Redirect> {
    inertia::flash("sent", true)?;
    inertia::flash("email", email)?;
    inertia::flash("error", CODE_ERROR)?;

    Ok(Redirect::to("/login"))
}

async fn find_valid_token(raw_token: &str) -> laravel::Result<Option<MagicLinkToken>> {
    MagicLinkToken::query()
        .filter(MagicLinkToken::token_hash.eq(hash_token(raw_token)))
        .filter(MagicLinkToken::used_at.is_null())
        .filter(MagicLinkToken::expires_at.gt(laravel::now()))
        .first()
        .await
}

fn generate_code() -> String {
    // `random` draws uniform characters from the OS CSPRNG; keeping only digits is a
    // rejection sample, so every 6-digit string (leading zeros included) is equally likely.
    let mut digits = String::with_capacity(CODE_DIGITS);
    while digits.len() < CODE_DIGITS {
        digits.extend(
            random(64)
                .chars()
                .filter(char::is_ascii_digit)
                .take(CODE_DIGITS - digits.len()),
        );
    }
    digits
}

fn hash_token(raw_token: &str) -> String {
    hex::encode(Sha256::digest(raw_token))
}

fn hash_code(salt: &str, code: &str) -> String {
    hex::encode(Sha256::digest(format!("{salt}:{code}")))
}

fn constant_time_eq(left: &str, right: &str) -> bool {
    let left = left.as_bytes();
    let right = right.as_bytes();
    if left.len() != right.len() {
        return false;
    }

    left.iter().zip(right).fold(0u8, |acc, (a, b)| acc | (a ^ b)) == 0
}
