use laravel::http::IntoResponse;
use laravel::http::UploadedFile;
use laravel::prelude::*;
use laravel::storage;
use laravel::str::random;
use laravel::validation::ValidRequest;
use serde_json::json;

use crate::models::{Page, User};
use crate::pages::slug;

const MAX_IMAGE_BYTES: u64 = 10 * 1024 * 1024;
const MAX_CAPTIONS_BYTES: u64 = 1024 * 1024;

#[laravel::input]
#[validate(anyone)]
pub struct UploadMedia {
    #[validate(required, max_kilobytes(51200))]
    file: UploadedFile,
}

/// Captions are plain text, so the bytes carry no detected content type. The client
/// extension or mime type names them as WebVTT; the body then confirms it with the
/// mandatory `WEBVTT` signature.
fn has_captions_metadata(file: &UploadedFile) -> bool {
    let extension = file
        .client_extension()
        .is_some_and(|extension| extension.eq_ignore_ascii_case("vtt"));
    let content_type = file
        .client_content_type()
        .and_then(|value| value.split(';').next())
        .map(str::trim)
        .is_some_and(|value| value.eq_ignore_ascii_case("text/vtt"));

    extension || content_type
}

fn is_webvtt(bytes: &[u8]) -> bool {
    let bytes = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(bytes);
    let start = bytes
        .iter()
        .position(|byte| !byte.is_ascii_whitespace())
        .unwrap_or(bytes.len());

    bytes[start..].starts_with(b"WEBVTT")
}

pub async fn store(Params(raw_slug): Params<String>, request: ValidRequest<UploadMedia>) -> laravel::Result<Response> {
    let Some(slug) = slug::normalize(&raw_slug) else {
        return Err(laravel::abort(404));
    };

    let page = Page::first_where(Page::slug.eq(&slug)).await?.or_abort(404)?;
    let Some(user): Option<User> = request.request().user().await? else {
        return Ok(Json(json!({ "error": "unauthenticated" })).with_status(401));
    };

    if page.owner_id != Some(user.id as i64) {
        return Ok(Json(json!({ "error": "forbidden" })).with_status(403));
    }

    let content_type = request.file.content_type().unwrap_or_default();
    let is_image = content_type.starts_with("image/");
    let is_video = matches!(content_type, "video/mp4" | "video/webm" | "video/quicktime");
    let captions_candidate = !is_image && !is_video && has_captions_metadata(&request.file);

    if captions_candidate && request.file.size() > MAX_CAPTIONS_BYTES {
        return Ok(Json(json!({ "error": "file_too_large" })).with_status(422));
    }

    let is_captions = captions_candidate
        && is_webvtt(
            &request
                .file
                .bytes()
                .await
                .map_err(|error| laravel::Error::msg(format!("could not read the subtitles upload: {error}")))?,
        );

    if !is_image && !is_video && !is_captions {
        return Ok(Json(json!({ "error": "unsupported_type" })).with_status(422));
    }

    if is_video {
        if !user.premium().await? {
            return Ok(Json(json!({ "error": "premium_required" })).with_status(403));
        }
    } else if !is_captions && request.file.size() > MAX_IMAGE_BYTES {
        return Ok(Json(json!({ "error": "file_too_large" })).with_status(422));
    }

    let key = if is_captions {
        // The detected bytes carry no type for plain text, so `store` would drop the
        // extension; S3 serves the right type from the `.vtt` key suffix.
        request
            .file
            .store_as(format!("pages/{}", page.id), format!("{}.vtt", random(40)))
            .disk("s3")
            .await?
    } else {
        request.file.store(format!("pages/{}", page.id)).disk("s3").await?
    };
    let url = storage::disk("s3")?.url(&key).await?;

    Ok(Json(json!({ "key": key, "url": url })).into_response())
}
