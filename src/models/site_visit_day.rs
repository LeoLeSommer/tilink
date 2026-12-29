use laravel::model::model;
use laravel::time::civil::Date;

#[model]
pub struct SiteVisitDay {
    pub id: i64,
    pub day: Date,
    pub source: String,
    pub medium: String,
    pub campaign: String,
    pub referrer_host: String,
    #[default]
    pub count: i32,
}
