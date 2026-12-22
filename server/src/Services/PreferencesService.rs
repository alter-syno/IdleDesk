use chrono_tz::Tz;
use garde::Validate;
use std::collections::BTreeMap;
use std::sync::Arc;

use crate::models::error::AppError;
use crate::models::preferences::{Preferences, PreferencesDoc, QuietHours};
use crate::repositories::preferences_repo::PreferencesRepository;

#[derive(Clone)]
pub struct PreferencesService {
    repo: Arc<dyn PreferencesRepository>,
}

impl PreferencesService {
    pub fn new(repo: Arc<dyn PreferencesRepository>) -> Self {
        Self { repo }
    }

    pub async fn get(&self, user_id: &str) -> Result<Preferences, AppError> {
        let Some(doc) = self.repo.get(user_id).await? else {
            return Ok(Preferences::default());
        };
        Ok(Preferences {
            timezone: doc.timezone,
            email_enabled: doc.email_enabled,
            in_app_enabled: doc.in_app_enabled,
            soon_minutes: doc.soon_minutes,
            quiet_hours: doc.quiet_hours,
        })
    }

    pub async fn put(&self, user_id: &str, prefs: Preferences) -> Result<Preferences, AppError> {
        if let Err(report) = prefs.validate() {
            let mut fields = BTreeMap::new();
            for (path, err) in report.iter() {
                fields.insert(path.to_string(), err.to_string());
            }
            return Err(AppError::validation("Invalid preferences", fields));
        }

        if prefs.timezone.parse::<Tz>().is_err() {
            let mut fields = BTreeMap::new();
            fields.insert(
                "timezone".to_string(),
                "must be a valid IANA timezone".to_string(),
            );
            return Err(AppError::validation("Invalid preferences", fields));
        }

        if let Some(qh) = &prefs.quiet_hours {
            validate_quiet_hours(qh)?;
        }

        let doc = PreferencesDoc {
            user_id: user_id.to_string(),
            user_id_field: user_id.to_string(),
            timezone: prefs.timezone.clone(),
            email_enabled: prefs.email_enabled,
            in_app_enabled: prefs.in_app_enabled,
            soon_minutes: prefs.soon_minutes.clone(),
            quiet_hours: prefs.quiet_hours.clone(),
        };
        self.repo.upsert(&doc).await?;
        Ok(prefs)
    }
}

fn validate_quiet_hours(qh: &QuietHours) -> Result<(), AppError> {
    if !is_valid_hhmm(&qh.start) || !is_valid_hhmm(&qh.end) {
        let mut fields = BTreeMap::new();
        fields.insert(
            "quietHours".to_string(),
            "start and end must be HH:MM".to_string(),
        );
        return Err(AppError::validation("Invalid quietHours", fields));
    }
    Ok(())
}

fn is_valid_hhmm(value: &str) -> bool {
    let mut parts = value.split(':');
    let (Some(h), Some(m), None) = (parts.next(), parts.next(), parts.next()) else {
        return false;
    };
    let Ok(hour) = h.parse::<u8>() else {
        return false;
    };
    let Ok(minute) = m.parse::<u8>() else {
        return false;
    };
    hour < 24 && minute < 60
}
