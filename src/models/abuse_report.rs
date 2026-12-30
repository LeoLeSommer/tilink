use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model]
pub struct AbuseReport {
    pub id: i64,
    pub page_id: Uuid,
    pub reason: String,
    pub details: String,
    pub reporter_email: Option<String>,
    #[default]
    pub status: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    pub handled_at: Option<Timestamp>,
}
