use chrono::{DateTime, Utc};
use garde::Validate;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum LimitType {
    FiveHour,
    Weekly,
    Monthly,
}

impl LimitType {
    pub fn label(self) -> &'static str {
        match self {
            Self::FiveHour => "5-hour",
            Self::Weekly => "Weekly",
            Self::Monthly => "Monthly",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Anchor {
    Fixed,
    FirstUse,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Status {
    Cooling,
    Ready,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Limit {
    pub id: String,
    #[serde(rename = "type")]
    pub limit_type: LimitType,
    pub scope: String,
    pub anchor: Anchor,
    pub window_minutes: Option<u32>,
    pub next_reset_at: Option<DateTime<Utc>>,
    pub status: Status,
    pub alerts_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Agent {
    pub id: String,
    pub name: String,
    pub preset_key: String,
    pub plan: String,
    pub logo_url: Option<String>,
    pub purchase_date: String,
    pub limits: Vec<Limit>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentDoc {
    #[serde(rename = "_id")]
    pub id: String,
    pub user_id: String,
    pub name_enc: String,
    pub preset_key: String,
    pub plan_enc: String,
    pub logo_url: Option<String>,
    pub purchase_date_enc: String,
    pub limits: Vec<Limit>,
}

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CreateLimitInput {
    #[garde(skip)]
    #[serde(rename = "type")]
    pub limit_type: LimitType,
    #[garde(length(max = 60))]
    pub scope: String,
    #[garde(skip)]
    pub next_reset_at: Option<DateTime<Utc>>,
    #[garde(skip)]
    pub anchor: Option<Anchor>,
    #[garde(skip)]
    pub window_minutes: Option<u32>,
    #[garde(skip)]
    pub alerts_enabled: Option<bool>,
}

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CreateAgentRequest {
    #[garde(length(min = 1, max = 60))]
    pub name: String,
    #[garde(length(min = 1, max = 60))]
    pub preset_key: String,
    #[garde(length(min = 1, max = 60))]
    pub plan: String,
    #[garde(length(max = 500))]
    pub logo_url: Option<String>,
    #[garde(length(min = 1, max = 40))]
    pub purchase_date: String,
    #[garde(length(max = 6), dive)]
    pub limits: Vec<CreateLimitInput>,
}

#[derive(Debug, Clone, Deserialize, Validate)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UpdateAgentRequest {
    #[garde(length(min = 1, max = 60))]
    pub name: Option<String>,
    #[garde(length(min = 1, max = 60))]
    pub preset_key: Option<String>,
    #[garde(length(min = 1, max = 60))]
    pub plan: Option<String>,
    #[garde(length(max = 500))]
    pub logo_url: Option<Option<String>>,
    #[garde(length(min = 1, max = 40))]
    pub purchase_date: Option<String>,
    #[garde(length(max = 6), dive)]
    pub limits: Option<Vec<CreateLimitInput>>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct StartLimitRequest {
    pub started_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct UpdateLimitRequest {
    pub next_reset_at: Option<DateTime<Utc>>,
    pub alerts_enabled: bool,
}
