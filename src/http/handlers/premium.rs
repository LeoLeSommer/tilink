use laravel::head::{self, Head};
use laravel::inertia::{self, props};
use laravel::prelude::*;
use serde_json::json;

use crate::http::locale;
use crate::models::{Page as PageRecord, Subscription, User};

pub async fn show(request: Request) -> laravel::Result<Response> {
    let locale = locale::from_request(&request);
    let user: Option<User> = request.user().await?;
    let (account, dashboard_href) = match user {
        Some(user) => {
            let account = Subscription::first_where(Subscription::user_id.eq(user.id as i64))
                .await?
                .filter(Subscription::grants_premium)
                .map(|subscription| {
                    json!({
                        "status": subscription.status,
                        "interval": subscription.interval,
                        "currentPeriodEnd": subscription.current_period_end,
                        "cancelAtPeriodEnd": subscription.cancel_at_period_end,
                    })
                });
            let dashboard_href = match PageRecord::first_where(PageRecord::owner_id.eq(user.id as i64)).await? {
                Some(page) => format!("/{}", page.slug),
                None => "/onboarding/slug".to_owned(),
            };

            (account, Some(dashboard_href))
        }
        None => (None, None),
    };

    head::merge(
        Head::new()
            .title(locale::translate(locale, "premium.title"))
            .description(locale::translate(locale, "meta.defaultDescription")),
    );

    Ok(inertia::render(
        "Premium",
        props! { locale, premiumAccount => account, dashboardHref => dashboard_href },
    )
    .with_view_data("locale", locale)
    .into_response())
}
