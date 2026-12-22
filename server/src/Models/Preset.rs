use crate::models::agent::{Anchor, LimitType};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PresetLimit {
    #[serde(rename = "type")]
    pub limit_type: LimitType,
    pub scope: String,
    pub anchor: Anchor,
    pub window_minutes: Option<u32>,
    pub optional: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PresetPlan {
    pub key: String,
    pub label: String,
    pub limits: Vec<PresetLimit>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Preset {
    pub key: String,
    pub label: String,
    pub logo_url: Option<String>,
    pub plans: Vec<PresetPlan>,
}
