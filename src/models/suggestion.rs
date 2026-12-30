use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Suggestion {
    pub id: i64,
    pub user_id: Option<i64>,
    pub email: Option<String>,
    pub message: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
