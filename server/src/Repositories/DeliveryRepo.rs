use async_trait::async_trait;
use chrono::{DateTime, Utc};
use mongodb::bson::doc;
use mongodb::error::{ErrorKind, WriteFailure};
use mongodb::{Collection, Database};

use crate::models::delivery::{DeliveryDoc, DeliveryStatus};
use crate::models::error::AppError;

#[async_trait]
pub trait DeliveryRepository: Send + Sync {
    async fn try_claim(&self, doc: &DeliveryDoc) -> Result<bool, AppError>;
    async fn update_status(
        &self,
        key: &str,
        status: DeliveryStatus,
        attempts: u32,
    ) -> Result<(), AppError>;
    async fn count_sent_today(&self, user_id: &str, since: DateTime<Utc>) -> Result<u32, AppError>;
    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError>;
}

pub struct MongoDeliveryRepository {
    col: Collection<DeliveryDoc>,
}

impl MongoDeliveryRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("deliveries"),
        }
    }
}

#[async_trait]
impl DeliveryRepository for MongoDeliveryRepository {
    async fn try_claim(&self, doc: &DeliveryDoc) -> Result<bool, AppError> {
        match self.col.insert_one(doc).await {
            Ok(_) => Ok(true),
            Err(err) => {
                if let ErrorKind::Write(WriteFailure::WriteError(write_err)) = err.kind.as_ref()
                    && write_err.code == 11000
                {
                    return Ok(false);
                }
                Err(AppError::Internal)
            }
        }
    }

    async fn update_status(
        &self,
        key: &str,
        status: DeliveryStatus,
        attempts: u32,
    ) -> Result<(), AppError> {
        let status_str = match status {
            DeliveryStatus::Claimed => "CLAIMED",
            DeliveryStatus::Sent => "SENT",
            DeliveryStatus::Skipped => "SKIPPED",
        };
        self.col
            .update_one(
                doc! { "key": key },
                doc! { "$set": { "status": status_str, "attempts": attempts } },
            )
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn count_sent_today(&self, user_id: &str, since: DateTime<Utc>) -> Result<u32, AppError> {
        let count = self
            .col
            .count_documents(doc! {
                "userId": user_id,
                "status": "SENT",
                "claimedAt": { "$gte": mongodb::bson::DateTime::from_chrono(since) }
            })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(u32::try_from(count).unwrap_or(u32::MAX))
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .delete_many(doc! { "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }
}
