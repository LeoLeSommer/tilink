use app::models::{AbuseReport, Page, User};
use app::pages::document::{PageDocument, Widget};
use laravel::db::{self, col, values};
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::str::Uuid;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;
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

async fn seed_user(email: &str) -> laravel::Result<User> {
    create!(User {
        name: "Test",
        email,
        email_verified_at: laravel::now(),
        password: "password",
    })
    .await
}

async fn seed_admin_user() -> laravel::Result<User> {
    seed_user("admin@example.com").await
}

async fn seed_page(slug: &str, owner_id: Option<i64>, name: &str) -> laravel::Result<Page> {
    let mut content = PageDocument::default();
    content.profile.name = name.to_owned();

    create!(Page {
        slug,
        content,
        owner_id,
    })
    .await
}

async fn seed_link_page(slug: &str, owner_id: Option<i64>) -> laravel::Result<Page> {
    let mut content = PageDocument::default();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Link {
            url: "https://example.com/docs".to_owned(),
            label: "Docs".to_owned(),
            image: None,
        },
    );

    create!(Page {
        slug,
        content,
        owner_id,
    })
    .await
}

async fn seed_report(
    page_id: Uuid,
    reason: &str,
    details: &str,
    reporter_email: Option<&str>,
    status: Option<&str>,
) -> laravel::Result<AbuseReport> {
    create!(AbuseReport {
        page_id,
        reason,
        details,
        reporter_email: reporter_email.map(str::to_owned),
        status: status.unwrap_or("open"),
    })
    .await
}

async fn suspend_page(page_id: Uuid, at: Timestamp) -> laravel::Result<()> {
    db::table("pages")
        .filter(col("id").eq(page_id))
        .update(values! { suspended_at: at })
        .await?;

    Ok(())
}

#[laravel::test]
async fn the_report_page_rejects_unknown_and_suspended_slugs(app: Application) -> laravel::Result<()> {
    app.get("/report/unknown").await.assert_not_found();

    let page = seed_page("hello", None, "Taylor").await?;
    suspend_page(page.id, laravel::now().timestamp()).await?;

    app.get("/report/hello").await.assert_not_found();
    app.post("/report/hello")
        .form([("reason", "spam"), ("details", "This page is spam content")])
        .await
        .assert_not_found();

    app.assert_database_count("abuse_reports", 0).await;

    Ok(())
}

#[laravel::test]
async fn the_report_page_renders_props_and_localizes_its_head(app: Application) -> laravel::Result<()> {
    seed_page("hello", None, " Taylor ").await?;
    seed_page("unnamed", None, "").await?;

    app.get("/report/hello")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Report")
        .equals("locale", "en")
        .equals("slug", "hello")
        .equals("pageName", json!("Taylor"))
        .equals("sent", json!(false));

    app.get("/report/hello?sent=1")
        .await
        .assert_inertia()
        .component("Report")
        .equals("sent", json!(true));

    app.get("/report/unnamed")
        .await
        .assert_inertia()
        .component("Report")
        .equals("pageName", json!(null));

    app.get("/report/hello")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Report")
        .equals("locale", "fr");

    app.get("/report/hello")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Signaler une page · Tilink");

    app.get("/report/hello")
        .header("accept-language", "en-US,en;q=0.9")
        .await
        .assert_head()
        .title("Report a page · Tilink");

    Ok(())
}

#[laravel::test]
async fn valid_reports_are_stored_trimmed_and_redirect_to_the_confirmation(app: Application) -> laravel::Result<()> {
    let page = seed_page("hello", None, "Taylor").await?;

    app.post("/report/hello")
        .form([("reason", "spam"), ("details", "   This page is spam content   ")])
        .await
        .assert_redirect_to("/report/hello?sent=1");

    app.post("/report/hello")
        .form([
            ("reason", "harassment"),
            ("details", "  Sending threats in messages  "),
            ("reporter_email", "  Reporter@Example.com  "),
        ])
        .await
        .assert_redirect_to("/report/hello?sent=1");

    let rows = AbuseReport::query().order_by(AbuseReport::id.asc()).get().await?;
    assert_eq!(rows.len(), 2);

    assert_eq!(rows[0].page_id, page.id);
    assert_eq!(rows[0].reason, "spam");
    assert_eq!(rows[0].details, "This page is spam content");
    assert_eq!(rows[0].reporter_email, None);
    assert_eq!(rows[0].status, "open");
    assert_eq!(rows[0].handled_at, None);

    assert_eq!(rows[1].reason, "harassment");
    assert_eq!(rows[1].details, "Sending threats in messages");
    assert_eq!(rows[1].reporter_email.as_deref(), Some("Reporter@Example.com"));
    assert_eq!(rows[1].status, "open");

    Ok(())
}

#[laravel::test]
async fn invalid_reports_return_422_and_create_nothing(app: Application) -> laravel::Result<()> {
    seed_page("hello", None, "Taylor").await?;
    let too_long_details = "a".repeat(2001);
    let too_long_email = format!("{}@example.com", "a".repeat(250));

    let cases = [
        json!({ "reason": "nope", "details": "This page is spam content" }),
        json!({ "reason": "", "details": "This page is spam content" }),
        json!({ "reason": "spam", "details": "   short   " }),
        json!({ "reason": "spam", "details": too_long_details }),
        json!({ "reason": "spam" }),
        json!({ "reason": "spam", "details": "This page is spam content", "reporter_email": "not-an-email" }),
        json!({ "reason": "spam", "details": "This page is spam content", "reporter_email": too_long_email }),
    ];

    for case in cases {
        app.post("/report/hello").json(case).await.assert_unprocessable();
    }

    app.assert_database_count("abuse_reports", 0).await;

    Ok(())
}

#[laravel::test]
async fn report_submissions_are_throttled_to_ten_per_minute(app: Application) -> laravel::Result<()> {
    seed_page("hello", None, "Taylor").await?;

    for _ in 0..10 {
        app.post("/report/hello")
            .form([("reason", "spam"), ("details", "This page is spam content")])
            .await
            .assert_redirect_to("/report/hello?sent=1");
    }

    app.post("/report/hello")
        .form([("reason", "spam"), ("details", "This page is spam content")])
        .await
        .assert_status(429);

    app.assert_database_count("abuse_reports", 10).await;

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn the_admin_queue_is_hidden_from_anonymous_and_non_admins(app: Application) -> laravel::Result<()> {
    let page = seed_page("hello", None, "Taylor").await?;
    let report = seed_report(page.id, "spam", "This page is spam content", None, None).await?;
    let member = seed_user("member@example.com").await?;

    app.get("/admin/reports").await.assert_not_found();
    app.get("/admin/reports").acting_as(&member).await.assert_not_found();
    app.post(format!("/admin/reports/{}/suspend", report.id))
        .await
        .assert_not_found();
    app.post(format!("/admin/reports/{}/suspend", report.id))
        .acting_as(&member)
        .await
        .assert_not_found();
    app.post(format!("/admin/reports/{}/dismiss", report.id))
        .await
        .assert_not_found();
    app.post(format!("/admin/reports/{}/dismiss", report.id))
        .acting_as(&member)
        .await
        .assert_not_found();

    let unchanged = AbuseReport::find_or_fail(report.id).await?;
    assert_eq!(unchanged.status, "open");
    let unchanged_page = Page::find_or_fail(page.id).await?;
    assert!(unchanged_page.suspended_at.is_none());

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn admins_list_only_open_reports_newest_first(app: Application) -> laravel::Result<()> {
    freeze_clock(&app);
    let admin = seed_admin_user().await?;
    let page = seed_page("hello", None, "Taylor").await?;
    let other = seed_page("other", None, "Other").await?;
    suspend_page(other.id, laravel::now().timestamp()).await?;

    let first = seed_report(page.id, "spam", "First report details", None, None).await?;
    let second = seed_report(
        other.id,
        "impersonation",
        "Second report details",
        Some("reporter@example.com"),
        None,
    )
    .await?;
    let third = seed_report(page.id, "harassment", "Third report details", None, None).await?;
    seed_report(page.id, "other", "Dismissed report details", None, Some("dismissed")).await?;

    app.get("/admin/reports")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Admin/Reports")
        .equals("locale", "en")
        .equals(
            "reports",
            json!([
                {
                    "id": third.id,
                    "pageSlug": "hello",
                    "pageSuspended": false,
                    "reason": "harassment",
                    "details": "Third report details",
                    "reporterEmail": null,
                    "createdAt": "2026-12-15T12:00:00Z"
                },
                {
                    "id": second.id,
                    "pageSlug": "other",
                    "pageSuspended": true,
                    "reason": "impersonation",
                    "details": "Second report details",
                    "reporterEmail": "reporter@example.com",
                    "createdAt": "2026-12-15T12:00:00Z"
                },
                {
                    "id": first.id,
                    "pageSlug": "hello",
                    "pageSuspended": false,
                    "reason": "spam",
                    "details": "First report details",
                    "reporterEmail": null,
                    "createdAt": "2026-12-15T12:00:00Z"
                }
            ]),
        );

    app.get("/admin/reports")
        .acting_as(&admin)
        .header("accept-language", "fr")
        .await
        .assert_head()
        .title("Signalements · Tilink");

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn suspending_a_report_suspends_the_page_and_closes_open_siblings(app: Application) -> laravel::Result<()> {
    freeze_clock(&app);
    let admin = seed_admin_user().await?;
    let page = seed_page("hello", None, "Taylor").await?;
    let first = seed_report(page.id, "spam", "First report details", None, None).await?;
    let sibling = seed_report(page.id, "harassment", "Sibling report details", None, None).await?;
    let dismissed = seed_report(page.id, "other", "Dismissed report details", None, Some("dismissed")).await?;
    let suspended_at = laravel::now().timestamp();

    app.post(format!("/admin/reports/{}/suspend", first.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/reports");

    let page = Page::find_or_fail(page.id).await?;
    assert_eq!(page.suspended_at, Some(suspended_at));

    let first = AbuseReport::find_or_fail(first.id).await?;
    assert_eq!(first.status, "actioned");
    assert_eq!(first.handled_at, Some(suspended_at));

    let sibling = AbuseReport::find_or_fail(sibling.id).await?;
    assert_eq!(sibling.status, "actioned");
    assert_eq!(sibling.handled_at, Some(suspended_at));

    let dismissed = AbuseReport::find_or_fail(dismissed.id).await?;
    assert_eq!(dismissed.status, "dismissed");

    let later: Timestamp = "2026-12-15T13:00:00Z".parse().expect("valid timestamp");
    app.travel_to(later);
    let newer = seed_report(page.id, "spam", "Newer report details", None, None).await?;

    app.post(format!("/admin/reports/{}/suspend", newer.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/reports");

    let page = Page::find_or_fail(page.id).await?;
    assert_eq!(page.suspended_at, Some(suspended_at));
    let newer = AbuseReport::find_or_fail(newer.id).await?;
    assert_eq!(newer.status, "actioned");
    assert_eq!(newer.handled_at, Some(later));

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn dismissing_a_report_closes_only_that_report(app: Application) -> laravel::Result<()> {
    freeze_clock(&app);
    let admin = seed_admin_user().await?;
    let page = seed_page("hello", None, "Taylor").await?;
    let report = seed_report(page.id, "spam", "This page is spam content", None, None).await?;
    let handled_at = laravel::now().timestamp();

    app.post(format!("/admin/reports/{}/dismiss", report.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/reports");

    let report = AbuseReport::find_or_fail(report.id).await?;
    assert_eq!(report.status, "dismissed");
    assert_eq!(report.handled_at, Some(handled_at));

    let page = Page::find_or_fail(page.id).await?;
    assert!(page.suspended_at.is_none());

    Ok(())
}

#[laravel::test(app = app_with_admins)]
async fn unknown_report_ids_are_not_found(app: Application) -> laravel::Result<()> {
    let admin = seed_admin_user().await?;

    for action in ["suspend", "dismiss"] {
        app.post(format!("/admin/reports/999999/{action}"))
            .acting_as(&admin)
            .await
            .assert_not_found();
    }

    Ok(())
}

#[laravel::test]
async fn suspended_pages_answer_451_everywhere_without_recording_views_or_clicks(
    app: Application,
) -> laravel::Result<()> {
    let owner = seed_user("owner@example.com").await?;
    let page = seed_link_page("hello", Some(owner.id as i64)).await?;
    let at: Timestamp = "2026-12-15T12:00:00Z".parse().expect("valid timestamp");
    suspend_page(page.id, at).await?;

    app.get("/hello").await.assert_status(451);
    app.get("/hello").acting_as(&owner).await.assert_status(451);
    app.assert_database_empty("page_view_days").await;

    app.get("/out/hello/card-1").await.assert_status(451);
    app.assert_database_empty("link_click_days").await;

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": page.content.clone() }))
        .await
        .assert_status(451)
        .assert_json(json!({ "error": "suspended" }));
    app.patch("/hello")
        .json(json!({ "revision": page.revision, "content": page.content.clone() }))
        .await
        .assert_status(451)
        .assert_json(json!({ "error": "suspended" }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.revision, page.revision);

    app.post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await
        .assert_status(451)
        .assert_json(json!({ "error": "suspended" }));

    Ok(())
}
