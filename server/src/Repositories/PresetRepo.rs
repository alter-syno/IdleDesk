use async_trait::async_trait;
use futures_util::TryStreamExt;
use mongodb::bson::doc;
use mongodb::{Collection, Database};

use crate::models::error::AppError;
use crate::models::preset::Preset;

#[async_trait]
pub trait PresetRepository: Send + Sync {
    async fn list_all(&self) -> Result<Vec<Preset>, AppError>;
    async fn find_by_key(&self, key: &str) -> Result<Option<Preset>, AppError>;
}

pub struct MongoPresetRepository {
    col: Collection<Preset>,
}

impl MongoPresetRepository {
    pub fn new(db: &Database) -> Self {
        Self {
            col: db.collection("presets"),
        }
    }
}

#[async_trait]
impl PresetRepository for MongoPresetRepository {
    async fn list_all(&self) -> Result<Vec<Preset>, AppError> {
        let cursor = self
            .col
            .find(doc! {})
            .await
            .map_err(|_| AppError::Internal)?;
        cursor.try_collect().await.map_err(|_| AppError::Internal)
    }

    async fn find_by_key(&self, key: &str) -> Result<Option<Preset>, AppError> {
        self.col
            .find_one(doc! { "key": key })
            .await
            .map_err(|_| AppError::Internal)
    }
}
