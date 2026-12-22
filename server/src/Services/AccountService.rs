use chrono::Utc;
use std::sync::Arc;

use crate::models::error::AppError;
use crate::repositories::agent_repo::AgentRepository;
use crate::repositories::delivery_repo::DeliveryRepository;
use crate::repositories::notification_repo::NotificationRepository;
use crate::repositories::preferences_repo::PreferencesRepository;
use crate::repositories::recipient_repo::RecipientRepository;
use crate::repositories::widget_repo::WidgetRepository;
use crate::security::token::verify_unsubscribe_token;

#[derive(Clone)]
pub struct AccountService {
    agents: Arc<dyn AgentRepository>,
    preferences: Arc<dyn PreferencesRepository>,
    recipients: Arc<dyn RecipientRepository>,
    notifications: Arc<dyn NotificationRepository>,
    widgets: Arc<dyn WidgetRepository>,
    deliveries: Arc<dyn DeliveryRepository>,
    token_secret: String,
}

impl AccountService {
    pub fn new(
        agents: Arc<dyn AgentRepository>,
        preferences: Arc<dyn PreferencesRepository>,
        recipients: Arc<dyn RecipientRepository>,
        notifications: Arc<dyn NotificationRepository>,
        widgets: Arc<dyn WidgetRepository>,
        deliveries: Arc<dyn DeliveryRepository>,
        token_secret: String,
    ) -> Self {
        Self {
            agents,
            preferences,
            recipients,
            notifications,
            widgets,
            deliveries,
            token_secret,
        }
    }

    pub async fn delete_account(&self, user_id: &str) -> Result<(), AppError> {
        self.agents.delete_all_by_user(user_id).await?;
        self.preferences.delete_by_user(user_id).await?;
        self.recipients.delete_by_user(user_id).await?;
        self.notifications.delete_all_by_user(user_id).await?;
        self.widgets.delete_all_by_user(user_id).await?;
        self.deliveries.delete_all_by_user(user_id).await?;
        Ok(())
    }

    pub async fn unsubscribe(&self, token: &str) -> Result<(), AppError> {
        let user_id = verify_unsubscribe_token(&self.token_secret, token, Utc::now().timestamp())?;
        self.preferences.disable_email(&user_id).await?;
        Ok(())
    }
}
