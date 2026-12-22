use axum::Json;
use axum::extract::State;

use crate::config::app_state::AppState;
use crate::models::auth::AuthUser;
use crate::models::error::AppError;
use crate::models::preferences::Preferences;

pub async fn get_preferences(
    user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Preferences>, AppError> {
    let prefs = state.preferences_service.get(&user.user_id).await?;
    Ok(Json(prefs))
}

pub async fn put_preferences(
    user: AuthUser,
    State(state): State<AppState>,
    Json(prefs): Json<Preferences>,
) -> Result<Json<Preferences>, AppError> {
    let saved = state.preferences_service.put(&user.user_id, prefs).await?;
    Ok(Json(saved))
}
