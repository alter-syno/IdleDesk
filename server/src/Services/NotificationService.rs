use chrono::Utc;
use std::sync::Arc;

use crate::models::error::AppError;
use crate::models::notification::NotificationPage;
use crate::repositories::notification_repo::NotificationRepository;

#[derive(Clone)]
pub struct NotificationService {
    repo: Arc<dyn NotificationRepository>,
}

impl NotificationService {
    pub fn new(repo: Arc<dyn NotificationRepository>) -> Self {
        Self { repo }
    }

    pub async fn list(
        &self,
        user_id: &str,
        cursor: Option<&str>,
    ) -> Result<NotificationPage, AppError> {
        self.repo.list(user_id, cursor, 30).await
    }

    pub async fn mark_read(&self, user_id: &str, id: &str) -> Result<(), AppError> {
        let updated = self.repo.mark_read(user_id, id, Utc::now()).await?;
        if !updated {
            return Err(AppError::NotFound("Notification not found".to_string()));
        }
        Ok(())
    }

    pub async fn mark_all_read(&self, user_id: &str) -> Result<u64, AppError> {
        self.repo.mark_all_read(user_id, Utc::now()).await
    }
}
