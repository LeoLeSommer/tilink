use laravel::http::File;
use laravel::prelude::*;

use crate::models::Page;

const STATIC_PATHS: [&str; 7] = [
    "/",
    "/premium",
    "/legal/notice",
    "/legal/terms",
    "/legal/privacy",
    "/faq",
    "/contact",
];

fn app_url() -> String {
    laravel::config().app.url.trim_end_matches('/').to_owned()
}

pub async fn robots() -> Response {
    let body = format!(
        "User-agent: *\n\
         Allow: /\n\
         Disallow: /*/stats\n\
         Disallow: /out/\n\
         Disallow: /onboarding/\n\
         Disallow: /admin/\n\
         \n\
         Sitemap: {}/sitemap.xml\n",
        app_url()
    );

    body.with_header("content-type", "text/plain; charset=utf-8")
}

pub async fn sitemap() -> laravel::Result<Response> {
    let base = app_url();
    let pages = Page::query()
        .filter(Page::edited_at.is_not_null() & Page::suspended_at.is_null())
        .order_by(Page::slug)
        .get()
        .await?;

    let mut xml = String::from(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
         <urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
    );
    for path in STATIC_PATHS {
        xml.push_str(&format!("  <url><loc>{base}{path}</loc></url>\n"));
    }
    for page in pages {
        let Some(edited_at) = page.edited_at else {
            continue;
        };
        xml.push_str(&format!(
            "  <url><loc>{base}/{}</loc><lastmod>{edited_at}</lastmod></url>\n",
            page.slug
        ));
    }
    xml.push_str("</urlset>\n");

    Ok(xml.with_header("content-type", "application/xml; charset=utf-8"))
}

pub async fn favicon_ico() -> File {
    favicon("public/favicon.ico", "image/x-icon")
}

pub async fn favicon_png() -> File {
    favicon("public/favicon.png", "image/png")
}

fn favicon(path: &'static str, content_type: &'static str) -> File {
    File::new(path)
        .content_type(content_type)
        .with_header("cache-control", "public, max-age=604800")
}
