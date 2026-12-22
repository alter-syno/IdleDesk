use crate::config::env::Config;
use crate::jobs::scheduler::SchedulerService;
use crate::middleware::rate_limit::RateLimiter;
use crate::security::jwt::JwtVerifier;
use crate::services::account_service::AccountService;
use crate::services::agent_service::AgentService;
use crate::services::notification_service::NotificationService;
use crate::services::preferences_service::PreferencesService;
use crate::services::preset_service::PresetService;
use crate::services::recipient_service::RecipientService;
use crate::services::widget_service::WidgetService;

#[derive(Clone)]
pub struct AppState {
    pub config: Config,
    pub jwt_verifier: JwtVerifier,
    pub rate_limiter: RateLimiter,
    pub preset_service: PresetService,
    pub agent_service: AgentService,
    pub preferences_service: PreferencesService,
    pub recipient_service: RecipientService,
    pub notification_service: NotificationService,
    pub widget_service: WidgetService,
    pub account_service: AccountService,
    pub scheduler_service: SchedulerService,
}
