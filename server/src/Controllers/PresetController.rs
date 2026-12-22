use axum::Json;
use axum::extract::State;

use crate::config::app_state::AppState;
use crate::models::auth::AuthUser;
use crate::models::error::AppError;
use crate::models::preset::Preset;

pub async fn list_presets(
    _user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<Preset>>, AppError> {
    let presets = state.preset_service.list_all().await?;
    Ok(Json(presets))
}
