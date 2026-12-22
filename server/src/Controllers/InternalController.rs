use axum::Json;
use axum::extract::State;
use axum::http::HeaderMap;
use chrono::Utc;
use serde::Serialize;

use crate::config::app_state::AppState;
use crate::middleware::auth::extract_bearer_token;
use crate::models::error::AppError;
use crate::security::secret::constant_time_eq;

#[derive(Serialize)]
pub struct TickResponse {
    pub processed: u64,
}

pub async fn tick(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<TickResponse>, AppError> {
    let token = extract_bearer_token(&headers)?;
    if !constant_time_eq(token, &state.config.tick_secret) {
        return Err(AppError::Unauthorized("Invalid tick secret".to_string()));
    }
    let processed = state.scheduler_service.run_tick(Utc::now()).await?;
    Ok(Json(TickResponse { processed }))
}
