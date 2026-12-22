use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;

use crate::config::app_state::AppState;
use crate::models::agent::{
    Agent, CreateAgentRequest, StartLimitRequest, UpdateAgentRequest, UpdateLimitRequest,
};
use crate::models::auth::AuthUser;
use crate::models::error::AppError;

pub async fn list_agents(
    user: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<Agent>>, AppError> {
    let agents = state.agent_service.list(&user.user_id).await?;
    Ok(Json(agents))
}

pub async fn create_agent(
    user: AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreateAgentRequest>,
) -> Result<(StatusCode, Json<Agent>), AppError> {
    let agent = state.agent_service.create(&user.user_id, req).await?;
    Ok((StatusCode::CREATED, Json(agent)))
}

pub async fn get_agent(
    user: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<Agent>, AppError> {
    let agent = state.agent_service.get(&user.user_id, &id).await?;
    Ok(Json(agent))
}

pub async fn update_agent(
    user: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(req): Json<UpdateAgentRequest>,
) -> Result<Json<Agent>, AppError> {
    let agent = state.agent_service.update(&user.user_id, &id, req).await?;
    Ok(Json(agent))
}

pub async fn delete_agent(
    user: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<StatusCode, AppError> {
    state.agent_service.delete(&user.user_id, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn start_limit(
    user: AuthUser,
    State(state): State<AppState>,
    Path((id, limit_id)): Path<(String, String)>,
    body: Option<Json<StartLimitRequest>>,
) -> Result<Json<Agent>, AppError> {
    let req = body
        .map(|b| b.0)
        .unwrap_or(StartLimitRequest { started_at: None });
    let agent = state
        .agent_service
        .start_limit(&user.user_id, &id, &limit_id, req)
        .await?;
    Ok(Json(agent))
}

pub async fn update_limit(
    user: AuthUser,
    State(state): State<AppState>,
    Path((id, limit_id)): Path<(String, String)>,
    Json(req): Json<UpdateLimitRequest>,
) -> Result<Json<Agent>, AppError> {
    let agent = state
        .agent_service
        .update_limit(&user.user_id, &id, &limit_id, req)
        .await?;
    Ok(Json(agent))
}
