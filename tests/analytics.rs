use app::analytics;
use app::models::{LinkClickDay, Page, PageViewDay, SiteVisitDay, User};
use app::pages::document::{GridCard, PageDocument, Widget};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::{Dates, ToSpan};

fn no_geoip_app() -> Application {
    app::testing::configure().with_env("GEOIP_DB_PATH", "").create()
}

fn missing_geoip_app() -> Application {
    app::testing::configure()
        .with_env("GEOIP_DB_PATH", "/nonexistent/GeoLite2-Country.mmdb")
        .create()
}

async fn seed_page(slug: &str, owner_id: Option<i64>, content: PageDocument) -> laravel::Result<Page> {
    create!(Page {
        slug,
        content,
        owner_id,
    })
    .await
}

fn link_document(card_id: &str, url: &str) -> PageDocument {
    let mut document = PageDocument::default();
    let card = GridCard {
        id: card_id.to_owned(),
        size: "2x2".to_owned(),
        x: 0,
        y: 0,
    };

    document.widgets.insert(
        card_id.to_owned(),
        Widget::Link {
            url: url.to_owned(),
            label: "Docs".to_owned(),
            image: None,
        },
    );
    document.layouts.mobile = Some(vec![card.clone()]);
    document.layouts.desktop = Some(vec![card]);

    document
}

#[laravel::test(app = no_geoip_app)]
async fn guest_page_views_increment_the_daily_count(app: Application) -> laravel::Result<()> {
    let page = seed_page("hello", None, PageDocument::default()).await?;

    app.get("/hello").await.assert_ok();
    app.get("/hello").await.assert_ok();

    let rows = PageViewDay::query().get().await?;

    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].page_id, page.id);
    assert_eq!(rows[0].day, laravel::time::today());
    assert_eq!(rows[0].count, 2);
    assert_eq!(rows[0].referrer_host, "");
    assert_eq!(rows[0].country, "");

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn owner_page_visits_are_not_counted(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let visitor = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64), PageDocument::default()).await?;

    app.get("/hello").acting_as(&owner).await.assert_ok();
    app.assert_database_empty("page_view_days").await;

    app.get("/hello").acting_as(&visitor).await.assert_ok();
    app.assert_database_count("page_view_days", 1).await;

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn referrer_hosts_are_normalized(app: Application) -> laravel::Result<()> {
    seed_page("hello", None, PageDocument::default()).await?;

    app.get("/hello")
        .header("referer", "http://localhost:8000/other")
        .await
        .assert_ok();
    app.get("/hello")
        .header("referer", "https://www.Example.COM:8443/posts?x=1")
        .await
        .assert_ok();
    app.get("/hello").await.assert_ok();

    let rows = PageViewDay::query().get().await?;
    assert_eq!(rows.len(), 2);

    let direct = rows
        .iter()
        .find(|row| row.referrer_host.is_empty())
        .expect("a direct row");
    assert_eq!(direct.count, 2);

    let external = rows
        .iter()
        .find(|row| row.referrer_host == "example.com")
        .expect("an external row");
    assert_eq!(external.count, 1);

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn link_clicks_redirect_and_are_counted(app: Application) -> laravel::Result<()> {
    let page = seed_page("hello", None, link_document("card-1", "https://example.com/docs")).await?;

    app.get("/out/hello/card-1")
        .await
        .assert_status(302)
        .assert_redirect_to("https://example.com/docs")
        .assert_header("cache-control", "no-store");

    let rows = LinkClickDay::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].page_id, page.id);
    assert_eq!(rows[0].card_id, "card-1");
    assert_eq!(rows[0].day, laravel::time::today());
    assert_eq!(rows[0].count, 1);

    app.get("/out/hello/card-1").await.assert_status(302);

    let rows = LinkClickDay::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].count, 2);

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn outbound_redirects_reject_unknown_and_invalid_links(app: Application) -> laravel::Result<()> {
    let mut document = link_document("card-1", "https://example.com/docs");
    document.widgets.insert(
        "card-2".to_owned(),
        Widget::Link {
            url: "mailto:hello@example.com".to_owned(),
            label: "Mail".to_owned(),
            image: None,
        },
    );
    document.widgets.insert(
        "card-3".to_owned(),
        Widget::Text {
            text: "Hello".to_owned(),
        },
    );
    seed_page("hello", None, document).await?;

    app.get("/out/hello/card-9").await.assert_not_found();
    app.get("/out/missing/card-1").await.assert_not_found();
    app.get("/out/hello/card-2").await.assert_not_found();
    app.get("/out/hello/card-3").await.assert_not_found();
    app.assert_database_empty("link_click_days").await;

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn guest_landing_visits_are_aggregated_by_campaign_and_referrer(app: Application) -> laravel::Result<()> {
    app.get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .header("referer", "https://www.instagram.com/posts/1")
        .await
        .assert_ok();
    app.get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .header("referer", "https://www.instagram.com/posts/2")
        .await
        .assert_ok();

    let rows = SiteVisitDay::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].day, laravel::time::today());
    assert_eq!(rows[0].source, "instagram");
    assert_eq!(rows[0].medium, "social");
    assert_eq!(rows[0].campaign, "launch");
    assert_eq!(rows[0].referrer_host, "instagram.com");
    assert_eq!(rows[0].count, 2);

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn signed_in_landing_visits_are_not_counted(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;

    app.get("/?utm_source=instagram&utm_medium=social&utm_campaign=launch")
        .acting_as(&user)
        .await
        .assert_ok();
    app.get("/").acting_as(&user).await.assert_ok();

    app.assert_database_empty("site_visit_days").await;

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn plain_landing_visits_record_empty_campaign_fields(app: Application) -> laravel::Result<()> {
    app.get("/").await.assert_ok();
    app.get("/").await.assert_ok();

    let rows = SiteVisitDay::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].day, laravel::time::today());
    assert_eq!(rows[0].source, "");
    assert_eq!(rows[0].medium, "");
    assert_eq!(rows[0].campaign, "");
    assert_eq!(rows[0].referrer_host, "");
    assert_eq!(rows[0].count, 2);

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn landing_visit_campaign_values_are_trimmed_and_truncated(app: Application) -> laravel::Result<()> {
    let long_campaign = "c".repeat(120);
    app.get(format!(
        "/?utm_source=%20instagram%20&utm_medium=%20social%20&utm_campaign=%20{long_campaign}%20"
    ))
    .await
    .assert_ok();

    let rows = SiteVisitDay::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].source, "instagram");
    assert_eq!(rows[0].medium, "social");
    assert_eq!(rows[0].campaign, "c".repeat(96));
    assert_eq!(rows[0].count, 1);

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn analytics_prune_deletes_rows_older_than_365_days(app: Application) -> laravel::Result<()> {
    let page = seed_page("hello", None, PageDocument::default()).await?;
    let today = laravel::time::today();
    let cutoff = today.minus(365.days());
    let old = today.minus(366.days());

    create!(PageViewDay {
        page_id: page.id,
        day: old,
        referrer_host: "old.example",
        country: "FR",
        count: 7,
    })
    .await?;
    create!(PageViewDay {
        page_id: page.id,
        day: cutoff,
        referrer_host: "",
        country: "",
        count: 3,
    })
    .await?;
    create!(LinkClickDay {
        page_id: page.id,
        card_id: "card-1",
        day: old,
        count: 5,
    })
    .await?;
    create!(LinkClickDay {
        page_id: page.id,
        card_id: "card-2",
        day: cutoff,
        count: 1,
    })
    .await?;
    create!(SiteVisitDay {
        day: old,
        source: "old".to_owned(),
        medium: "".to_owned(),
        campaign: "".to_owned(),
        referrer_host: "".to_owned(),
        count: 4,
    })
    .await?;
    create!(SiteVisitDay {
        day: cutoff,
        source: "recent".to_owned(),
        medium: "".to_owned(),
        campaign: "".to_owned(),
        referrer_host: "".to_owned(),
        count: 2,
    })
    .await?;

    app.command("analytics:prune").await.assert_successful();

    let views = PageViewDay::query().get().await?;
    assert_eq!(views.len(), 1);
    assert_eq!(views[0].day, cutoff);
    assert_eq!(views[0].count, 3);

    let clicks = LinkClickDay::query().get().await?;
    assert_eq!(clicks.len(), 1);
    assert_eq!(clicks[0].card_id, "card-2");
    assert_eq!(clicks[0].day, cutoff);

    let visits = SiteVisitDay::query().get().await?;
    assert_eq!(visits.len(), 1);
    assert_eq!(visits[0].source, "recent");
    assert_eq!(visits[0].day, cutoff);

    Ok(())
}

#[laravel::test(app = no_geoip_app)]
async fn recording_a_view_for_a_missing_page_fails(_app: Application) {
    let result = analytics::record_page_view(laravel::str::uuid(), laravel::time::today(), "", "").await;

    assert!(result.is_err());
}

#[laravel::test(app = missing_geoip_app)]
async fn missing_geoip_database_leaves_the_country_empty(app: Application) -> laravel::Result<()> {
    seed_page("hello", None, PageDocument::default()).await?;

    app.get("/hello").with_ip([89, 160, 20, 128]).await.assert_ok();

    let rows = PageViewDay::query().get().await?;
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0].country, "");

    Ok(())
}
