use axum::extract::State;
use axum::http::StatusCode;

use crate::config::app_state::AppState;
use crate::models::auth::AuthUser;
use crate::models::error::AppError;

pub async fn delete_account(
    user: AuthUser,
    State(state): State<AppState>,
) -> Result<StatusCode, AppError> {
    state.account_service.delete_account(&user.user_id).await?;
    Ok(StatusCode::NO_CONTENT)
}
