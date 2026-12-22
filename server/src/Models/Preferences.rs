use garde::Validate;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

use crate::models::agent::LimitType;

#[derive(Debug, Clone, Serialize, Deserialize, Validate)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct QuietHours {
    #[garde(length(min = 5, max = 5))]
    pub start: String,
    #[garde(length(min = 5, max = 5))]
    pub end: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Validate)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Preferences {
    #[garde(length(min = 1, max = 64))]
    pub timezone: String,
    #[garde(skip)]
    pub email_enabled: bool,
    #[garde(skip)]
    pub in_app_enabled: bool,
    #[garde(skip)]
    pub soon_minutes: HashMap<LimitType, u32>,
    #[garde(dive)]
    pub quiet_hours: Option<QuietHours>,
}

impl Default for Preferences {
    fn default() -> Self {
        let mut soon_minutes = HashMap::new();
        soon_minutes.insert(LimitType::FiveHour, 30);
        soon_minutes.insert(LimitType::Weekly, 1440);
        soon_minutes.insert(LimitType::Monthly, 1440);
        Self {
            timezone: "UTC".to_string(),
            email_enabled: true,
            in_app_enabled: true,
            soon_minutes,
            quiet_hours: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PreferencesDoc {
    #[serde(rename = "_id")]
    pub user_id: String,
    pub user_id_field: String,
    pub timezone: String,
    pub email_enabled: bool,
    pub in_app_enabled: bool,
    pub soon_minutes: HashMap<LimitType, u32>,
    pub quiet_hours: Option<QuietHours>,
}
