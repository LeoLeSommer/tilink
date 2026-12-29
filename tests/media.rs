use app::models::{Page, Subscription, User};
use app::pages::document::PageDocument;
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::storage;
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

fn png_of_kilobytes(kilobytes: usize) -> Vec<u8> {
    let mut bytes = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    bytes.resize(kilobytes * 1024, 0);
    bytes
}

fn mp4_bytes() -> Vec<u8> {
    let mut bytes = vec![0, 0, 0, 0x18];
    bytes.extend_from_slice(b"ftypmp42");
    bytes.extend_from_slice(&[0; 16]);
    bytes
}

fn mp3_bytes(kilobytes: usize) -> Vec<u8> {
    let mut bytes = b"ID3".to_vec();
    bytes.resize(kilobytes * 1024, 0);
    bytes
}

fn m4a_bytes() -> Vec<u8> {
    let mut bytes = vec![0, 0, 0, 0x18];
    bytes.extend_from_slice(b"ftypM4A ");
    bytes.extend_from_slice(&[0; 16]);
    bytes
}

fn ogg_bytes() -> Vec<u8> {
    let mut bytes = b"OggS".to_vec();
    bytes.extend_from_slice(&[0; 32]);
    bytes
}

fn wav_bytes() -> Vec<u8> {
    let mut bytes = b"RIFF".to_vec();
    bytes.extend_from_slice(&[0; 4]);
    bytes.extend_from_slice(b"WAVE");
    bytes.extend_from_slice(&[0; 16]);
    bytes
}

fn flac_bytes() -> Vec<u8> {
    let mut bytes = b"fLaC".to_vec();
    bytes.extend_from_slice(&[0; 16]);
    bytes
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
async fn invalid_slugs_are_not_found(app: Application) {
    app.post("/--/media")
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await
        .assert_not_found();
}

#[laravel::test]
async fn unknown_pages_are_not_found(app: Application) {
    app.post("/missing/media")
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await
        .assert_not_found();
}

#[laravel::test]
async fn guests_cannot_upload_media(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.post("/hello/media")
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await
        .assert_status(401)
        .assert_json(json!({ "error": "unauthenticated" }));

    Ok(())
}

#[laravel::test]
async fn non_owners_cannot_upload_media(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    let intruder = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.post("/hello/media")
        .acting_as(&intruder)
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await
        .assert_status(403)
        .assert_json(json!({ "error": "forbidden" }));

    Ok(())
}

#[laravel::test]
async fn orphan_pages_cannot_receive_media(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    seed_page("orphan", None).await?;

    app.post("/orphan/media")
        .acting_as(&user)
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await
        .assert_status(403)
        .assert_json(json!({ "error": "forbidden" }));

    Ok(())
}

#[laravel::test]
async fn unsupported_content_types_are_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(b"plain text".to_vec(), "notes.txt"))
        .await
        .assert_status(422)
        .assert_json(json!({ "error": "unsupported_type" }));

    Ok(())
}

#[laravel::test]
async fn media_files_are_stored_on_the_s3_disk(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("s3")?;
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    let response = app
        .post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::fake_image("photo.png", 4, 4))
        .await;
    response
        .assert_ok()
        .assert_json_path_where::<String>("key", |key| key.starts_with("pages/"))
        .assert_json_path_where::<String>("url", |url| !url.is_empty());

    let body = response.json();
    let key = body["key"].as_str().expect("the response includes a key").to_owned();
    disk.assert_exists(&key).await;

    Ok(())
}

#[laravel::test]
async fn free_images_are_allowed_up_to_ten_megabytes(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("s3")?;
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    let response = app
        .post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(png_of_kilobytes(5_120), "photo.png"))
        .await;
    response.assert_ok();

    let body = response.json();
    let key = body["key"].as_str().expect("the response includes a key").to_owned();
    disk.assert_exists(&key).await;

    app.post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(png_of_kilobytes(11_264), "photo.png"))
        .await
        .assert_status(422)
        .assert_json(json!({ "error": "file_too_large" }));

    Ok(())
}

#[laravel::test]
async fn videos_require_a_premium_owner(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("s3")?;
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(mp4_bytes(), "clip.mp4"))
        .await
        .assert_status(403)
        .assert_json(json!({ "error": "premium_required" }));

    grant_premium(&owner).await?;

    let response = app
        .post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(mp4_bytes(), "clip.mp4"))
        .await;
    response.assert_ok();

    let body = response.json();
    let key = body["key"].as_str().expect("the response includes a key").to_owned();
    disk.assert_exists(&key).await;

    Ok(())
}

#[laravel::test]
async fn uploads_over_the_fifty_megabyte_ceiling_are_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    grant_premium(&owner).await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    app.post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::fake("clip.mp4", 51_201))
        .await
        .assert_redirect()
        .assert_invalid(&["file"]);

    Ok(())
}

#[laravel::test]
async fn free_owners_can_upload_audio_files(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("s3")?;
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    for (name, extension, bytes) in [
        ("track.mp3", "mp3", mp3_bytes(4)),
        ("track.m4a", "m4a", m4a_bytes()),
        ("track.ogg", "ogg", ogg_bytes()),
    ] {
        let response = app
            .post("/hello/media")
            .acting_as(&owner)
            .attach("file", Attachment::from_data(bytes, name))
            .await;
        response.assert_ok().assert_json_path_where::<String>("key", |key| {
            key.starts_with("pages/") && key.ends_with(&format!(".{extension}"))
        });

        let body = response.json();
        let key = body["key"].as_str().expect("the response includes a key").to_owned();
        disk.assert_exists(&key).await;
    }

    Ok(())
}

#[laravel::test]
async fn audio_uploads_over_twenty_megabytes_are_rejected(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("s3")?;
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    let response = app
        .post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(mp3_bytes(20 * 1024), "track.mp3"))
        .await;
    response.assert_ok();

    let body = response.json();
    let key = body["key"].as_str().expect("the response includes a key").to_owned();
    disk.assert_exists(&key).await;

    app.post("/hello/media")
        .acting_as(&owner)
        .attach("file", Attachment::from_data(mp3_bytes(20 * 1024 + 1), "big.mp3"))
        .await
        .assert_status(422)
        .assert_json(json!({ "error": "file_too_large" }));

    Ok(())
}

#[laravel::test]
async fn unsupported_audio_formats_are_rejected(app: Application) -> laravel::Result<()> {
    let owner = User::factory().create().await?;
    seed_page("hello", Some(owner.id as i64)).await?;

    for (name, bytes) in [("sound.wav", wav_bytes()), ("sound.flac", flac_bytes())] {
        app.post("/hello/media")
            .acting_as(&owner)
            .attach("file", Attachment::from_data(bytes, name))
            .await
            .assert_status(422)
            .assert_json(json!({ "error": "unsupported_type" }));
    }

    Ok(())
}
