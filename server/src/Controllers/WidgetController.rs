use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;

use crate::config::app_state::AppState;
use crate::models::auth::AuthUser;
use crate::models::error::AppError;
use crate::models::widget::{CreateWidgetRequest, Widget};

pub async fn list_widgets(
    user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<Widget>>, AppError> {
    let widgets = state.widget_service.list(&user.user_id).await?;
    Ok(Json(widgets))
}

pub async fn create_widget(
    user: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateWidgetRequest>,
) -> Result<(StatusCode, Json<Widget>), AppError> {
    let widget = state.widget_service.create(&user.user_id, req).await?;
    Ok((StatusCode::CREATED, Json(widget)))
}

pub async fn delete_widget(
    user: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<StatusCode, AppError> {
    state.widget_service.delete(&user.user_id, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}
