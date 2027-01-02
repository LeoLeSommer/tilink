use app::models::{Page, Subscription, User};
use app::pages::document::{GridCard, PageDocument, PlaylistTrack, Widget};
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::Timestamp;

async fn grant_premium(user: &User) -> laravel::Result<()> {
    let end = Timestamp::from_second(laravel::now().timestamp().as_second() + 86_400).expect("a valid timestamp");

    create!(Subscription {
        user_id: user.id as i64,
        stripe_customer_id: None::<String>,
        stripe_subscription_id: None::<String>,
        status: "active",
        interval: "monthly",
        price_id: None::<String>,
        current_period_end: Some(end),
        cancel_at_period_end: false,
    })
    .await?;

    Ok(())
}

async fn seed_page(slug: &str, owner_id: Option<i64>) -> laravel::Result<Page> {
    create!(Page {
        slug,
        content: PageDocument::default(),
        owner_id,
    })
    .await
}

#[laravel::test]
async fn the_home_page_renders_the_landing_page(app: Application) {
    app.get("/")
        .await
        .assert_inertia()
        .component("Landing")
        .equals("locale", "en")
        .equals("auth.user", json!(null))
        .equals("dashboardHref", json!(null))
        .equals("hasPage", json!(false))
        .equals("showcase", json!([]))
        .equals("baseUrl", laravel::config().app.url.clone());

    app.assert_database_count("pages", 0).await;
}

#[laravel::test]
async fn the_home_page_uses_the_english_landing_title_and_description(app: Application) {
    app.get("/")
        .await
        .assert_head()
        .title("Tilink — Everything in one link.")
        .meta(
            "description",
            "Your profile, links, images, music. A grid to compose, a theme to choose, one link to share.",
        );
}

#[laravel::test]
async fn the_home_page_localizes_its_title_and_description(app: Application) {
    app.get("/")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Tilink — Tout tient dans un lien.")
        .meta(
            "description",
            "Ton profil, tes liens, tes images, ta musique. Une grille à composer, un thème à choisir, un seul lien à partager.",
        );
}

#[laravel::test]
async fn the_home_page_labels_the_cta_from_the_visitor_page_ownership(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let newcomer = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.get("/")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("dashboardHref", json!("/hello"))
        .equals("hasPage", json!(true));

    app.get("/")
        .acting_as(&newcomer)
        .await
        .assert_inertia()
        .component("Landing")
        .equals("dashboardHref", json!("/onboarding/slug"))
        .equals("hasPage", json!(false));

    Ok(())
}

fn showcase_app() -> Application {
    app::testing::configure()
        .with_env("SHOWCASE_SLUGS", "beta, missing ,alpha")
        .create()
}

#[laravel::test(app = showcase_app)]
async fn the_home_page_showcase_lists_configured_pages_in_order(app: Application) -> laravel::Result<()> {
    let mut alpha = PageDocument::default();
    alpha.profile.name = "  Alice  ".to_owned();
    alpha.profile.description = "  Links and music  ".to_owned();
    create!(Page {
        slug: "alpha",
        content: alpha,
        owner_id: None::<i64>,
    })
    .await?;
    create!(Page {
        slug: "beta",
        content: PageDocument::default(),
        owner_id: None::<i64>,
    })
    .await?;
    create!(Page {
        slug: "other",
        content: PageDocument::default(),
        owner_id: None::<i64>,
    })
    .await?;

    app.get("/").await.assert_inertia().component("Landing").equals(
        "showcase",
        json!([
            { "slug": "beta", "name": "", "description": "" },
            { "slug": "alpha", "name": "Alice", "description": "Links and music" },
        ]),
    );

    Ok(())
}

fn demo_stats_app() -> Application {
    app::testing::configure()
        .with_env("DEMO_STATS_SLUGS", "default")
        .create()
}

#[laravel::test(app = demo_stats_app)]
async fn demo_stats_unlock_the_premium_prop_on_the_listed_page_only(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let neighbor = User::factory().create().await?;
    seed_page("default", Some(owner.id as i64)).await?;
    seed_page("other", Some(neighbor.id as i64)).await?;

    app.get("/default")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("premium", json!(true));

    app.get("/other")
        .acting_as(&neighbor)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("premium", json!(false));

    app.get("/default")
        .acting_as(&neighbor)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("premium", json!(false));

    app.get("/default")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("premium", json!(false));

    Ok(())
}

#[laravel::test]
async fn non_canvas_pages_do_not_render_theme_attributes_on_html(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let newcomer = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    for path in ["/", "/login", "/hello"] {
        app.get(path)
            .await
            .assert_ok()
            .assert_see_html("<html")
            .assert_dont_see_html("data-theme=")
            .assert_dont_see_html("data-tint=");
    }

    app.get("/onboarding/slug")
        .acting_as(&newcomer)
        .await
        .assert_ok()
        .assert_see_html("<html")
        .assert_dont_see_html("data-theme=")
        .assert_dont_see_html("data-tint=");

    // The app shell applies the stored base mode before paint.
    app.get("/")
        .await
        .assert_see_html("tilink:base-mode")
        .assert_see_html("prefers-color-scheme: dark");

    Ok(())
}

#[laravel::test]
async fn unknown_slugs_are_not_found(app: Application) {
    app.get("/hello").await.assert_not_found();
    app.assert_database_count("pages", 0).await;
}

#[laravel::test]
async fn reserved_slugs_are_not_created(app: Application) {
    app.get("/api").await.assert_not_found();
    app.assert_database_count("pages", 0).await;
}

#[laravel::test]
async fn guest_visitors_can_read_an_owned_page(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.get("/hello")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("slug", "hello")
        .equals(
            "pageUrl",
            format!("{}/hello", laravel::config().app.url.trim_end_matches('/')),
        )
        .equals("ownerId", json!(owner.id as i64))
        .has("content");

    app.get("/hello").await.assert_ok();
    app.assert_database_count("pages", 1).await;

    Ok(())
}

#[laravel::test]
async fn a_named_page_titles_the_document_with_the_profile_name(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let mut content = PageDocument::default();
    content.profile.name = "A11y Audit".to_owned();

    create!(Page {
        slug: "hello",
        content,
        owner_id: Some(owner.id as i64),
    })
    .await?;

    app.get("/hello").await.assert_head().title("A11y Audit · Tilink");

    Ok(())
}

#[laravel::test]
async fn an_unnamed_page_keeps_the_bare_app_title(app: Application) -> laravel::Result<()> {
    seed_page("hello", None).await?;

    app.get("/hello")
        .await
        .assert_head()
        .title("Tilink")
        .meta("description", "A personalized grid of widgets.");

    Ok(())
}

#[laravel::test]
async fn a_page_without_a_description_gets_the_localized_default(app: Application) -> laravel::Result<()> {
    seed_page("hello", None).await?;

    app.get("/hello")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Tilink")
        .meta("description", "Une grille personnalisée de widgets.");

    Ok(())
}

#[laravel::test]
async fn a_page_keeps_its_own_description_in_french(app: Application) -> laravel::Result<()> {
    let mut content = PageDocument::default();
    content.profile.description = "  Links and music  ".to_owned();
    create!(Page {
        slug: "hello",
        content,
        owner_id: None::<i64>,
    })
    .await?;

    app.get("/hello")
        .header("accept-language", "fr-FR,fr;q=0.9")
        .await
        .assert_head()
        .title("Tilink")
        .meta("description", "Links and music");

    Ok(())
}

#[laravel::test]
async fn pages_are_branded_unless_the_owner_is_premium(app: Application) -> laravel::Result<()> {
    let free_owner = User::factory().create().await?;
    let premium_owner = User::factory().create().await?;
    grant_premium(&premium_owner).await?;
    seed_page("free", Some(free_owner.id as i64)).await?;
    seed_page("paid", Some(premium_owner.id as i64)).await?;
    seed_page("orphan", None).await?;

    app.get("/free")
        .acting_as(&premium_owner)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("branded", json!(true));

    app.get("/paid")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("branded", json!(false));

    app.get("/orphan")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("branded", json!(true));

    Ok(())
}

#[laravel::test]
async fn orphan_pages_are_readable(app: Application) -> laravel::Result<()> {
    seed_page("orphan", None).await?;

    app.get("/orphan")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("slug", "orphan")
        .equals(
            "pageUrl",
            format!("{}/orphan", laravel::config().app.url.trim_end_matches('/')),
        )
        .equals("ownerId", json!(null));

    Ok(())
}

#[laravel::test]
async fn owners_can_update_their_pages(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "Taylor".to_owned();

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert_eq!(updated.content.profile.name, "Taylor");
    assert_eq!(updated.revision, page.revision + 1);
    assert!(updated.edited_at.is_some());
    assert!(updated.onboarded_at.is_none());

    Ok(())
}

#[laravel::test]
async fn onboarding_is_needed_only_for_the_owner_of_a_new_page(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let visitor = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.get("/hello")
        .await
        .assert_inertia()
        .equals("onboarding", json!(false));

    app.get("/hello")
        .acting_as(&visitor)
        .await
        .assert_inertia()
        .equals("onboarding", json!(false));

    app.get("/hello")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("onboarding", json!(true));

    Ok(())
}

#[laravel::test]
async fn onboarding_is_not_needed_once_completed(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "Taylor".to_owned();

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({
            "revision": page.revision,
            "content": content,
            "onboardingComplete": true,
        }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert!(updated.onboarded_at.is_some());

    app.get("/hello")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("onboarding", json!(false));

    Ok(())
}

#[laravel::test]
async fn completing_onboarding_saves_the_name_and_stamps_onboarded_at(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "  Taylor  ".to_owned();

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({
            "revision": page.revision,
            "content": content,
            "onboardingComplete": true,
        }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert_eq!(updated.content.profile.name, "Taylor");
    assert!(updated.onboarded_at.is_some());
    assert_eq!(updated.content.widgets, page.content.widgets);
    assert_eq!(updated.content.layouts, page.content.layouts);
    assert_eq!(updated.revision, page.revision + 1);

    Ok(())
}

#[laravel::test]
async fn onboarding_rejects_missing_or_invalid_names(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let long_name = "a".repeat(201);

    for name in ["", "   ", long_name.as_str()] {
        let mut content = page.content.clone();
        content.profile.name = name.to_owned();

        app.patch("/hello")
            .acting_as(&owner)
            .json(json!({
                "revision": page.revision,
                "content": content,
                "onboardingComplete": true,
            }))
            .await
            .assert_unprocessable();
    }

    let unchanged = Page::find_or_fail(page.id).await?;
    assert!(unchanged.onboarded_at.is_none());
    assert_eq!(unchanged.revision, page.revision);

    Ok(())
}

#[laravel::test]
async fn onboarding_completion_requires_the_owner(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let visitor = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "Intruder".to_owned();

    app.patch("/hello")
        .json(json!({
            "revision": page.revision,
            "content": content,
            "onboardingComplete": true,
        }))
        .await
        .assert_status(401);

    app.patch("/hello")
        .acting_as(&visitor)
        .json(json!({
            "revision": page.revision,
            "content": content,
            "onboardingComplete": true,
        }))
        .await
        .assert_status(403);

    let unchanged = Page::find_or_fail(page.id).await?;
    assert!(unchanged.onboarded_at.is_none());
    assert_eq!(unchanged.content.profile.name, "");

    Ok(())
}

#[laravel::test]
async fn onboarding_completion_respects_revision_conflicts(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "Taylor".to_owned();

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({
            "revision": page.revision + 1,
            "content": content,
            "onboardingComplete": true,
        }))
        .await
        .assert_status(409);

    let unchanged = Page::find_or_fail(page.id).await?;
    assert!(unchanged.onboarded_at.is_none());

    Ok(())
}

#[laravel::test]
async fn guests_cannot_update_pages(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "Intruder".to_owned();

    app.patch("/hello")
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_status(401)
        .assert_json(json!({ "error": "unauthenticated" }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content.profile.name, "");
    assert_eq!(unchanged.revision, page.revision);

    Ok(())
}

#[laravel::test]
async fn non_owners_cannot_update_pages(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let intruder = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.profile.name = "Intruder".to_owned();

    app.patch("/hello")
        .acting_as(&intruder)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_status(403)
        .assert_json(json!({ "error": "forbidden" }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content.profile.name, "");
    assert_eq!(unchanged.revision, page.revision);

    Ok(())
}

#[laravel::test]
async fn orphan_pages_cannot_be_updated(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let page = seed_page("orphan", None).await?;
    let mut content = page.content.clone();
    content.profile.name = "Claimed".to_owned();

    app.patch("/orphan")
        .acting_as(&user)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_status(403)
        .assert_json(json!({ "error": "forbidden" }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content.profile.name, "");
    assert!(unchanged.owner_id.is_none());

    Ok(())
}

#[laravel::test]
async fn stale_revisions_are_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision + 1, "content": page.content }))
        .await
        .assert_status(409);

    Ok(())
}

#[laravel::test]
async fn invalid_documents_are_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.theme.theme_id = "unknown".to_owned();

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn apple_music_widgets_round_trip_and_validate(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    let widget = Widget::AppleMusic {
        url: "https://music.apple.com/fr/album/random-access-memories/617154241".to_owned(),
    };
    content.widgets.insert("card-1".to_owned(), widget.clone());

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert_eq!(updated.content.widgets.get("card-1"), Some(&widget));

    let mut content = updated.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::AppleMusic {
            url: "not-a-url".to_owned(),
        },
    );

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn deezer_widgets_round_trip_and_validate(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    let widget = Widget::Deezer {
        url: "https://www.deezer.com/fr/track/3135556".to_owned(),
    };
    content.widgets.insert("card-1".to_owned(), widget.clone());

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert_eq!(updated.content.widgets.get("card-1"), Some(&widget));

    let mut content = updated.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Deezer {
            url: "not-a-url".to_owned(),
        },
    );

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_unprocessable();

    Ok(())
}

#[laravel::test]
async fn free_owners_cannot_save_premium_themes(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.theme.theme_id = "pop-punk".to_owned();

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["theme.themeId: premium required"],
        }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content.theme.theme_id, "basic");

    Ok(())
}

#[laravel::test]
async fn free_owners_cannot_save_wallpapers(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.theme.wallpaper = Some("media:bg.jpg".to_owned());

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["theme.wallpaper: premium required"],
        }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content.theme.wallpaper, None);

    Ok(())
}

#[laravel::test]
async fn premium_owners_can_save_premium_themes_and_wallpapers(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    grant_premium(&owner).await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    content.theme.theme_id = "pop-punk".to_owned();
    content.theme.mode = "dark".to_owned();
    content.theme.wallpaper = Some("media:bg.jpg".to_owned());

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert_eq!(updated.content.theme.theme_id, "pop-punk");
    assert_eq!(updated.content.theme.wallpaper.as_deref(), Some("media:bg.jpg"));

    Ok(())
}

#[laravel::test]
async fn premium_theme_and_wallpaper_fall_back_for_non_premium_owners(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let viewer = User::factory().create().await?;
    grant_premium(&viewer).await?;
    let stored: PageDocument = {
        let mut content = PageDocument::default();
        content.theme.theme_id = "pop-punk".to_owned();
        content.theme.mode = "dark".to_owned();
        content.theme.tint = Some("rose".to_owned());
        content.theme.wallpaper = Some("media:bg.jpg".to_owned());
        content
    };
    let page = create!(Page {
        slug: "hello",
        content: stored.clone(),
        owner_id: Some(owner.id as i64),
    })
    .await?;

    for visitor in [None, Some(&viewer)] {
        let mut request = app.get("/hello");

        if let Some(user) = visitor {
            request = request.acting_as(user);
        }

        request
            .await
            .assert_inertia()
            .component("Pages/Show")
            .equals("content.theme.themeId", json!("basic"))
            .equals("content.theme.mode", json!("dark"))
            .equals("content.theme.tint", json!("rose"))
            .missing("content.theme.wallpaper");
    }

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content, stored);
    assert_eq!(unchanged.content.theme.theme_id, "pop-punk");
    assert_eq!(unchanged.content.theme.wallpaper.as_deref(), Some("media:bg.jpg"));

    Ok(())
}

#[laravel::test]
async fn premium_owners_read_their_premium_theme_and_wallpaper(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    grant_premium(&owner).await?;
    let mut content = PageDocument::default();
    content.theme.theme_id = "pop-punk".to_owned();
    content.theme.mode = "dark".to_owned();
    content.theme.wallpaper = Some("media:bg.jpg".to_owned());

    create!(Page {
        slug: "hello",
        content,
        owner_id: Some(owner.id as i64),
    })
    .await?;

    app.get("/hello")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("content.theme.themeId", json!("pop-punk"))
        .equals("content.theme.wallpaper", json!("media:bg.jpg"));

    Ok(())
}

#[laravel::test]
async fn free_owners_cannot_save_new_videos_but_keep_stored_ones(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;

    let mut content = page.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Video {
            uri: "media:clip.mp4".to_owned(),
            loop_video: false,
        },
    );
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["widgets.card-1: premium required"],
        }));

    let mut content = page.content.clone();
    content.profile.name = "Taylor".to_owned();
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    let mut content = updated.content.clone();
    content.widgets.insert(
        "card-11".to_owned(),
        Widget::Video {
            uri: "media:other.mp4".to_owned(),
            loop_video: true,
        },
    );
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["widgets.card-11: premium required"],
        }));

    Ok(())
}

#[laravel::test]
async fn free_galleries_are_capped_at_eight_images_and_preserved_ones_are_accepted(
    app: Application,
) -> laravel::Result<()> {
    let images = |count: usize| {
        (0..count)
            .map(|index| format!("media:photos/{index}.jpg"))
            .collect::<Vec<_>>()
    };
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;

    let mut content = page.content.clone();
    content
        .widgets
        .insert("card-1".to_owned(), Widget::Gallery { images: images(8) });
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    let mut content = updated.content.clone();
    content
        .widgets
        .insert("card-1".to_owned(), Widget::Gallery { images: images(9) });
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["widgets.card-1.images: free plan allows up to 8 images"],
        }));

    let mut stored = PageDocument::default();
    stored
        .widgets
        .insert("card-1".to_owned(), Widget::Gallery { images: images(12) });
    let other = User::factory().create().await?;
    let page = create!(Page {
        slug: "gallery",
        content: stored,
        owner_id: Some(other.id as i64),
    })
    .await?;
    let mut content = page.content.clone();
    content.profile.name = "Taylor".to_owned();
    app.patch("/gallery")
        .acting_as(&other)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    let mut content = updated.content.clone();
    let mut modified = images(12);
    modified[0] = "media:photos/new.jpg".to_owned();
    content
        .widgets
        .insert("card-1".to_owned(), Widget::Gallery { images: modified });
    app.patch("/gallery")
        .acting_as(&other)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_status(422);

    Ok(())
}

#[laravel::test]
async fn premium_owners_can_save_twenty_four_image_galleries(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    grant_premium(&owner).await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    let images = (0..24)
        .map(|index| format!("media:photos/{index}.jpg"))
        .collect::<Vec<_>>();
    content.widgets.insert("card-1".to_owned(), Widget::Gallery { images });
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    Ok(())
}

fn playlist_tracks(count: usize) -> Vec<PlaylistTrack> {
    (0..count)
        .map(|index| PlaylistTrack {
            uri: format!("media:pages/1/track-{index}.mp3"),
            title: Some(format!("Track {}", index + 1)),
            artist: None,
            cover: None,
        })
        .collect()
}

#[laravel::test]
async fn free_playlists_are_capped_at_three_tracks_and_preserved_ones_are_accepted(
    app: Application,
) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;

    let mut content = page.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Playlist {
            tracks: playlist_tracks(3),
        },
    );
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    let mut content = updated.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Playlist {
            tracks: playlist_tracks(4),
        },
    );
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["widgets.card-1.tracks: free plan allows up to 3 tracks"],
        }));

    let mut stored = PageDocument::default();
    stored.widgets.insert(
        "card-1".to_owned(),
        Widget::Playlist {
            tracks: playlist_tracks(20),
        },
    );
    let other = User::factory().create().await?;
    let page = create!(Page {
        slug: "playlist",
        content: stored,
        owner_id: Some(other.id as i64),
    })
    .await?;
    let mut content = page.content.clone();
    content.profile.name = "Taylor".to_owned();
    app.patch("/playlist")
        .acting_as(&other)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    let mut content = updated.content.clone();
    let mut modified = playlist_tracks(20);
    modified[0].title = Some("Edited".to_owned());
    content
        .widgets
        .insert("card-1".to_owned(), Widget::Playlist { tracks: modified });
    app.patch("/playlist")
        .acting_as(&other)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_status(422);

    Ok(())
}

#[laravel::test]
async fn premium_owners_can_save_twenty_track_playlists_and_twenty_one_is_rejected(
    app: Application,
) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    grant_premium(&owner).await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;

    let mut content = page.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Playlist {
            tracks: playlist_tracks(20),
        },
    );
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    let mut content = updated.content.clone();
    content.widgets.insert(
        "card-1".to_owned(),
        Widget::Playlist {
            tracks: playlist_tracks(21),
        },
    );
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": content }))
        .await
        .assert_status(422)
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["widgets.card-1.tracks: too many tracks"],
        }));

    Ok(())
}

#[laravel::test]
async fn playlist_tracks_fall_back_to_the_free_cap_for_non_premium_owners(app: Application) -> laravel::Result<()> {
    let tracks = playlist_tracks(20);
    let owner = User::factory().create().await?;
    let mut stored = PageDocument::default();
    stored
        .widgets
        .insert("card-1".to_owned(), Widget::Playlist { tracks: tracks.clone() });
    let page = create!(Page {
        slug: "hello",
        content: stored.clone(),
        owner_id: Some(owner.id as i64),
    })
    .await?;

    app.get("/hello")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("content.widgets.card-1.tracks", json!(&tracks[..3]));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content, stored);

    grant_premium(&owner).await?;
    app.get("/hello")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("content.widgets.card-1.tracks", json!(tracks));

    Ok(())
}

#[laravel::test]
async fn media_falls_back_for_free_owners_and_renders_as_stored_for_premium(app: Application) -> laravel::Result<()> {
    let images = (0..12)
        .map(|index| format!("media:photos/{index}.jpg"))
        .collect::<Vec<_>>();
    let owner = User::factory().create().await?;
    let mut stored = PageDocument::default();
    stored
        .widgets
        .insert("card-1".to_owned(), Widget::Gallery { images: images.clone() });
    let page = create!(Page {
        slug: "hello",
        content: stored.clone(),
        owner_id: Some(owner.id as i64),
    })
    .await?;

    let visible_cards = |cards: &Option<Vec<GridCard>>| {
        cards
            .clone()
            .unwrap_or_default()
            .into_iter()
            .filter(|card| card.id != "card-11")
            .collect::<Vec<_>>()
    };
    app.get("/hello")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .missing("content.widgets.card-11")
        .equals("content.widgets.card-1.images", json!(&images[..8]))
        .equals("content.layouts.mobile", json!(visible_cards(&stored.layouts.mobile)))
        .equals("content.layouts.desktop", json!(visible_cards(&stored.layouts.desktop)));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.content, stored);

    grant_premium(&owner).await?;
    app.get("/hello")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals(
            "content.widgets.card-11",
            json!({"type": "video", "uri": "/examples/video.mp4", "loop": true}),
        )
        .equals("content.widgets.card-1.images", json!(images));

    Ok(())
}

fn set_image_alt(content: &mut PageDocument, alt: Option<&str>) {
    content.widgets.insert(
        "card-9".to_owned(),
        Widget::Image {
            uri: "/examples/image.png".to_owned(),
            scale: 1.0,
            offset_x: 0.0,
            offset_y: 0.0,
            aspect_ratio: 0.5,
            alt: alt.map(str::to_owned),
        },
    );
}

#[laravel::test]
async fn image_descriptions_are_saved_trimmed_and_cleared(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    set_image_alt(&mut content, Some("  A sunset over the sea  "));

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_ok();

    let updated = Page::find_or_fail(page.id).await?;
    assert!(matches!(
        updated.content.widgets.get("card-9"),
        Some(Widget::Image { alt: Some(alt), .. }) if alt.as_str() == "A sunset over the sea"
    ));

    app.get("/hello")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .equals("content.widgets.card-9.alt", "A sunset over the sea");

    let mut cleared = updated.content.clone();
    set_image_alt(&mut cleared, Some("   "));
    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": updated.revision, "content": cleared }))
        .await
        .assert_ok();

    let cleared = Page::find_or_fail(page.id).await?;
    assert!(matches!(
        cleared.content.widgets.get("card-9"),
        Some(Widget::Image { alt: None, .. })
    ));
    let stored = serde_json::to_value(&cleared.content).expect("the document serializes");
    assert!(stored["widgets"]["card-9"].get("alt").is_none());

    app.get("/hello")
        .await
        .assert_inertia()
        .component("Pages/Show")
        .missing("content.widgets.card-9.alt");

    Ok(())
}

#[laravel::test]
async fn image_descriptions_longer_than_200_characters_are_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let page = seed_page("hello", Some(owner.id as i64)).await?;
    let mut content = page.content.clone();
    let too_long = "é".repeat(201);
    set_image_alt(&mut content, Some(&too_long));

    app.patch("/hello")
        .acting_as(&owner)
        .json(json!({ "revision": page.revision, "content": content }))
        .await
        .assert_unprocessable()
        .assert_json(json!({
            "error": "invalid_document",
            "errors": ["widgets.card-9.alt: too long"],
        }));

    let unchanged = Page::find_or_fail(page.id).await?;
    assert_eq!(unchanged.revision, page.revision);

    Ok(())
}
