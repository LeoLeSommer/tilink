use crate::config::services::Admin;
use crate::models::User;

pub fn is_admin(user: &User) -> bool {
    let config = laravel::config();
    let admin = config.section::<Admin>();

    admin.emails.iter().any(|email| {
        let email = email.trim();

        !email.is_empty() && email.eq_ignore_ascii_case(user.email.trim())
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use laravel::model::create;

    fn listed_admins_app() -> laravel::Application {
        crate::testing::configure()
            .with_env("ADMIN_EMAILS", "  Alice@Example.com , bob@example.com  ")
            .create()
    }

    fn empty_admins_app() -> laravel::Application {
        crate::testing::configure().with_env("ADMIN_EMAILS", "").create()
    }

    fn default_admins_app() -> laravel::Application {
        crate::testing::configure().create()
    }

    async fn user_with_email(email: &str) -> laravel::Result<User> {
        create!(User {
            name: "Test",
            email,
            email_verified_at: laravel::now(),
            password: "password",
        })
        .await
    }

    #[laravel::test(app = listed_admins_app)]
    async fn is_admin_matches_case_insensitively_and_trims_whitespace() -> laravel::Result<()> {
        assert!(is_admin(&user_with_email("alice@example.com").await?));
        assert!(is_admin(&user_with_email("  ALICE@EXAMPLE.COM ").await?));
        assert!(is_admin(&user_with_email("Bob@Example.com").await?));
        assert!(!is_admin(&user_with_email("carol@example.com").await?));

        Ok(())
    }

    #[laravel::test(app = empty_admins_app)]
    async fn is_admin_returns_false_for_an_empty_allow_list() -> laravel::Result<()> {
        assert!(!is_admin(&user_with_email("alice@example.com").await?));

        Ok(())
    }

    #[laravel::test(app = default_admins_app)]
    async fn is_admin_returns_false_when_admin_emails_is_unset() -> laravel::Result<()> {
        assert!(!is_admin(&user_with_email("alice@example.com").await?));

        Ok(())
    }
}
