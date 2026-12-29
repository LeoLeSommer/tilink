use laravel::auth::Auth;
use laravel::auth::social::{self, Provider};
use laravel::inertia;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::str::random;

use crate::analytics;
use crate::models::{Page, User};

const GOOGLE_ERROR: &str = "Google sign-in could not be completed. Please try again.";

pub async fn google_redirect() -> laravel::Result<Redirect> {
    social::redirect(Provider::GOOGLE)
}

pub async fn google_callback(auth: Auth<User>, session: Session) -> laravel::Result<Redirect> {
    let profile = match social::user(Provider::GOOGLE).await {
        Ok(profile) => profile,
        Err(_) => return fail_login(),
    };

    let Some(email) = profile.verified_email() else {
        return fail_login();
    };

    let user = find_or_create_user(&session, &profile, email).await?;
    auth.login(&user).await?;

    if let Some(page) = Page::first_where(Page::owner_id.eq(user.id as i64)).await? {
        return Ok(Redirect::to(format!("/{}", page.slug)));
    }

    Ok(Redirect::to("/onboarding/slug"))
}

async fn find_or_create_user(session: &Session, profile: &social::User, email: &str) -> laravel::Result<User> {
    if let Some(user) =
        User::first_where(User::provider.eq(&profile.provider) & User::provider_id.eq(&profile.id)).await?
    {
        return Ok(user);
    }

    if let Some(mut user) = User::first_where(User::email.eq(email)).await? {
        if user.email_verified_at.is_none() {
            update!(user {
                email_verified_at: laravel::now()
            })
            .await?;
        }

        if user.provider.is_none() {
            update!(user {
                provider: &profile.provider,
                provider_id: &profile.id
            })
            .await?;
        }

        return Ok(user);
    }

    let name = profile.name.as_deref().unwrap_or(email);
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

    create!(User {
        name,
        email,
        email_verified_at: laravel::now(),
        password: random(64),
        provider: &profile.provider,
        provider_id: &profile.id,
        acquisition_source,
        acquisition_medium,
        acquisition_campaign,
        acquisition_referrer_host,
    })
    .await
}

fn fail_login() -> laravel::Result<Redirect> {
    inertia::flash("error", GOOGLE_ERROR)?;

    Ok(Redirect::to("/login"))
}
