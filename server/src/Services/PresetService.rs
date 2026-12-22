use std::sync::Arc;

use crate::models::error::AppError;
use crate::models::preset::Preset;
use crate::repositories::preset_repo::PresetRepository;

#[derive(Clone)]
pub struct PresetService {
    repo: Arc<dyn PresetRepository>,
}

impl PresetService {
    pub fn new(repo: Arc<dyn PresetRepository>) -> Self {
        Self { repo }
    }

    pub async fn list_all(&self) -> Result<Vec<Preset>, AppError> {
        self.repo.list_all().await
    }
}
