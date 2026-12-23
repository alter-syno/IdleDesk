use chrono::{DateTime, Duration, NaiveTime, TimeZone, Timelike, Utc};
use chrono_tz::Tz;
use mongodb::bson::oid::ObjectId;
use std::collections::HashMap;
use std::sync::Arc;

use crate::config::env::Config;
use crate::mail::brevo::Mailer;
use crate::mail::templates::{AlertEmailItem, format_local_time, render_email_batch};
use crate::models::agent::{LimitType, Status};
use crate::models::delivery::{DeliveryDoc, DeliveryStatus};
use crate::models::error::AppError;
use crate::models::notification::{Kind, NotificationDoc};
use crate::models::preferences::{Preferences, QuietHours};
use crate::repositories::agent_repo::AgentRepository;
use crate::repositories::delivery_repo::DeliveryRepository;
use crate::repositories::notification_repo::NotificationRepository;
use crate::repositories::preferences_repo::PreferencesRepository;
use crate::repositories::recipient_repo::RecipientRepository;
use crate::security::crypto::CryptoService;
use crate::security::token::sign_unsubscribe_token;
use crate::services::limit_state::advance_limit;

#[derive(Clone)]
pub struct SchedulerService {
    config: Config,
    crypto: CryptoService,
    agent_repo: Arc<dyn AgentRepository>,
    prefs_repo: Arc<dyn PreferencesRepository>,
    recipient_repo: Arc<dyn RecipientRepository>,
    notification_repo: Arc<dyn NotificationRepository>,
    delivery_repo: Arc<dyn DeliveryRepository>,
    mailer: Arc<dyn Mailer>,
}

impl SchedulerService {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        config: Config,
        crypto: CryptoService,
        agent_repo: Arc<dyn AgentRepository>,
        prefs_repo: Arc<dyn PreferencesRepository>,
        recipient_repo: Arc<dyn RecipientRepository>,
        notification_repo: Arc<dyn NotificationRepository>,
        delivery_repo: Arc<dyn DeliveryRepository>,
        mailer: Arc<dyn Mailer>,
    ) -> Self {
        Self {
            config,
            crypto,
            agent_repo,
            prefs_repo,
            recipient_repo,
            notification_repo,
            delivery_repo,
            mailer,
        }
    }

    pub async fn run_tick(&self, now: DateTime<Utc>) -> Result<u64, AppError> {
        let horizon = now + Duration::days(2);
        let agents = self.agent_repo.list_due_for_tick(horizon).await?;
        if agents.is_empty() {
            return Ok(0);
        }

        let mut by_user: HashMap<String, Vec<_>> = HashMap::new();
        for agent in agents {
            by_user
                .entry(agent.user_id.clone())
                .or_default()
                .push(agent);
        }

        let mut processed: u64 = 0;

        for (user_id, user_agents) in by_user {
            let prefs = match self.prefs_repo.get(&user_id).await? {
                Some(doc) => Preferences {
                    timezone: doc.timezone,
                    email_enabled: doc.email_enabled,
                    in_app_enabled: doc.in_app_enabled,
                    soon_minutes: doc.soon_minutes,
                    quiet_hours: doc.quiet_hours,
                },
                None => Preferences::default(),
            };
            let tz: Tz = prefs.timezone.parse().unwrap_or(chrono_tz::UTC);
            let mut email_batch: Vec<(String, AlertEmailItem)> = Vec::new();

            for mut agent in user_agents {
                let agent_name = self.crypto.decrypt(&agent.name_enc)?;
                let mut agent_dirty = false;

                for limit in &mut agent.limits {
                    if limit.status != Status::Cooling {
                        continue;
                    }
                    let Some(reset_at) = limit.next_reset_at else {
                        continue;
                    };

                    if reset_at <= now {
                        if limit.alerts_enabled {
                            let key =
                                format!("{}:{}:RESET:{}", agent.id, limit.id, reset_at.timestamp());
                            if self.claim_delivery(&key, &user_id, now).await? {
                                processed += 1;
                                let local_str = format_local_time(Some(reset_at), tz);
                                if prefs.in_app_enabled {
                                    self.insert_notification(
                                        &key,
                                        &user_id,
                                        &agent.id,
                                        &limit.id,
                                        limit.limit_type,
                                        Kind::Reset,
                                        format!(
                                            "{agent_name} {} {} limit reset",
                                            limit.scope,
                                            limit.limit_type.label()
                                        ),
                                        now,
                                    )
                                    .await?;
                                }
                                if prefs.email_enabled {
                                    email_batch.push((
                                        key,
                                        AlertEmailItem {
                                            agent_id: agent.id.clone(),
                                            agent_name: agent_name.clone(),
                                            limit_id: limit.id.clone(),
                                            limit_type: limit.limit_type,
                                            scope: limit.scope.clone(),
                                            kind: Kind::Reset,
                                            reset_at: Some(reset_at),
                                            local_time_str: local_str,
                                        },
                                    ));
                                }
                            }
                        }
                        *limit = advance_limit(limit, now, tz, None);
                        agent_dirty = true;
                        continue;
                    }

                    if !limit.alerts_enabled {
                        continue;
                    }

                    let soon_mins = prefs
                        .soon_minutes
                        .get(&limit.limit_type)
                        .copied()
                        .unwrap_or_else(|| default_soon_minutes(limit.limit_type));

                    if soon_mins > 0 && now >= reset_at - Duration::minutes(i64::from(soon_mins)) {
                        let key =
                            format!("{}:{}:SOON:{}", agent.id, limit.id, reset_at.timestamp());
                        if self.claim_delivery(&key, &user_id, now).await? {
                            processed += 1;
                            let local_str = format_local_time(Some(reset_at), tz);
                            if prefs.in_app_enabled {
                                self.insert_notification(
                                    &key,
                                    &user_id,
                                    &agent.id,
                                    &limit.id,
                                    limit.limit_type,
                                    Kind::Soon,
                                    format!(
                                        "{agent_name} {} {} limit resets soon ({local_str})",
                                        limit.scope,
                                        limit.limit_type.label()
                                    ),
                                    now,
                                )
                                .await?;
                            }
                            if prefs.email_enabled {
                                email_batch.push((
                                    key,
                                    AlertEmailItem {
                                        agent_id: agent.id.clone(),
                                        agent_name: agent_name.clone(),
                                        limit_id: limit.id.clone(),
                                        limit_type: limit.limit_type,
                                        scope: limit.scope.clone(),
                                        kind: Kind::Soon,
                                        reset_at: Some(reset_at),
                                        local_time_str: local_str,
                                    },
                                ));
                            }
                        }
                    }

                    if matches!(limit.limit_type, LimitType::Weekly | LimitType::Monthly) {
                        let local_now = now.with_timezone(&tz);
                        let local_reset = reset_at.with_timezone(&tz);
                        if local_now.date_naive() == local_reset.date_naive()
                            && local_now.hour() >= 8
                        {
                            let key =
                                format!("{}:{}:TODAY:{}", agent.id, limit.id, reset_at.timestamp());
                            if self.claim_delivery(&key, &user_id, now).await? {
                                processed += 1;
                                let local_str = format_local_time(Some(reset_at), tz);
                                if prefs.in_app_enabled {
                                    self.insert_notification(
                                        &key,
                                        &user_id,
                                        &agent.id,
                                        &limit.id,
                                        limit.limit_type,
                                        Kind::Today,
                                        format!(
                                            "{agent_name} {} {} limit resets today ({local_str})",
                                            limit.scope,
                                            limit.limit_type.label()
                                        ),
                                        now,
                                    )
                                    .await?;
                                }
                                if prefs.email_enabled {
                                    email_batch.push((
                                        key,
                                        AlertEmailItem {
                                            agent_id: agent.id.clone(),
                                            agent_name: agent_name.clone(),
                                            limit_id: limit.id.clone(),
                                            limit_type: limit.limit_type,
                                            scope: limit.scope.clone(),
                                            kind: Kind::Today,
                                            reset_at: Some(reset_at),
                                            local_time_str: local_str,
                                        },
                                    ));
                                }
                            }
                        }
                    }
                }

                if agent_dirty {
                    self.agent_repo.update(&user_id, &agent).await?;
                }
            }

            if !email_batch.is_empty() {
                self.dispatch_email_batch(
                    &user_id,
                    tz,
                    prefs.quiet_hours.as_ref(),
                    email_batch,
                    now,
                )
                .await?;
            }
        }

        Ok(processed)
    }

    async fn claim_delivery(
        &self,
        key: &str,
        user_id: &str,
        now: DateTime<Utc>,
    ) -> Result<bool, AppError> {
        let doc = DeliveryDoc {
            id: ObjectId::new().to_hex(),
            key: key.to_string(),
            user_id: user_id.to_string(),
            status: DeliveryStatus::Claimed,
            attempts: 0,
            claimed_at: now,
        };
        self.delivery_repo.try_claim(&doc).await
    }

    #[allow(clippy::too_many_arguments)]
    async fn insert_notification(
        &self,
        dedup_key: &str,
        user_id: &str,
        agent_id: &str,
        limit_id: &str,
        limit_type: LimitType,
        kind: Kind,
        message: String,
        now: DateTime<Utc>,
    ) -> Result<(), AppError> {
        let doc = NotificationDoc {
            id: dedup_key.to_string(),
            user_id: user_id.to_string(),
            agent_id: agent_id.to_string(),
            limit_id: limit_id.to_string(),
            limit_type,
            kind,
            message,
            created_at: now,
            read_at: None,
        };
        self.notification_repo.insert(&doc).await
    }

    async fn dispatch_email_batch(
        &self,
        user_id: &str,
        tz: Tz,
        quiet_hours: Option<&QuietHours>,
        batch: Vec<(String, AlertEmailItem)>,
        now: DateTime<Utc>,
    ) -> Result<(), AppError> {
        if is_in_quiet_hours(now, tz, quiet_hours) {
            for (key, _) in &batch {
                self.delivery_repo
                    .update_status(key, DeliveryStatus::Skipped, 0)
                    .await?;
            }
            return Ok(());
        }

        let start_of_day = start_of_local_day_utc(now, tz);
        let sent_today = self
            .delivery_repo
            .count_sent_today(user_id, start_of_day)
            .await?;
        if sent_today >= self.config.email_daily_cap {
            for (key, _) in &batch {
                self.delivery_repo
                    .update_status(key, DeliveryStatus::Skipped, 0)
                    .await?;
            }
            return Ok(());
        }

        let Some(recipient_doc) = self.recipient_repo.get(user_id).await? else {
            for (key, _) in &batch {
                self.delivery_repo
                    .update_status(key, DeliveryStatus::Skipped, 0)
                    .await?;
            }
            return Ok(());
        };

        let to_email = self.crypto.decrypt(&recipient_doc.email_enc)?;
        let to_name = self.crypto.decrypt(&recipient_doc.display_name_enc)?;
        let unsub_token = sign_unsubscribe_token(
            &self.config.token_secret,
            user_id,
            now.timestamp() + 30 * 86_400,
        )?;
        let items: Vec<AlertEmailItem> = batch.iter().map(|(_, item)| item.clone()).collect();
        let seed = usize::try_from(now.timestamp().unsigned_abs()).unwrap_or(0);
        let (subject, html, text) = render_email_batch(&self.config, &items, &unsub_token, seed);

        match self
            .mailer
            .send_email(&to_email, &to_name, &subject, &html, &text)
            .await
        {
            Ok(()) => {
                for (key, _) in &batch {
                    self.delivery_repo
                        .update_status(key, DeliveryStatus::Sent, 1)
                        .await?;
                }
            }
            Err(_) => {
                for (key, _) in &batch {
                    self.delivery_repo
                        .update_status(key, DeliveryStatus::Skipped, 3)
                        .await?;
                }
            }
        }
        Ok(())
    }
}

fn default_soon_minutes(limit_type: LimitType) -> u32 {
    match limit_type {
        LimitType::FiveHour => 30,
        LimitType::Weekly | LimitType::Monthly => 1440,
    }
}

fn start_of_local_day_utc(now: DateTime<Utc>, tz: Tz) -> DateTime<Utc> {
    let local_date = now.with_timezone(&tz).date_naive();
    let naive = local_date.and_hms_opt(0, 0, 0).unwrap();
    match tz.from_local_datetime(&naive) {
        chrono::LocalResult::Single(dt) => dt.with_timezone(&Utc),
        chrono::LocalResult::Ambiguous(dt, _) => dt.with_timezone(&Utc),
        chrono::LocalResult::None => now - Duration::hours(24),
    }
}

pub fn is_in_quiet_hours(now: DateTime<Utc>, tz: Tz, quiet_hours: Option<&QuietHours>) -> bool {
    let Some(qh) = quiet_hours else {
        return false;
    };
    let Ok(start) = NaiveTime::parse_from_str(&qh.start, "%H:%M") else {
        return false;
    };
    let Ok(end) = NaiveTime::parse_from_str(&qh.end, "%H:%M") else {
        return false;
    };
    let local_time = now.with_timezone(&tz).time();
    if start <= end {
        local_time >= start && local_time < end
    } else {
        local_time >= start || local_time < end
    }
}
