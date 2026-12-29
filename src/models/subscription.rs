use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Subscription {
    pub id: i64,
    pub user_id: i64,
    pub stripe_customer_id: Option<String>,
    pub stripe_subscription_id: Option<String>,
    #[default]
    pub status: String,
    #[default]
    pub interval: String,
    pub price_id: Option<String>,
    pub current_period_end: Option<Timestamp>,
    #[default]
    pub cancel_at_period_end: bool,
    pub activated_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Subscription {
    pub fn grants_premium(&self) -> bool {
        matches!(self.status.as_str(), "trialing" | "active" | "past_due")
            && self
                .current_period_end
                .is_some_and(|end| end > laravel::now().timestamp())
    }
}
