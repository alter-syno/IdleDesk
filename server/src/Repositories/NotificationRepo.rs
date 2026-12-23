use async_trait::async_trait;
use chrono::{DateTime, Utc};
use futures_util::TryStreamExt;
use mongodb::bson::doc;
use mongodb::{Collection, Database};

use crate::models::error::AppError;
use crate::models::notification::{Notification, NotificationDoc, NotificationPage};

#[async_trait]
pub trait NotificationRepository: Send + Sync {
    async fn list(
        &self,
        user_id: &str,
        cursor: Option<&str>,
        limit: i64,
    ) -> Result<NotificationPage, AppError>;
    async fn insert(&self, doc: &NotificationDoc) -> Result<(), AppError>;
    async fn mark_read(
        &self,
        user_id: &str,
        id: &str,
        read_at: DateTime<Utc>,
    ) -> Result<bool, AppError>;
    async fn mark_all_read(&self, user_id: &str, read_at: DateTime<Utc>) -> Result<u64, AppError>;
    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError>;
}

pub struct MongoNotificationRepository {
    col: Collection<NotificationDoc>,
}

impl MongoNotificationRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("notifications"),
        }
    }
}

#[async_trait]
impl NotificationRepository for MongoNotificationRepository {
    async fn list(
        &self,
        user_id: &str,
        cursor: Option<&str>,
        limit: i64,
    ) -> Result<NotificationPage, AppError> {
        let mut filter = doc! { "userId": user_id };
        if let Some(c) = cursor {
            let parsed = DateTime::parse_from_rfc3339(c)
                .map_err(|_| AppError::BadRequest("Invalid cursor".to_string()))?
                .with_timezone(&Utc);
            filter.insert(
                "createdAt",
                doc! { "$lt": mongodb::bson::DateTime::from_chrono(parsed) },
            );
        }

        let db_cursor = self
            .col
            .find(filter)
            .sort(doc! { "createdAt": -1 })
            .limit(limit + 1)
            .await
            .map_err(|_| AppError::Internal)?;
        let mut docs: Vec<NotificationDoc> = db_cursor
            .try_collect()
            .await
            .map_err(|_| AppError::Internal)?;

        let has_more = docs.len() as i64 > limit;
        if has_more {
            docs.truncate(limit as usize);
        }
        let next_cursor = if has_more {
            docs.last().map(|d| d.created_at.to_rfc3339())
        } else {
            None
        };

        let items = docs
            .into_iter()
            .map(|d| Notification {
                id: d.id,
                agent_id: d.agent_id,
                limit_id: d.limit_id,
                limit_type: d.limit_type,
                kind: d.kind,
                message: d.message,
                created_at: d.created_at,
                read_at: d.read_at,
            })
            .collect();

        Ok(NotificationPage { items, next_cursor })
    }

    async fn insert(&self, doc: &NotificationDoc) -> Result<(), AppError> {
        let _ = self
            .col
            .update_one(doc! { "_id": &doc.id }, doc! { "$setOnInsert": mongodb::bson::to_bson(doc).map_err(|_| AppError::Internal)? })
            .upsert(true)
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }

    async fn mark_read(
        &self,
        user_id: &str,
        id: &str,
        read_at: DateTime<Utc>,
    ) -> Result<bool, AppError> {
        let res = self
            .col
            .update_one(
                doc! { "_id": id, "userId": user_id },
                doc! { "$set": { "readAt": mongodb::bson::DateTime::from_chrono(read_at) } },
            )
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(res.matched_count > 0)
    }

    async fn mark_all_read(&self, user_id: &str, read_at: DateTime<Utc>) -> Result<u64, AppError> {
        let res = self
            .col
            .update_many(
                doc! { "userId": user_id, "readAt": null },
                doc! { "$set": { "readAt": mongodb::bson::DateTime::from_chrono(read_at) } },
            )
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(res.modified_count)
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.col
            .delete_many(doc! { "userId": user_id })
            .await
            .map_err(|_| AppError::Internal)?;
        Ok(())
    }
}
