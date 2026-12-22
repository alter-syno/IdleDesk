use async_trait::async_trait;
use mongodb::bson::doc;
use mongodb::options::ReplaceOptions;
use mongodb::{Collection, Database};

use crate::models::error::AppError;
use crate::models::recipient::RecipientDoc;

#[async_trait]
pub trait RecipientRepository: Send + Sync {
    async fn get(&self, user_id: &str) -> Result<Option<RecipientDoc>, AppError>;
    async fn upsert(&self, doc: &RecipientDoc) -> Result<(), AppError>;
    async fn delete_by_user(&self, user_id: &str) -> Result<(), AppError>;
}

pub struct MongoRecipientRepository {
    col: Collection<RecipientDoc>,
}

impl MongoRecipientRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("recipients"),
        }
    }
}

#[async_trait]
impl RecipientRepository for MongoRecipientRepository {
    async fn get(&self, user_id: &str) -> Result<Option<RecipientDoc>, AppError> {
        self.col
            .find_one(doc! { "_id": user_id, "userIdField": user_id })
            .await
            .map_err(|_| AppError::Internal)
    }

    async fn upsert(&self, doc: &RecipientDoc) -> Result<(), AppError> {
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

    async fn delete_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .delete_one(doc! { "_id": user_id, "userIdField": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }
}
