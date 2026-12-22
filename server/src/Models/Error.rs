use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use serde::Serialize;
use std::collections::BTreeMap;
use thiserror::Error;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiErrorBody {
    pub code: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fields: Option<BTreeMap<String, String>>,
}

#[derive(Debug, Serialize)]
pub struct ApiError {
    pub error: ApiErrorBody,
}

#[derive(Debug, Error)]
pub enum AppError {
    #[error("validation failed")]
    Validation {
        message: String,
        fields: Option<BTreeMap<String, String>>,
    },
    #[error("bad request")]
    BadRequest(String),
    #[error("unauthorized")]
    Unauthorized(String),
    #[error("not found")]
    NotFound(String),
    #[error("conflict")]
    Conflict(String),
    #[error("rate limited")]
    RateLimited,
    #[error("internal error")]
    Internal,
}

impl AppError {
    pub fn validation(message: impl Into<String>, fields: BTreeMap<String, String>) -> Self {
        Self::Validation {
            message: message.into(),
            fields: if fields.is_empty() {
                None
            } else {
                Some(fields)
            },
        }
    }

    pub fn status_and_body(&self) -> (StatusCode, ApiError) {
        match self {
            Self::Validation { message, fields } => (
                StatusCode::BAD_REQUEST,
                ApiError {
                    error: ApiErrorBody {
                        code: "VALIDATION_ERROR".to_string(),
                        message: message.clone(),
                        fields: fields.clone(),
                    },
                },
            ),
            Self::BadRequest(message) => (
                StatusCode::BAD_REQUEST,
                ApiError {
                    error: ApiErrorBody {
                        code: "BAD_REQUEST".to_string(),
                        message: message.clone(),
                        fields: None,
                    },
                },
            ),
            Self::Unauthorized(message) => (
                StatusCode::UNAUTHORIZED,
                ApiError {
                    error: ApiErrorBody {
                        code: "UNAUTHORIZED".to_string(),
                        message: message.clone(),
                        fields: None,
                    },
                },
            ),
            Self::NotFound(message) => (
                StatusCode::NOT_FOUND,
                ApiError {
                    error: ApiErrorBody {
                        code: "NOT_FOUND".to_string(),
                        message: message.clone(),
                        fields: None,
                    },
                },
            ),
            Self::Conflict(message) => (
                StatusCode::CONFLICT,
                ApiError {
                    error: ApiErrorBody {
                        code: "CONFLICT".to_string(),
                        message: message.clone(),
                        fields: None,
                    },
                },
            ),
            Self::RateLimited => (
                StatusCode::TOO_MANY_REQUESTS,
                ApiError {
                    error: ApiErrorBody {
                        code: "RATE_LIMITED".to_string(),
                        message: "Too many requests".to_string(),
                        fields: None,
                    },
                },
            ),
            Self::Internal => (
                StatusCode::INTERNAL_SERVER_ERROR,
                ApiError {
                    error: ApiErrorBody {
                        code: "INTERNAL_ERROR".to_string(),
                        message: "An unexpected error occurred".to_string(),
                        fields: None,
                    },
                },
            ),
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, body) = self.status_and_body();
        (status, Json(body)).into_response()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn internal_error_never_exposes_details() {
        let err = AppError::Internal;
        let (status, body) = err.status_and_body();
        assert_eq!(status, StatusCode::INTERNAL_SERVER_ERROR);
        assert_eq!(body.error.code, "INTERNAL_ERROR");
        assert_eq!(body.error.message, "An unexpected error occurred");
        assert!(body.error.fields.is_none());
    }

    #[test]
    fn validation_error_includes_fields() {
        let mut fields = BTreeMap::new();
        fields.insert("name".to_string(), "must be 1-60 characters".to_string());
        let err = AppError::validation("Invalid input", fields);
        let (status, body) = err.status_and_body();
        assert_eq!(status, StatusCode::BAD_REQUEST);
        assert_eq!(body.error.code, "VALIDATION_ERROR");
        assert_eq!(
            body.error.fields.unwrap().get("name").unwrap(),
            "must be 1-60 characters"
        );
    }
}
