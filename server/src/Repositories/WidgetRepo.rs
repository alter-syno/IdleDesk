use async_trait::async_trait;
use futures_util::TryStreamExt;
use mongodb::bson::doc;
use mongodb::{Collection, Database};

use crate::models::error::AppError;
use crate::models::widget::WidgetDoc;

#[async_trait]
pub trait WidgetRepository: Send + Sync {
    async fn list_by_user(&self, user_id: &str) -> Result<Vec<WidgetDoc>, AppError>;
    async fn insert(&self, doc: &WidgetDoc) -> Result<(), AppError>;
    async fn delete(&self, user_id: &str, id: &str) -> Result<bool, AppError>;
    async fn find_by_token_hash(&self, token_hash: &str) -> Result<Option<WidgetDoc>, AppError>;
    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError>;
}

pub struct MongoWidgetRepository {
    col: Collection<WidgetDoc>,
}

impl MongoWidgetRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("widgetTokens"),
        }
    }
}

#[async_trait]
impl WidgetRepository for MongoWidgetRepository {
    async fn list_by_user(&self, user_id: &str) -> Result<Vec<WidgetDoc>, AppError> {
        let cursor = self
            .col
            .find(doc! { "userId": user_id })
            .sort(doc! { "createdAt": -1 })
            .await
            .map_err(|_| AppError::Internal)?;
        cursor.try_collect().await.map_err(|_| AppError::Internal)
    }

    async fn insert(&self, doc: &WidgetDoc) -> Result<(), AppError> {
        self.col
            .insert_one(doc)
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn delete(&self, user_id: &str, id: &str) -> Result<bool, AppError> {
        let res = self
            .col
            .delete_one(doc! { "_id": id, "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(res.deleted_count > 0)
    }

    async fn find_by_token_hash(&self, token_hash: &str) -> Result<Option<WidgetDoc>, AppError> {
        self.col
            .find_one(doc! { "tokenHash": token_hash })
            .await
            .map_err(|_| AppError::Internal)
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .delete_many(doc! { "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }
}
