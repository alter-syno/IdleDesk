use chrono::Utc;
use garde::Validate;
use mongodb::bson::oid::ObjectId;
use std::collections::BTreeMap;
use std::sync::Arc;

use crate::models::error::AppError;
use crate::models::widget::{
    CreateWidgetRequest, PublicWidget, PublicWidgetItem, Widget, WidgetDoc,
};
use crate::repositories::agent_repo::AgentRepository;
use crate::repositories::widget_repo::WidgetRepository;
use crate::security::crypto::CryptoService;
use crate::security::token::{generate_widget_token, hash_token};

#[derive(Clone)]
pub struct WidgetService {
    repo: Arc<dyn WidgetRepository>,
    agent_repo: Arc<dyn AgentRepository>,
    crypto: CryptoService,
}

impl WidgetService {
    pub fn new(
        repo: Arc<dyn WidgetRepository>,
        agent_repo: Arc<dyn AgentRepository>,
        crypto: CryptoService,
    ) -> Self {
        Self {
            repo,
            agent_repo,
            crypto,
        }
    }

    pub async fn list(&self, user_id: &str) -> Result<Vec<Widget>, AppError> {
        let docs = self.repo.list_by_user(user_id).await?;
        Ok(docs
            .into_iter()
            .map(|d| Widget {
                id: d.id,
                label: d.label,
                prefix: d.prefix,
                created_at: d.created_at,
                token: None,
            })
            .collect())
    }

    pub async fn create(
        &self,
        user_id: &str,
        req: CreateWidgetRequest,
    ) -> Result<Widget, AppError> {
        if let Err(report) = req.validate() {
            let mut fields = BTreeMap::new();
            for (path, err) in report.iter() {
                fields.insert(path.to_string(), err.to_string());
            }
            return Err(AppError::validation("Invalid widget", fields));
        }

        let raw_token = generate_widget_token();
        let prefix: String = raw_token.chars().take(8).collect();
        let token_hash = hash_token(&raw_token);
        let id = ObjectId::new().to_hex();
        let created_at = Utc::now();

        let doc = WidgetDoc {
            id: id.clone(),
            user_id: user_id.to_string(),
            label: req.label.trim().to_string(),
            prefix: Some(prefix.clone()),
            token_hash,
            created_at,
        };
        self.repo.insert(&doc).await?;

        Ok(Widget {
            id,
            label: doc.label,
            prefix: Some(prefix),
            created_at,
            token: Some(raw_token),
        })
    }

    pub async fn delete(&self, user_id: &str, id: &str) -> Result<(), AppError> {
        let deleted = self.repo.delete(user_id, id).await?;
        if !deleted {
            return Err(AppError::NotFound("Widget not found".to_string()));
        }
        Ok(())
    }

    pub async fn get_public(&self, token: &str) -> Result<PublicWidget, AppError> {
        let token_hash = hash_token(token);
        let widget = self
            .repo
            .find_by_token_hash(&token_hash)
            .await?
            .ok_or_else(|| AppError::NotFound("Widget not found".to_string()))?;

        let agents = self.agent_repo.list_by_user(&widget.user_id).await?;
        let mut items = Vec::new();
        for agent_doc in agents {
            let agent_name = self.crypto.decrypt(&agent_doc.name_enc)?;
            for limit in agent_doc.limits {
                items.push(PublicWidgetItem {
                    agent_name: agent_name.clone(),
                    logo_url: agent_doc.logo_url.clone(),
                    limit_type: limit.limit_type,
                    scope: limit.scope,
                    next_reset_at: limit.next_reset_at,
                    status: limit.status,
                });
            }
        }
        Ok(PublicWidget { items })
    }
}
