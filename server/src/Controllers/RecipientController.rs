use axum::Json;
use axum::extract::State;
use axum::http::StatusCode;

use crate::config::app_state::AppState;
use crate::models::auth::AuthUser;
use crate::models::error::AppError;
use crate::models::recipient::PutRecipientRequest;

pub async fn put_recipient(
    user: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<PutRecipientRequest>,
) -> Result<StatusCode, AppError> {
    state.recipient_service.put(&user.user_id, req).await?;
    Ok(StatusCode::NO_CONTENT)
}
