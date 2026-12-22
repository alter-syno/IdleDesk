use chrono::Utc;
use garde::Validate;
use mongodb::bson::oid::ObjectId;
use std::collections::BTreeMap;
use std::sync::Arc;

use crate::models::agent::{
    Agent, AgentDoc, Anchor, CreateAgentRequest, CreateLimitInput, Limit, LimitType,
    StartLimitRequest, Status, UpdateAgentRequest, UpdateLimitRequest,
};
use crate::models::error::AppError;
use crate::models::preset::Preset;
use crate::repositories::agent_repo::AgentRepository;
use crate::repositories::preset_repo::PresetRepository;
use crate::security::crypto::CryptoService;
use crate::services::limit_state::start_five_hour;

const MAX_AGENTS_PER_USER: u64 = 30;

#[derive(Clone)]
pub struct AgentService {
    repo: Arc<dyn AgentRepository>,
    preset_repo: Arc<dyn PresetRepository>,
    crypto: CryptoService,
    cloudinary_host: Option<String>,
}

impl AgentService {
    pub fn new(
        repo: Arc<dyn AgentRepository>,
        preset_repo: Arc<dyn PresetRepository>,
        crypto: CryptoService,
        cloudinary_host: Option<String>,
    ) -> Self {
        Self {
            repo,
            preset_repo,
            crypto,
            cloudinary_host,
        }
    }

    pub async fn list(&self, user_id: &str) -> Result<Vec<Agent>, AppError> {
        let docs = self.repo.list_by_user(user_id).await?;
        docs.into_iter().map(|d| self.decrypt_agent(d)).collect()
    }

    pub async fn get(&self, user_id: &str, id: &str) -> Result<Agent, AppError> {
        let doc = self
            .repo
            .find_by_id(user_id, id)
            .await?
            .ok_or_else(|| AppError::NotFound("Agent not found".to_string()))?;
        self.decrypt_agent(doc)
    }

    pub async fn create(&self, user_id: &str, req: CreateAgentRequest) -> Result<Agent, AppError> {
        validate_request(&req)?;
        self.validate_logo_url(req.logo_url.as_deref())?;

        let count = self.repo.count_by_user(user_id).await?;
        if count >= MAX_AGENTS_PER_USER {
            return Err(AppError::BadRequest(
                "Maximum of 30 agents allowed".to_string(),
            ));
        }

        let preset = self.preset_repo.find_by_key(&req.preset_key).await?;
        let limits = build_limits(&req.limits, preset.as_ref(), &req.plan);
        let id = ObjectId::new().to_hex();

        let doc = AgentDoc {
            id: id.clone(),
            user_id: user_id.to_string(),
            name_enc: self.crypto.encrypt(req.name.trim())?,
            preset_key: req.preset_key,
            plan_enc: self.crypto.encrypt(req.plan.trim())?,
            logo_url: req.logo_url,
            purchase_date_enc: self.crypto.encrypt(req.purchase_date.trim())?,
            limits,
        };

        self.repo.insert(&doc).await?;
        self.decrypt_agent(doc)
    }

    pub async fn update(
        &self,
        user_id: &str,
        id: &str,
        req: UpdateAgentRequest,
    ) -> Result<Agent, AppError> {
        validate_request(&req)?;
        if let Some(Some(url)) = &req.logo_url {
            self.validate_logo_url(Some(url))?;
        }

        let mut doc = self
            .repo
            .find_by_id(user_id, id)
            .await?
            .ok_or_else(|| AppError::NotFound("Agent not found".to_string()))?;

        if let Some(name) = req.name {
            doc.name_enc = self.crypto.encrypt(name.trim())?;
        }
        if let Some(preset_key) = req.preset_key {
            doc.preset_key = preset_key;
        }
        if let Some(plan) = req.plan {
            doc.plan_enc = self.crypto.encrypt(plan.trim())?;
        }
        if let Some(logo_url) = req.logo_url {
            doc.logo_url = logo_url;
        }
        if let Some(purchase_date) = req.purchase_date {
            doc.purchase_date_enc = self.crypto.encrypt(purchase_date.trim())?;
        }
        if let Some(limit_inputs) = req.limits {
            let preset = self.preset_repo.find_by_key(&doc.preset_key).await?;
            let plan_plain = self.crypto.decrypt(&doc.plan_enc)?;
            doc.limits = build_limits(&limit_inputs, preset.as_ref(), &plan_plain);
        }

        let updated = self.repo.update(user_id, &doc).await?;
        if !updated {
            return Err(AppError::NotFound("Agent not found".to_string()));
        }
        self.decrypt_agent(doc)
    }

    pub async fn delete(&self, user_id: &str, id: &str) -> Result<(), AppError> {
        let deleted = self.repo.delete(user_id, id).await?;
        if !deleted {
            return Err(AppError::NotFound("Agent not found".to_string()));
        }
        Ok(())
    }

    pub async fn start_limit(
        &self,
        user_id: &str,
        agent_id: &str,
        limit_id: &str,
        req: StartLimitRequest,
    ) -> Result<Agent, AppError> {
        let mut doc = self
            .repo
            .find_by_id(user_id, agent_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Agent not found".to_string()))?;

        let now = Utc::now();
        let pos = doc
            .limits
            .iter()
            .position(|l| l.id == limit_id)
            .ok_or_else(|| AppError::NotFound("Limit not found".to_string()))?;

        let updated_limit = start_five_hour(&doc.limits[pos], req.started_at, now)?;
        doc.limits[pos] = updated_limit;

        let saved = self.repo.update(user_id, &doc).await?;
        if !saved {
            return Err(AppError::NotFound("Agent not found".to_string()));
        }
        self.decrypt_agent(doc)
    }

    pub async fn update_limit(
        &self,
        user_id: &str,
        agent_id: &str,
        limit_id: &str,
        req: UpdateLimitRequest,
    ) -> Result<Agent, AppError> {
        let mut doc = self
            .repo
            .find_by_id(user_id, agent_id)
            .await?
            .ok_or_else(|| AppError::NotFound("Agent not found".to_string()))?;

        let now = Utc::now();
        let limit = doc
            .limits
            .iter_mut()
            .find(|l| l.id == limit_id)
            .ok_or_else(|| AppError::NotFound("Limit not found".to_string()))?;

        limit.alerts_enabled = req.alerts_enabled;
        limit.next_reset_at = req.next_reset_at;
        limit.status = match req.next_reset_at {
            Some(dt) if dt > now => Status::Cooling,
            _ => Status::Ready,
        };

        let saved = self.repo.update(user_id, &doc).await?;
        if !saved {
            return Err(AppError::NotFound("Agent not found".to_string()));
        }
        self.decrypt_agent(doc)
    }

    pub fn decrypt_agent(&self, doc: AgentDoc) -> Result<Agent, AppError> {
        Ok(Agent {
            id: doc.id,
            name: self.crypto.decrypt(&doc.name_enc)?,
            preset_key: doc.preset_key,
            plan: self.crypto.decrypt(&doc.plan_enc)?,
            logo_url: doc.logo_url,
            purchase_date: self.crypto.decrypt(&doc.purchase_date_enc)?,
            limits: doc.limits,
        })
    }

    fn validate_logo_url(&self, logo_url: Option<&str>) -> Result<(), AppError> {
        let Some(url) = logo_url else {
            return Ok(());
        };
        let mut fields = BTreeMap::new();
        let Some(expected_host) = &self.cloudinary_host else {
            fields.insert(
                "logoUrl".to_string(),
                "Cloudinary host is not configured".to_string(),
            );
            return Err(AppError::validation("Invalid logoUrl", fields));
        };
        let Some(rest) = url.strip_prefix("https://") else {
            fields.insert(
                "logoUrl".to_string(),
                "must use https:// and configured Cloudinary host".to_string(),
            );
            return Err(AppError::validation("Invalid logoUrl", fields));
        };
        let host = rest.split('/').next().unwrap_or("");
        if host != expected_host {
            fields.insert(
                "logoUrl".to_string(),
                "must match configured Cloudinary host".to_string(),
            );
            return Err(AppError::validation("Invalid logoUrl", fields));
        }
        Ok(())
    }
}

fn validate_request<T: Validate>(req: &T) -> Result<(), AppError>
where
    T::Context: Default,
{
    if let Err(report) = req.validate() {
        let mut fields = BTreeMap::new();
        for (path, err) in report.iter() {
            fields.insert(path.to_string(), err.to_string());
        }
        return Err(AppError::validation("Invalid request payload", fields));
    }
    Ok(())
}

fn build_limits(inputs: &[CreateLimitInput], preset: Option<&Preset>, plan: &str) -> Vec<Limit> {
    let now = Utc::now();
    let plan_limits = preset.and_then(|p| {
        p.plans
            .iter()
            .find(|pl| pl.key == plan || pl.label.eq_ignore_ascii_case(plan))
            .map(|pl| &pl.limits)
    });

    inputs
        .iter()
        .map(|input| {
            let preset_match = plan_limits.and_then(|list| {
                list.iter()
                    .find(|pl| pl.limit_type == input.limit_type && pl.scope == input.scope)
            });

            let anchor = input
                .anchor
                .or_else(|| preset_match.map(|m| m.anchor))
                .unwrap_or(match input.limit_type {
                    LimitType::FiveHour => Anchor::FirstUse,
                    LimitType::Weekly | LimitType::Monthly => Anchor::Fixed,
                });

            let window_minutes = input
                .window_minutes
                .or_else(|| preset_match.and_then(|m| m.window_minutes))
                .or(match input.limit_type {
                    LimitType::FiveHour => Some(300),
                    LimitType::Weekly | LimitType::Monthly => None,
                });

            let status = match input.next_reset_at {
                Some(dt) if dt > now => Status::Cooling,
                _ => Status::Ready,
            };

            Limit {
                id: ObjectId::new().to_hex(),
                limit_type: input.limit_type,
                scope: input.scope.clone(),
                anchor,
                window_minutes,
                next_reset_at: if status == Status::Cooling {
                    input.next_reset_at
                } else {
                    None
                },
                status,
                alerts_enabled: input.alerts_enabled.unwrap_or(true),
            }
        })
        .collect()
}
