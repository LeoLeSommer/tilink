use app::models::{Page, SiteVisitDay, Subscription, User};
use app::pages::document::PageDocument;
use laravel::db::{self, col, values};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::{Dates, Timestamp, ToSpan, civil::Date};
use serde_json::json;

fn app_with_admins() -> Application {
    app::testing::configure()
        .with_env("ADMIN_EMAILS", " admin@example.com , second@example.com ")
        .create()
}

fn freeze_clock(app: &Application) {
    let at: Timestamp = "2026-12-15T12:00:00Z".parse().expect("valid timestamp");
    app.travel_to(at);
}

fn today_minus(days: i64) -> Date {
    laravel::time::today().minus(days.days())
}

fn at_minus(days: i64) -> Timestamp {
    laravel::now().minus(days.days()).timestamp()
}

async fn seed_user(email: &str, source: Option<&str>, created_at: Timestamp) -> laravel::Result<User> {
    let user = create!(User {
        name: "Test",
        email,
        email_verified_at: laravel::now(),
        password: "password",
        acquisition_source: source.map(str::to_owned),
    })
    .await?;

    db::table("users")
        .filter(col("id").eq(user.id as i64))
        .update(values! { created_at: created_at })
        .await?;

    Ok(user)
}

async fn seed_admin_user() -> laravel::Result<User> {
    seed_user("admin@example.com", None, at_minus(120)).await
}

async fn seed_visit(day: Date, source: &str, medium: &str, count: i32) -> laravel::Result<()> {
    create!(SiteVisitDay {
        day,
        source,
        medium,
        campaign: "",
        referrer_host: "",
        count,
    })
    .await?;

    Ok(())
}

async fn seed_page(
    slug: &str,
    owner_id: Option<i64>,
    created_at: Timestamp,
    edited_at: Option<Timestamp>,
) -> laravel::Result<()> {
    let page = create!(Page {
        slug,
        content: PageDocument::default(),
        owner_id,
    })
    .await?;

    db::table("pages")
        .filter(col("id").eq(page.id))
        .update(values! { created_at: created_at, edited_at: edited_at })
        .await?;

    Ok(())
}

async fn seed_subscription(
    user_id: i64,
    created_at: Timestamp,
    activated_at: Option<Timestamp>,
) -> laravel::Result<()> {
    let subscription = create!(Subscription {
        user_id,
        stripe_customer_id: None::<String>,
        stripe_subscription_id: None::<String>,
        status: "trialing",
        interval: "monthly",
        price_id: None::<String>,
        current_period_end: None,
        cancel_at_period_end: false,
    })
    .await?;

    db::table("subscriptions")
        .filter(col("id").eq(subscription.id))
        .update(values! { created_at: created_at, activated_at: activated_at })
        .await?;

    Ok(())
}

#[laravel::test]
async fn anonymous_visitors_get_an_opaque_404(app: Application) -> laravel::Result<()> {
    app.get("/admin/funnel").await.assert_not_found();
    app.get("/admin/funnel?days=7").await.assert_status(404);

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn signed_in_non_admins_get_the_same_404(app: Application) -> laravel::Result<()> {
    let user = seed_user("member@example.com", None, laravel::now().timestamp()).await?;

    app.get("/admin/funnel").acting_as(&user).await.assert_not_found();

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn admin_gets_the_funnel_component_and_defaults_to_30_days(app: Application) -> laravel::Result<()> {
    let admin = seed_admin_user().await?;

    app.get("/admin/funnel")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Funnel")
        .equals("rangeDays", 30)
        .equals(
            "steps",
            json!([
                { "key": "visit", "count": 0 },
                { "key": "login", "count": 0 },
                { "key": "slug", "count": 0 },
                { "key": "edited", "count": 0 },
                { "key": "trial", "count": 0 },
                { "key": "premium", "count": 0 },
            ]),
        )
        .equals("sources", json!([]));

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn range_days_accepts_only_7_30_90_and_falls_back_to_30(app: Application) -> laravel::Result<()> {
    let admin = seed_admin_user().await?;

    for (query, expected) in [
        ("", 30),
        ("?days=7", 7),
        ("?days=30", 30),
        ("?days=90", 90),
        ("?days=14", 30),
        ("?days=abc", 30),
        ("?days=", 30),
        ("?days=0", 30),
        ("?days=-7", 30),
        ("?days=91", 30),
    ] {
        let url = format!("/admin/funnel{query}");
        app.get(&url)
            .acting_as(&admin)
            .await
            .assert_ok()
            .assert_inertia()
            .equals("rangeDays", expected);
    }

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn funnel_steps_and_sources_aggregate_by_range_and_source(app: Application) -> laravel::Result<()> {
    freeze_clock(&app);
    let admin = seed_admin_user().await?;

    let u1 = seed_user("u1@example.com", Some("instagram"), at_minus(0)).await?;
    let u2 = seed_user("u2@example.com", None, at_minus(2)).await?;
    let u3 = seed_user("u3@example.com", Some(""), at_minus(3)).await?;
    let u4 = seed_user("u4@example.com", Some("newsletter"), at_minus(10)).await?;
    let u5 = seed_user("u5@example.com", Some("instagram"), at_minus(40)).await?;

    seed_visit(today_minus(0), "instagram", "social", 100).await?;
    seed_visit(today_minus(1), "instagram", "bio", 30).await?;
    seed_visit(today_minus(2), "", "", 40).await?;
    seed_visit(today_minus(6), "newsletter", "email", 20).await?;
    seed_visit(today_minus(7), "instagram", "social", 500).await?;
    seed_visit(today_minus(45), "oldsource", "referral", 1000).await?;

    seed_page("p-one", Some(u1.id as i64), at_minus(1), Some(at_minus(1))).await?;
    seed_page("p-two", Some(u2.id as i64), at_minus(5), Some(at_minus(10))).await?;
    seed_page("p-three", Some(u4.id as i64), at_minus(12), Some(at_minus(2))).await?;
    seed_page("p-unowned", None, at_minus(0), None).await?;
    seed_page("p-old", Some(u5.id as i64), at_minus(40), Some(at_minus(40))).await?;

    seed_subscription(u1.id as i64, at_minus(1), Some(at_minus(2))).await?;
    seed_subscription(u2.id as i64, at_minus(3), None).await?;
    seed_subscription(u4.id as i64, at_minus(12), Some(at_minus(8))).await?;
    seed_subscription(u3.id as i64, at_minus(20), Some(at_minus(3))).await?;
    seed_subscription(u5.id as i64, at_minus(50), Some(at_minus(40))).await?;

    app.get("/admin/funnel?days=7")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Funnel")
        .equals("rangeDays", 7)
        .equals(
            "steps",
            json!([
                { "key": "visit", "count": 190 },
                { "key": "login", "count": 3 },
                { "key": "slug", "count": 2 },
                { "key": "edited", "count": 2 },
                { "key": "trial", "count": 2 },
                { "key": "premium", "count": 2 },
            ]),
        )
        .equals(
            "sources",
            json!([
                { "source": "instagram", "visits": 130, "signups": 1, "trials": 1, "premiums": 1 },
                { "source": "", "visits": 40, "signups": 2, "trials": 1, "premiums": 1 },
                { "source": "newsletter", "visits": 20, "signups": 0, "trials": 0, "premiums": 0 },
            ]),
        );

    app.get("/admin/funnel?days=30")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("rangeDays", 30)
        .equals(
            "steps",
            json!([
                { "key": "visit", "count": 690 },
                { "key": "login", "count": 4 },
                { "key": "slug", "count": 3 },
                { "key": "edited", "count": 3 },
                { "key": "trial", "count": 4 },
                { "key": "premium", "count": 3 },
            ]),
        )
        .equals(
            "sources",
            json!([
                { "source": "instagram", "visits": 630, "signups": 1, "trials": 1, "premiums": 1 },
                { "source": "", "visits": 40, "signups": 2, "trials": 2, "premiums": 1 },
                { "source": "newsletter", "visits": 20, "signups": 1, "trials": 1, "premiums": 1 },
            ]),
        );

    app.get("/admin/funnel?days=99")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("rangeDays", 30)
        .equals("steps.0.count", 690);

    app.get("/admin/funnel?days=90")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("rangeDays", 90)
        .equals(
            "steps",
            json!([
                { "key": "visit", "count": 1690 },
                { "key": "login", "count": 5 },
                { "key": "slug", "count": 4 },
                { "key": "edited", "count": 4 },
                { "key": "trial", "count": 5 },
                { "key": "premium", "count": 4 },
            ]),
        );

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn non_admin_email_matching_is_case_insensitive_via_allow_list(app: Application) -> laravel::Result<()> {
    let admin = seed_admin_user().await?;
    db::table("users")
        .filter(col("id").eq(admin.id as i64))
        .update(values! { email: "ADMIN@Example.COM" })
        .await?;
    let refreshed = User::find(admin.id).await?.expect("admin exists");

    app.get("/admin/funnel").acting_as(&refreshed).await.assert_ok();

    Ok(())
}
