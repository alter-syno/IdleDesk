use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use serde::Deserialize;

use crate::config::app_state::AppState;
use crate::models::error::AppError;
use crate::models::widget::PublicWidget;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct UnsubscribeRequest {
    pub token: String,
}

pub async fn get_public_widget(
    State(state): State<AppState>,
    Path(token): Path<String>,
) -> Result<Json<PublicWidget>, AppError> {
    let widget = state.widget_service.get_public(&token).await?;
    Ok(Json(widget))
}

pub async fn unsubscribe(
    State(state): State<AppState>,
    Json(req): Json<UnsubscribeRequest>,
) -> Result<StatusCode, AppError> {
    state.account_service.unsubscribe(&req.token).await?;
    Ok(StatusCode::NO_CONTENT)
}
