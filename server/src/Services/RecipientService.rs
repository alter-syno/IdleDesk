use garde::Validate;
use std::collections::BTreeMap;
use std::sync::Arc;

use crate::models::error::AppError;
use crate::models::recipient::{PutRecipientRequest, Recipient, RecipientDoc};
use crate::repositories::recipient_repo::RecipientRepository;
use crate::security::crypto::CryptoService;

#[derive(Clone)]
pub struct RecipientService {
    repo: Arc<dyn RecipientRepository>,
    crypto: CryptoService,
}

impl RecipientService {
    pub fn new(repo: Arc<dyn RecipientRepository>, crypto: CryptoService) -> Self {
        Self { repo, crypto }
    }

    pub async fn put(&self, user_id: &str, req: PutRecipientRequest) -> Result<(), AppError> {
        if let Err(report) = req.validate() {
            let mut fields = BTreeMap::new();
            for (path, err) in report.iter() {
                fields.insert(path.to_string(), err.to_string());
            }
            return Err(AppError::validation("Invalid recipient", fields));
        }

        let doc = RecipientDoc {
            user_id: user_id.to_string(),
            user_id_field: user_id.to_string(),
            email_enc: self.crypto.encrypt(req.email.trim())?,
            display_name_enc: self.crypto.encrypt(req.display_name.trim())?,
        };
        self.repo.upsert(&doc).await
    }

    pub async fn get_decrypted(&self, user_id: &str) -> Result<Option<Recipient>, AppError> {
        let Some(doc) = self.repo.get(user_id).await? else {
            return Ok(None);
        };
        Ok(Some(Recipient {
            user_id: doc.user_id,
            email: self.crypto.decrypt(&doc.email_enc)?,
            display_name: self.crypto.decrypt(&doc.display_name_enc)?,
        }))
    }
}
