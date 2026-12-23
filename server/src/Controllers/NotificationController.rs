use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use serde::Deserialize;

use crate::config::app_state::AppState;
use crate::models::auth::AuthUser;
use crate::models::error::AppError;
use crate::models::notification::NotificationPage;

#[derive(Deserialize)]
pub struct NotificationQuery {
    pub cursor: Option<String>,
}

pub async fn list_notifications(
    user: AuthUser,
    State(state): State<AppState>,
    Query(query): Query<NotificationQuery>,
) -> Result<Json<NotificationPage>, AppError> {
    let page = state
        .notification_service
        .list(&user.user_id, query.cursor.as_deref())
        .await?;
    Ok(Json(page))
}

pub async fn mark_read(
    user: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<StatusCode, AppError> {
    state
        .notification_service
        .mark_read(&user.user_id, &id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn mark_all_read(
    user: AuthUser,
    State(state): State<AppState>,
) -> Result<StatusCode, AppError> {
    state
        .notification_service
        .mark_all_read(&user.user_id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}
