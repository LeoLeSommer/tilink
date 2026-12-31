use app::models::Page;
use app::pages::document::PageDocument;
use app::pages::slug;
use laravel::db::{self, col, values};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;

const APP_URL: &str = "https://tilink.example";

fn app_with_url() -> Application {
    app::testing::configure()
        .with_env("APP_URL", format!("{APP_URL}/"))
        .create()
}

async fn seed_page(
    page_slug: &str,
    edited_at: Option<Timestamp>,
    suspended_at: Option<Timestamp>,
) -> laravel::Result<()> {
    let page = create!(Page {
        slug: page_slug,
        content: PageDocument::default(),
        owner_id: None::<i64>,
    })
    .await?;

    db::table("pages")
        .filter(col("id").eq(page.id))
        .update(values! { edited_at: edited_at, suspended_at: suspended_at })
        .await?;

    Ok(())
}

#[laravel::test(app = app_with_url)]
async fn robots_txt_serves_the_crawl_rules_and_the_sitemap_url(app: Application) {
    let response = app.get("/robots.txt").await;

    response
        .assert_ok()
        .assert_header("content-type", "text/plain; charset=utf-8");

    assert_eq!(
        response.text(),
        "User-agent: *\n\
         Allow: /\n\
         Disallow: /*/stats\n\
         Disallow: /out/\n\
         Disallow: /onboarding/\n\
         Disallow: /admin/\n\
         \n\
         Sitemap: https://tilink.example/sitemap.xml\n"
    );
}

#[laravel::test(app = app_with_url)]
async fn sitemap_xml_lists_static_pages_then_edited_unsuspended_pages_by_slug(app: Application) -> laravel::Result<()> {
    let zoe_at: Timestamp = "2026-12-30T10:00:00Z".parse().expect("valid timestamp");
    let alice_at: Timestamp = "2026-12-31T00:54:06Z".parse().expect("valid timestamp");
    let suspended_at: Timestamp = "2026-12-31T01:00:00Z".parse().expect("valid timestamp");

    seed_page("zoe", Some(zoe_at), None).await?;
    seed_page("alice", Some(alice_at), None).await?;
    seed_page("draft", None, None).await?;
    seed_page("gone", Some(alice_at), Some(suspended_at)).await?;

    let response = app.get("/sitemap.xml").await;
    let body = response.text();

    response
        .assert_ok()
        .assert_header("content-type", "application/xml; charset=utf-8")
        .assert_see_html("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">")
        .assert_see_in_order(&[
            "<loc>https://tilink.example/</loc>",
            "<loc>https://tilink.example/premium</loc>",
            "<loc>https://tilink.example/legal/notice</loc>",
            "<loc>https://tilink.example/legal/terms</loc>",
            "<loc>https://tilink.example/legal/privacy</loc>",
            "<loc>https://tilink.example/faq</loc>",
            "<loc>https://tilink.example/contact</loc>",
            "<loc>https://tilink.example/alice</loc><lastmod>2026-12-31T00:54:06Z</lastmod>",
            "<loc>https://tilink.example/zoe</loc><lastmod>2026-12-30T10:00:00Z</lastmod>",
        ])
        .assert_dont_see("https://tilink.example/draft")
        .assert_dont_see("https://tilink.example/gone");

    assert_eq!(body.matches("<lastmod>").count(), 2);

    Ok(())
}

#[laravel::test]
async fn favicons_are_served_with_their_content_type_and_cache_control(app: Application) {
    app.get("/favicon.ico")
        .await
        .assert_ok()
        .assert_header("content-type", "image/x-icon")
        .assert_header("cache-control", "public, max-age=604800")
        .assert_header_present("content-length");

    app.get("/favicon.png")
        .await
        .assert_ok()
        .assert_header("content-type", "image/png")
        .assert_header("cache-control", "public, max-age=604800")
        .assert_header_present("content-length");
}

#[laravel::test]
async fn slugified_seo_paths_are_reserved_and_do_not_become_pages(app: Application) {
    for reserved in ["robotstxt", "sitemapxml", "faviconico", "faviconpng"] {
        assert_eq!(slug::normalize(reserved), None);
        app.get(format!("/{reserved}")).await.assert_not_found();
    }
}
