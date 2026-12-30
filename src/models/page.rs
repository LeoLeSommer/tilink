use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

use crate::pages::document::PageDocument;

#[model]
pub struct Page {
    pub id: Uuid,
    pub slug: String,
    pub content: PageDocument,
    #[default]
    pub schema_version: i16,
    #[default]
    pub revision: i32,
    pub edited_at: Option<Timestamp>,
    pub onboarded_at: Option<Timestamp>,
    pub suspended_at: Option<Timestamp>,
    pub owner_id: Option<i64>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
