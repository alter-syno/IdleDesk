use async_trait::async_trait;
use chrono::{DateTime, Utc};
use futures_util::TryStreamExt;
use mongodb::bson::doc;
use mongodb::{Collection, Database};

use crate::models::agent::AgentDoc;
use crate::models::error::AppError;

#[async_trait]
pub trait AgentRepository: Send + Sync {
    async fn list_by_user(&self, user_id: &str) -> Result<Vec<AgentDoc>, AppError>;
    async fn count_by_user(&self, user_id: &str) -> Result<u64, AppError>;
    async fn find_by_id(&self, user_id: &str, id: &str) -> Result<Option<AgentDoc>, AppError>;
    async fn insert(&self, doc: &AgentDoc) -> Result<(), AppError>;
    async fn update(&self, user_id: &str, doc: &AgentDoc) -> Result<bool, AppError>;
    async fn delete(&self, user_id: &str, id: &str) -> Result<bool, AppError>;
    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError>;
    async fn list_due_for_tick(&self, horizon: DateTime<Utc>) -> Result<Vec<AgentDoc>, AppError>;
}

pub struct MongoAgentRepository {
    col: Collection<AgentDoc>,
}

impl MongoAgentRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("agents"),
        }
    }
}

#[async_trait]
impl AgentRepository for MongoAgentRepository {
    async fn list_by_user(&self, user_id: &str) -> Result<Vec<AgentDoc>, AppError> {
        let cursor = self
            .col
            .find(doc! { "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        cursor.try_collect().await.map_err(|_| AppError::Internal)
    }

    async fn count_by_user(&self, user_id: &str) -> Result<u64, AppError> {
        self.col
            .count_documents(doc! { "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)
    }

    async fn find_by_id(&self, user_id: &str, id: &str) -> Result<Option<AgentDoc>, AppError> {
        self.col
            .find_one(doc! { "_id": id, "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)
    }

    async fn insert(&self, doc: &AgentDoc) -> Result<(), AppError> {
        self.col
            .insert_one(doc)
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn update(&self, user_id: &str, doc: &AgentDoc) -> Result<bool, AppError> {
        let res = self
            .col
            .replace_one(doc! { "_id": &doc.id, "userId": user_id }, doc)
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(res.matched_count > 0)
    }

    async fn delete(&self, user_id: &str, id: &str) -> Result<bool, AppError> {
        let res = self
            .col
            .delete_one(doc! { "_id": id, "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(res.deleted_count > 0)
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .delete_many(doc! { "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn list_due_for_tick(&self, horizon: DateTime<Utc>) -> Result<Vec<AgentDoc>, AppError> {
        let bson_horizon = mongodb::bson::DateTime::from_chrono(horizon);
        let cursor = self
            .col
            .find(doc! {
                "limits": {
                    "$elemMatch": {
                        "status": "COOLING",
                        "nextResetAt": { "$lte": bson_horizon }
                    }
                }
            })
            .await
            .map_err(|_| AppError::Internal)?;
        cursor.try_collect().await.map_err(|_| AppError::Internal)
    }
}
