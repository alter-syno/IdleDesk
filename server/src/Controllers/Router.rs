use axum::Router;
use axum::extract::DefaultBodyLimit;
use axum::http::{HeaderValue, Method, StatusCode, header};
use axum::middleware;
use axum::routing::{delete, get, post, put};
use std::time::Duration;
use tower_http::cors::CorsLayer;
use tower_http::timeout::TimeoutLayer;
use tower_http::trace::TraceLayer;

use crate::config::app_state::AppState;
use crate::controllers::{
    account_controller, agent_controller, health_controller, internal_controller,
    notification_controller, preferences_controller, preset_controller, public_controller,
    recipient_controller, widget_controller,
};
use crate::middleware::rate_limit::{rate_limit_api, rate_limit_public};

pub fn build_router(state: AppState) -> Router {
    let public_routes = Router::new()
        .route(
            "/public/widgets/{token}",
            get(public_controller::get_public_widget),
        )
        .route("/public/unsubscribe", post(public_controller::unsubscribe))
        .route_layer(middleware::from_fn_with_state(
            state.clone(),
            rate_limit_public,
        ));

    let api_routes = Router::new()
        .route("/health", get(health_controller::health))
        .route("/presets", get(preset_controller::list_presets))
        .route(
            "/agents",
            get(agent_controller::list_agents).post(agent_controller::create_agent),
        )
        .route(
            "/agents/{id}",
            get(agent_controller::get_agent)
                .patch(agent_controller::update_agent)
                .delete(agent_controller::delete_agent),
        )
        .route(
            "/agents/{id}/limits/{limitId}/start",
            post(agent_controller::start_limit),
        )
        .route(
            "/agents/{id}/limits/{limitId}",
            put(agent_controller::update_limit),
        )
        .route(
            "/notifications",
            get(notification_controller::list_notifications),
        )
        .route(
            "/notifications/read-all",
            post(notification_controller::mark_all_read),
        )
        .route(
            "/notifications/{id}/read",
            post(notification_controller::mark_read),
        )
        .route(
            "/preferences",
            get(preferences_controller::get_preferences)
                .put(preferences_controller::put_preferences),
        )
        .route("/recipient", put(recipient_controller::put_recipient))
        .route(
            "/widgets",
            get(widget_controller::list_widgets).post(widget_controller::create_widget),
        )
        .route("/widgets/{id}", delete(widget_controller::delete_widget))
        .route("/account", delete(account_controller::delete_account))
        .route("/internal/tick", post(internal_controller::tick))
        .route_layer(middleware::from_fn_with_state(
            state.clone(),
            rate_limit_api,
        ));

    let allowed_origin = state
        .config
        .allowed_origin
        .parse::<HeaderValue>()
        .unwrap_or_else(|_| HeaderValue::from_static("http://localhost:3000"));

    let cors = CorsLayer::new()
        .allow_origin(allowed_origin)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE]);

    Router::new()
        .nest("/v1", public_routes.merge(api_routes))
        .layer(DefaultBodyLimit::max(64 * 1024))
        .layer(TimeoutLayer::with_status_code(
            StatusCode::REQUEST_TIMEOUT,
            Duration::from_secs(30),
        ))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
