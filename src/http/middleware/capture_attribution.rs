use laravel::http::{Method, Middleware, Next, Request, Response};

use crate::analytics::{self, ATTRIBUTION_SESSION_KEY, Attribution};

pub struct CaptureAttribution;

impl Middleware for CaptureAttribution {
    async fn handle(&self, request: Request, next: Next) -> laravel::Result<Response> {
        if request.method() == Method::GET && analytics::has_campaign_params(&request) {
            let session = request.session()?;
            if !session.has(ATTRIBUTION_SESSION_KEY) {
                session.put(ATTRIBUTION_SESSION_KEY, Attribution::from_request(&request));
            }
        }

        Ok(next.run(request).await)
    }
}
