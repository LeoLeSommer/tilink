use app::models::{Page, Subscription, User};
use app::pages::document::PageDocument;
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
use serde_json::json;

fn period_end(offset_seconds: i64) -> Timestamp {
    Timestamp::from_second(laravel::now().timestamp().as_second() + offset_seconds).expect("a valid timestamp")
}

async fn seed_subscription(user: &User, status: &str, end: Option<Timestamp>) -> laravel::Result<Subscription> {
    create!(Subscription {
        user_id: user.id as i64,
        stripe_customer_id: None::<String>,
        stripe_subscription_id: None::<String>,
        status: status,
        interval: "monthly",
        price_id: None::<String>,
        current_period_end: end,
        cancel_at_period_end: false,
    })
    .await
}

#[laravel::test]
async fn the_premium_page_renders_for_guests(app: Application) {
    app.get("/premium")
        .await
        .assert_inertia()
        .component("Premium")
        .equals("locale", "en")
        .equals("premium", json!(false))
        .equals("premiumAccount", json!(null))
        .equals("dashboardHref", json!(null));
}

#[laravel::test]
async fn the_premium_page_titles_the_document(app: Application) {
    app.get("/premium").await.assert_head().title("Premium · Tilink");
}

#[laravel::test]
async fn the_premium_page_localizes_its_title_and_description(app: Application) {
    app.get("/premium")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Premium · Tilink")
        .meta("description", "Une grille personnalisée de widgets.");
}

#[laravel::test]
async fn the_premium_page_links_signed_in_users_to_their_page(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/premium")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Premium")
        .equals("dashboardHref", json!("/onboarding/slug"));

    create!(Page {
        slug: "mine",
        content: PageDocument::default(),
        owner_id: Some(user.id as i64),
    })
    .await?;

    app.get("/premium")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Premium")
        .equals("dashboardHref", json!("/mine"));

    Ok(())
}

#[laravel::test]
async fn the_premium_page_is_public_and_indexable(app: Application) {
    app.get("/premium")
        .await
        .assert_ok()
        .assert_dont_see_html("noindex")
        .assert_see_html("Premium · Tilink");
}

#[laravel::test]
async fn the_premium_page_exposes_the_subscription_to_premium_users(app: Application) -> laravel::Result<()> {
    let premium_user = User::factory().create().await?;
    let end = period_end(86_400);
    create!(Subscription {
        user_id: premium_user.id as i64,
        stripe_customer_id: Some("cus_premium".to_owned()),
        stripe_subscription_id: Some("sub_premium".to_owned()),
        status: "trialing".to_owned(),
        interval: "annual".to_owned(),
        price_id: Some("price_annual_test".to_owned()),
        current_period_end: Some(end),
        cancel_at_period_end: true,
    })
    .await?;

    app.get("/premium")
        .acting_as(&premium_user)
        .await
        .assert_inertia()
        .component("Premium")
        .equals("premium", json!(true))
        .equals(
            "premiumAccount",
            json!({
                "status": "trialing",
                "interval": "annual",
                "currentPeriodEnd": end.to_string(),
                "cancelAtPeriodEnd": true,
            }),
        );

    let free_user = User::factory().create().await?;
    app.get("/premium")
        .acting_as(&free_user)
        .await
        .assert_inertia()
        .component("Premium")
        .equals("premium", json!(false))
        .equals("premiumAccount", json!(null));

    let expired_user = User::factory().create().await?;
    seed_subscription(&expired_user, "active", Some(period_end(-3_600))).await?;
    app.get("/premium")
        .acting_as(&expired_user)
        .await
        .assert_inertia()
        .component("Premium")
        .equals("premium", json!(false))
        .equals("premiumAccount", json!(null));

    Ok(())
}

#[laravel::test]
async fn the_premium_page_takes_precedence_over_a_page_slug(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    create!(Page {
        slug: "premium",
        content: PageDocument::default(),
        owner_id: Some(owner.id as i64),
    })
    .await?;
    create!(Page {
        slug: "hello",
        content: PageDocument::default(),
        owner_id: None::<i64>,
    })
    .await?;

    app.get("/premium").await.assert_inertia().component("Premium");

    app.get("/hello")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("slug", "hello");

    Ok(())
}
