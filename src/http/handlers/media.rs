use laravel::http::IntoResponse;
use laravel::http::UploadedFile;
use laravel::prelude::*;
use laravel::storage;
use serde_json::json;

use crate::models::{Page, User};
use crate::pages::slug;

const MAX_IMAGE_BYTES: u64 = 10 * 1024 * 1024;
const MAX_AUDIO_BYTES: u64 = 20 * 1024 * 1024;
// Upload detection sniffs M4A and Ogg Opus bytes as audio/m4a and audio/opus.
const AUDIO_CONTENT_TYPES: [&str; 6] = [
    "audio/mpeg",
    "audio/mp4",
    "audio/x-m4a",
    "audio/m4a",
    "audio/ogg",
    "audio/opus",
];

#[laravel::input]
#[validate(anyone)]
pub struct UploadMedia {
    #[validate(required, max_kilobytes(51200))]
    file: UploadedFile,
}

pub async fn store(Params(raw_slug): Params<String>, request: Request) -> laravel::Result<Response> {
    let Some(slug) = slug::normalize(&raw_slug) else {
        return Err(laravel::abort(404));
    };

    let page = Page::first_where(Page::slug.eq(&slug)).await?.or_abort(404)?;

    if page.suspended_at.is_some() {
        return Ok(Json(json!({ "error": "suspended" })).with_status(451));
    }

    let Some(user): Option<User> = request.user().await? else {
        return Ok(Json(json!({ "error": "unauthenticated" })).with_status(401));
    };

    if page.owner_id != Some(user.id as i64) {
        return Ok(Json(json!({ "error": "forbidden" })).with_status(403));
    }

    let form: UploadMedia = request.validate().await?;
    let content_type = form.file.content_type().unwrap_or_default();
    let is_image = content_type.starts_with("image/");
    let is_video = matches!(content_type, "video/mp4" | "video/webm" | "video/quicktime");
    let is_audio = AUDIO_CONTENT_TYPES.contains(&content_type);

    if !is_image && !is_video && !is_audio {
        return Ok(Json(json!({ "error": "unsupported_type" })).with_status(422));
    }

    if is_video {
        if !user.premium().await? {
            return Ok(Json(json!({ "error": "premium_required" })).with_status(403));
        }
    } else if is_audio {
        if form.file.size() > MAX_AUDIO_BYTES {
            return Ok(Json(json!({ "error": "file_too_large" })).with_status(422));
        }
    } else if form.file.size() > MAX_IMAGE_BYTES {
        return Ok(Json(json!({ "error": "file_too_large" })).with_status(422));
    }

    let key = form.file.store(format!("pages/{}", page.id)).disk("s3").await?;
    let url = storage::disk("s3")?.url(&key).await?;

    Ok(Json(json!({ "key": key, "url": url })).into_response())
}
