use async_trait::async_trait;
use mongodb::bson::doc;
use mongodb::options::ReplaceOptions;
use mongodb::{Collection, Database};

use crate::models::error::AppError;
use crate::models::preferences::PreferencesDoc;

#[async_trait]
pub trait PreferencesRepository: Send + Sync {
    async fn get(&self, user_id: &str) -> Result<Option<PreferencesDoc>, AppError>;
    async fn upsert(&self, doc: &PreferencesDoc) -> Result<(), AppError>;
    async fn disable_email(&self, user_id: &str) -> Result<(), AppError>;
    async fn delete_by_user(&self, user_id: &str) -> Result<(), AppError>;
}

pub struct MongoPreferencesRepository {
    col: Collection<PreferencesDoc>,
}

impl MongoPreferencesRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("preferences"),
        }
    }
}

#[async_trait]
impl PreferencesRepository for MongoPreferencesRepository {
    async fn get(&self, user_id: &str) -> Result<Option<PreferencesDoc>, AppError> {
        self.col
            .find_one(doc! { "_id": user_id, "userIdField": user_id })
            .await
            .map_err(|_| AppError::Internal)
    }

    async fn upsert(&self, doc: &PreferencesDoc) -> Result<(), AppError> {
        self.col
            .replace_one(
                doc! { "_id": &doc.user_id, "userIdField": &doc.user_id },
                doc,
            )
            .with_options(ReplaceOptions::builder().upsert(true).build())
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn disable_email(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .update_one(
                doc! { "_id": user_id, "userIdField": user_id },
                doc! { "$set": { "emailEnabled": false } },
            )
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn delete_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .delete_one(doc! { "_id": user_id, "userIdField": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }
}
