use chrono::Utc;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;
use tracing_subscriber::EnvFilter;

use server::config::app_state::AppState;
use server::config::env::Config;
use server::controllers::router::build_router;
use server::jobs::scheduler::SchedulerService;
use server::mail::brevo::BrevoMailer;
use server::middleware::rate_limit::RateLimiter;
use server::models::preset::Preset;
use server::repositories::agent_repo::MongoAgentRepository;
use server::repositories::delivery_repo::MongoDeliveryRepository;
use server::repositories::mongo::connect_and_init;
use server::repositories::notification_repo::MongoNotificationRepository;
use server::repositories::preferences_repo::MongoPreferencesRepository;
use server::repositories::preset_repo::MongoPresetRepository;
use server::repositories::recipient_repo::MongoRecipientRepository;
use server::repositories::widget_repo::MongoWidgetRepository;
use server::security::crypto::CryptoService;
use server::security::jwt::JwtVerifier;
use server::services::account_service::AccountService;
use server::services::agent_service::AgentService;
use server::services::notification_service::NotificationService;
use server::services::preferences_service::PreferencesService;
use server::services::preset_service::PresetService;
use server::services::recipient_service::RecipientService;
use server::services::widget_service::WidgetService;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env())
        .init();

    let config = match Config::from_env() {
        Ok(cfg) => cfg,
        Err(err) => {
            eprintln!("{err}");
            std::process::exit(1);
        }
    };

    let presets: Vec<Preset> = serde_json::from_str(include_str!("Seed/Presets.json"))
        .unwrap_or_else(|err| {
            eprintln!("failed to parse Presets.json: {err}");
            std::process::exit(1);
        });

    let jwt_verifier = JwtVerifier::new(
        &config.jwt_public_key_pem,
        &config.jwt_issuer,
        &config.jwt_audience,
    )
    .unwrap_or_else(|err| {
        eprintln!("{err}");
        std::process::exit(1);
    });

    let db = connect_and_init(&config.mongodb_uri, &config.mongodb_db, &presets)
        .await
        .unwrap_or_else(|err| {
            eprintln!("failed to connect to MongoDB: {err}");
            std::process::exit(1);
        });

    let crypto = CryptoService::new(config.data_key, config.data_key_version);

    let agent_repo = Arc::new(MongoAgentRepository::new(&db));
    let preset_repo = Arc::new(MongoPresetRepository::new(&db));
    let prefs_repo = Arc::new(MongoPreferencesRepository::new(&db));
    let recipient_repo = Arc::new(MongoRecipientRepository::new(&db));
    let notification_repo = Arc::new(MongoNotificationRepository::new(&db));
    let widget_repo = Arc::new(MongoWidgetRepository::new(&db));
    let delivery_repo = Arc::new(MongoDeliveryRepository::new(&db));
    let mailer = Arc::new(BrevoMailer::new(config.brevo.clone()));

    let scheduler_service = SchedulerService::new(
        config.clone(),
        crypto.clone(),
        agent_repo.clone(),
        prefs_repo.clone(),
        recipient_repo.clone(),
        notification_repo.clone(),
        delivery_repo.clone(),
        mailer,
    );

    let state = AppState {
        config: config.clone(),
        jwt_verifier,
        rate_limiter: RateLimiter::new(Duration::from_secs(60)),
        preset_service: PresetService::new(preset_repo.clone()),
        agent_service: AgentService::new(
            agent_repo.clone(),
            preset_repo,
            crypto.clone(),
            config.cloudinary_host.clone(),
        ),
        preferences_service: PreferencesService::new(prefs_repo.clone()),
        recipient_service: RecipientService::new(recipient_repo.clone(), crypto.clone()),
        notification_service: NotificationService::new(notification_repo.clone()),
        widget_service: WidgetService::new(widget_repo.clone(), agent_repo.clone(), crypto),
        account_service: AccountService::new(
            agent_repo,
            prefs_repo,
            recipient_repo,
            notification_repo,
            widget_repo,
            delivery_repo,
            config.token_secret.clone(),
        ),
        scheduler_service: scheduler_service.clone(),
    };

    let tick_interval = config.tick_interval_seconds;
    if tick_interval > 0 {
        tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_secs(tick_interval));
            loop {
                interval.tick().await;
                if let Err(err) = scheduler_service.run_tick(Utc::now()).await {
                    tracing::error!("scheduler tick error: {err}");
                }
            }
        });
    }

    let addr = SocketAddr::from(([0, 0, 0, 0], config.port));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|err| {
            eprintln!("failed to bind {addr}: {err}");
            std::process::exit(1);
        });
    tracing::info!("{} listening on {}", config.app_name, addr);
    if let Err(err) = axum::serve(listener, build_router(state)).await {
        eprintln!("server error: {err}");
        std::process::exit(1);
    }
}
