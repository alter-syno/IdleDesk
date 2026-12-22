use axum::body::Body;
use axum::extract::State;
use axum::http::{HeaderMap, Request};
use axum::middleware::Next;
use axum::response::Response;
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::Mutex;

use crate::config::app_state::AppState;
use crate::models::error::AppError;

#[derive(Clone)]
pub struct RateLimiter {
    buckets: Arc<Mutex<HashMap<String, (u32, Instant)>>>,
    window: Duration,
}

impl RateLimiter {
    pub fn new(window: Duration) -> Self {
        Self {
            buckets: Arc::new(Mutex::new(HashMap::new())),
            window,
        }
    }

    pub async fn check(&self, key: String, limit: u32) -> Result<(), AppError> {
        let mut map = self.buckets.lock().await;
        let now = Instant::now();
        if map.len() > 10_000 {
            map.retain(|_, (_, start)| now.duration_since(*start) < self.window);
        }
        let entry = map.entry(key).or_insert((0, now));
        if now.duration_since(entry.1) >= self.window {
            *entry = (1, now);
            return Ok(());
        }
        if entry.0 >= limit {
            return Err(AppError::RateLimited);
        }
        entry.0 += 1;
        Ok(())
    }
}

pub fn client_ip(headers: &HeaderMap, trusted_proxy_hops: u32) -> String {
    if trusted_proxy_hops > 0
        && let Some(xff) = headers.get("x-forwarded-for").and_then(|v| v.to_str().ok())
    {
        let parts: Vec<&str> = xff
            .split(',')
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .collect();
        if !parts.is_empty() {
            let hops = usize::try_from(trusted_proxy_hops).unwrap_or(1);
            let idx = parts.len().saturating_sub(hops);
            return parts[idx].to_string();
        }
    }
    headers
        .get("x-real-ip")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("unknown")
        .to_string()
}

pub async fn rate_limit_public(
    State(state): State<AppState>,
    req: Request<Body>,
    next: Next,
) -> Result<Response, AppError> {
    let ip = client_ip(req.headers(), state.config.trusted_proxy_hops);
    state.rate_limiter.check(format!("pub:{ip}"), 20).await?;
    Ok(next.run(req).await)
}

pub async fn rate_limit_api(
    State(state): State<AppState>,
    req: Request<Body>,
    next: Next,
) -> Result<Response, AppError> {
    let ip = client_ip(req.headers(), state.config.trusted_proxy_hops);
    state.rate_limiter.check(format!("ip:{ip}"), 120).await?;

    if let Some(auth) = req
        .headers()
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        && let Ok(user) = state.jwt_verifier.verify(auth)
    {
        state
            .rate_limiter
            .check(format!("usr:{}", user.user_id), 120)
            .await?;
    }

    Ok(next.run(req).await)
}
