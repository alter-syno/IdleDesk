use async_trait::async_trait;
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use chrono::{DateTime, Duration, Utc};
use jsonwebtoken::{Algorithm, EncodingKey, Header, encode};
use std::collections::{HashMap, HashSet};
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use tokio::sync::Mutex;

use server::config::app_state::AppState;
use server::config::env::Config;
use server::controllers::router::build_router;
use server::jobs::scheduler::SchedulerService;
use server::mail::brevo::Mailer;
use server::middleware::rate_limit::RateLimiter;
use server::models::agent::{Agent, AgentDoc, Anchor, Limit, LimitType, Status};
use server::models::auth::Claims;
use server::models::delivery::{DeliveryDoc, DeliveryStatus};
use server::models::error::AppError;
use server::models::notification::{Notification, NotificationDoc, NotificationPage};
use server::models::preferences::PreferencesDoc;
use server::models::preset::Preset;
use server::models::recipient::RecipientDoc;
use server::models::widget::WidgetDoc;
use server::repositories::agent_repo::AgentRepository;
use server::repositories::delivery_repo::DeliveryRepository;
use server::repositories::notification_repo::NotificationRepository;
use server::repositories::preferences_repo::PreferencesRepository;
use server::repositories::preset_repo::PresetRepository;
use server::repositories::recipient_repo::RecipientRepository;
use server::repositories::widget_repo::WidgetRepository;
use server::security::crypto::CryptoService;
use server::security::jwt::JwtVerifier;
use server::services::account_service::AccountService;
use server::services::agent_service::AgentService;
use server::services::notification_service::NotificationService;
use server::services::preferences_service::PreferencesService;
use server::services::preset_service::PresetService;
use server::services::recipient_service::RecipientService;
use server::services::widget_service::WidgetService;

struct MockAgentRepo {
    docs: Mutex<Vec<AgentDoc>>,
}

impl MockAgentRepo {
    fn new(initial: Vec<AgentDoc>) -> Self {
        Self {
            docs: Mutex::new(initial),
        }
    }
}

#[async_trait]
impl AgentRepository for MockAgentRepo {
    async fn list_by_user(&self, user_id: &str) -> Result<Vec<AgentDoc>, AppError> {
        let docs = self.docs.lock().await;
        Ok(docs
            .iter()
            .filter(|d| d.user_id == user_id)
            .cloned()
            .collect())
    }

    async fn count_by_user(&self, user_id: &str) -> Result<u64, AppError> {
        let docs = self.docs.lock().await;
        Ok(docs.iter().filter(|d| d.user_id == user_id).count() as u64)
    }

    async fn find_by_id(&self, user_id: &str, id: &str) -> Result<Option<AgentDoc>, AppError> {
        let docs = self.docs.lock().await;
        Ok(docs
            .iter()
            .find(|d| d.user_id == user_id && d.id == id)
            .cloned())
    }

    async fn insert(&self, doc: &AgentDoc) -> Result<(), AppError> {
        self.docs.lock().await.push(doc.clone());
        Ok(())
    }

    async fn update(&self, user_id: &str, doc: &AgentDoc) -> Result<bool, AppError> {
        let mut docs = self.docs.lock().await;
        if let Some(existing) = docs
            .iter_mut()
            .find(|d| d.user_id == user_id && d.id == doc.id)
        {
            *existing = doc.clone();
            return Ok(true);
        }
        Ok(false)
    }

    async fn delete(&self, user_id: &str, id: &str) -> Result<bool, AppError> {
        let mut docs = self.docs.lock().await;
        let before = docs.len();
        docs.retain(|d| !(d.user_id == user_id && d.id == id));
        Ok(docs.len() < before)
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.docs.lock().await.retain(|d| d.user_id != user_id);
        Ok(())
    }

    async fn list_due_for_tick(&self, horizon: DateTime<Utc>) -> Result<Vec<AgentDoc>, AppError> {
        let docs = self.docs.lock().await;
        Ok(docs
            .iter()
            .filter(|d| {
                d.limits.iter().any(|l| {
                    l.status == Status::Cooling && l.next_reset_at.is_some_and(|t| t <= horizon)
                })
            })
            .cloned()
            .collect())
    }
}

struct MockPresetRepo {
    presets: Vec<Preset>,
}

#[async_trait]
impl PresetRepository for MockPresetRepo {
    async fn list_all(&self) -> Result<Vec<Preset>, AppError> {
        Ok(self.presets.clone())
    }

    async fn find_by_key(&self, key: &str) -> Result<Option<Preset>, AppError> {
        Ok(self.presets.iter().find(|p| p.key == key).cloned())
    }
}

struct MockPrefsRepo {
    docs: Mutex<HashMap<String, PreferencesDoc>>,
}

impl MockPrefsRepo {
    fn new() -> Self {
        Self {
            docs: Mutex::new(HashMap::new()),
        }
    }
}

#[async_trait]
impl PreferencesRepository for MockPrefsRepo {
    async fn get(&self, user_id: &str) -> Result<Option<PreferencesDoc>, AppError> {
        Ok(self.docs.lock().await.get(user_id).cloned())
    }

    async fn upsert(&self, doc: &PreferencesDoc) -> Result<(), AppError> {
        self.docs
            .lock()
            .await
            .insert(doc.user_id.clone(), doc.clone());
        Ok(())
    }

    async fn disable_email(&self, user_id: &str) -> Result<(), AppError> {
        if let Some(doc) = self.docs.lock().await.get_mut(user_id) {
            doc.email_enabled = false;
        }
        Ok(())
    }

    async fn delete_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.docs.lock().await.remove(user_id);
        Ok(())
    }
}

struct MockRecipientRepo {
    docs: Mutex<HashMap<String, RecipientDoc>>,
}

impl MockRecipientRepo {
    fn new(initial: HashMap<String, RecipientDoc>) -> Self {
        Self {
            docs: Mutex::new(initial),
        }
    }
}

#[async_trait]
impl RecipientRepository for MockRecipientRepo {
    async fn get(&self, user_id: &str) -> Result<Option<RecipientDoc>, AppError> {
        Ok(self.docs.lock().await.get(user_id).cloned())
    }

    async fn upsert(&self, doc: &RecipientDoc) -> Result<(), AppError> {
        self.docs
            .lock()
            .await
            .insert(doc.user_id.clone(), doc.clone());
        Ok(())
    }

    async fn delete_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.docs.lock().await.remove(user_id);
        Ok(())
    }
}

struct MockNotificationRepo {
    docs: Mutex<Vec<NotificationDoc>>,
}

impl MockNotificationRepo {
    fn new() -> Self {
        Self {
            docs: Mutex::new(Vec::new()),
        }
    }
}

#[async_trait]
impl NotificationRepository for MockNotificationRepo {
    async fn list(
        &self,
        user_id: &str,
        _cursor: Option<&str>,
        limit: i64,
    ) -> Result<NotificationPage, AppError> {
        let docs = self.docs.lock().await;
        let items = docs
            .iter()
            .filter(|d| d.user_id == user_id)
            .take(limit as usize)
            .map(|d| Notification {
                id: d.id.clone(),
                agent_id: d.agent_id.clone(),
                limit_id: d.limit_id.clone(),
                limit_type: d.limit_type,
                kind: d.kind,
                message: d.message.clone(),
                created_at: d.created_at,
                read_at: d.read_at,
            })
            .collect();
        Ok(NotificationPage {
            items,
            next_cursor: None,
        })
    }

    async fn insert(&self, doc: &NotificationDoc) -> Result<(), AppError> {
        self.docs.lock().await.push(doc.clone());
        Ok(())
    }

    async fn mark_read(
        &self,
        user_id: &str,
        id: &str,
        read_at: DateTime<Utc>,
    ) -> Result<bool, AppError> {
        let mut docs = self.docs.lock().await;
        if let Some(doc) = docs.iter_mut().find(|d| d.user_id == user_id && d.id == id) {
            doc.read_at = Some(read_at);
            return Ok(true);
        }
        Ok(false)
    }

    async fn mark_all_read(&self, user_id: &str, read_at: DateTime<Utc>) -> Result<u64, AppError> {
        let mut docs = self.docs.lock().await;
        let mut count = 0;
        for doc in docs.iter_mut() {
            if doc.user_id == user_id && doc.read_at.is_none() {
                doc.read_at = Some(read_at);
                count += 1;
            }
        }
        Ok(count)
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.docs.lock().await.retain(|d| d.user_id != user_id);
        Ok(())
    }
}

struct MockWidgetRepo {
    docs: Mutex<Vec<WidgetDoc>>,
}

impl MockWidgetRepo {
    fn new() -> Self {
        Self {
            docs: Mutex::new(Vec::new()),
        }
    }
}

#[async_trait]
impl WidgetRepository for MockWidgetRepo {
    async fn list_by_user(&self, user_id: &str) -> Result<Vec<WidgetDoc>, AppError> {
        let docs = self.docs.lock().await;
        Ok(docs
            .iter()
            .filter(|d| d.user_id == user_id)
            .cloned()
            .collect())
    }

    async fn insert(&self, doc: &WidgetDoc) -> Result<(), AppError> {
        self.docs.lock().await.push(doc.clone());
        Ok(())
    }

    async fn delete(&self, user_id: &str, id: &str) -> Result<bool, AppError> {
        let mut docs = self.docs.lock().await;
        let before = docs.len();
        docs.retain(|d| !(d.user_id == user_id && d.id == id));
        Ok(docs.len() < before)
    }

    async fn find_by_token_hash(&self, token_hash: &str) -> Result<Option<WidgetDoc>, AppError> {
        let docs = self.docs.lock().await;
        Ok(docs.iter().find(|d| d.token_hash == token_hash).cloned())
    }

    async fn delete_all_by_user(&self, user_id: &str) -> Result<(), AppError> {
        self.docs.lock().await.retain(|d| d.user_id != user_id);
        Ok(())
    }
}

struct MockDeliveryRepo {
    claimed: Mutex<HashSet<String>>,
    sent: Mutex<HashMap<String, DeliveryStatus>>,
}

impl MockDeliveryRepo {
    fn new() -> Self {
        Self {
            claimed: Mutex::new(HashSet::new()),
            sent: Mutex::new(HashMap::new()),
        }
    }
}

#[async_trait]
impl DeliveryRepository for MockDeliveryRepo {
    async fn try_claim(&self, doc: &DeliveryDoc) -> Result<bool, AppError> {
        let mut set = self.claimed.lock().await;
        Ok(set.insert(doc.key.clone()))
    }

    async fn update_status(
        &self,
        key: &str,
        status: DeliveryStatus,
        _attempts: u32,
    ) -> Result<(), AppError> {
        self.sent.lock().await.insert(key.to_string(), status);
        Ok(())
    }

    async fn count_sent_today(
        &self,
        _user_id: &str,
        _since: DateTime<Utc>,
    ) -> Result<u32, AppError> {
        Ok(0)
    }

    async fn delete_all_by_user(&self, _user_id: &str) -> Result<(), AppError> {
        Ok(())
    }
}

struct CountingMailer {
    count: AtomicUsize,
}

impl CountingMailer {
    fn new() -> Self {
        Self {
            count: AtomicUsize::new(0),
        }
    }
}

#[async_trait]
impl Mailer for CountingMailer {
    async fn send_email(
        &self,
        _to_email: &str,
        _to_name: &str,
        _subject: &str,
        _html: &str,
        _text: &str,
    ) -> Result<(), AppError> {
        self.count.fetch_add(1, Ordering::SeqCst);
        Ok(())
    }
}

fn test_ed25519_pair() -> (Vec<u8>, Vec<u8>) {
    let pkcs8_header: &[u8] = &[
        0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04,
        0x20,
    ];
    let seed: [u8; 32] = [
        0x9d, 0x61, 0xb1, 0x9d, 0xef, 0xfd, 0x5a, 0x60, 0xba, 0x84, 0x4a, 0xf4, 0x92, 0xec, 0x2c,
        0xc4, 0x44, 0x49, 0xc5, 0x69, 0x7b, 0x32, 0x69, 0x19, 0x70, 0x3b, 0xac, 0x03, 0x1c, 0xae,
        0x7f, 0x60,
    ];
    let mut pkcs8 = Vec::with_capacity(48);
    pkcs8.extend_from_slice(pkcs8_header);
    pkcs8.extend_from_slice(&seed);

    let spki_header: &[u8] = &[
        0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
    ];
    let pub_bytes: [u8; 32] = [
        0xd7, 0x5a, 0x98, 0x01, 0x82, 0xb1, 0x0a, 0xb7, 0xd5, 0x4b, 0xfe, 0xd3, 0xc9, 0x64, 0x07,
        0x3a, 0x0e, 0xe1, 0x72, 0xf3, 0xda, 0xa6, 0x23, 0x25, 0xaf, 0x02, 0x1a, 0x68, 0xf7, 0x07,
        0x51, 0x1a,
    ];
    let mut spki = Vec::with_capacity(44);
    spki.extend_from_slice(spki_header);
    spki.extend_from_slice(&pub_bytes);

    let priv_pem = format!(
        "-----BEGIN PRIVATE KEY-----\n{}\n-----END PRIVATE KEY-----\n",
        STANDARD.encode(pkcs8)
    );
    let pub_pem = format!(
        "-----BEGIN PUBLIC KEY-----\n{}\n-----END PUBLIC KEY-----\n",
        STANDARD.encode(spki)
    );
    (priv_pem.into_bytes(), pub_pem.into_bytes())
}

fn test_config(pub_pem: &[u8]) -> Config {
    let mut map: HashMap<String, String> = HashMap::new();
    map.insert("APP_NAME".into(), "IdleDesk".into());
    map.insert("APP_URL".into(), "http://localhost:3000".into());
    map.insert("PORT".into(), "8080".into());
    map.insert("MONGODB_URI".into(), "mongodb://localhost:27017".into());
    map.insert("MONGODB_DB".into(), "idledesk".into());
    map.insert("JWT_PUBLIC_KEY".into(), STANDARD.encode(pub_pem));
    map.insert("JWT_ISSUER".into(), "https://idledesk.app".into());
    map.insert("JWT_AUDIENCE".into(), "idledesk-api".into());
    map.insert("DATA_KEY".into(), STANDARD.encode([9u8; 32]));
    map.insert("DATA_KEY_VERSION".into(), "1".into());
    map.insert("TOKEN_SECRET".into(), "token-secret".into());
    map.insert("TICK_SECRET".into(), "tick-secret".into());
    map.insert("TICK_INTERVAL_SECONDS".into(), "60".into());
    map.insert("EMAIL_DAILY_CAP".into(), "50".into());
    map.insert("ALLOWED_ORIGIN".into(), "http://localhost:3000".into());
    map.insert("TRUSTED_PROXY_HOPS".into(), "1".into());
    Config::from_lookup(|k| map.get(k).cloned()).unwrap()
}

fn sign_user_jwt(priv_pem: &[u8], user_id: &str) -> String {
    let now = Utc::now().timestamp();
    let claims = Claims {
        sub: user_id.to_string(),
        iss: "https://idledesk.app".to_string(),
        aud: "idledesk-api".to_string(),
        iat: now,
        exp: now + 60,
        jti: "jti-test".to_string(),
    };
    encode(
        &Header::new(Algorithm::EdDSA),
        &claims,
        &EncodingKey::from_ed_pem(priv_pem).unwrap(),
    )
    .unwrap()
}

#[tokio::test]
async fn user_b_gets_404_on_user_a_data() {
    let (priv_pem, pub_pem) = test_ed25519_pair();
    let config = test_config(&pub_pem);
    let crypto = CryptoService::new(config.data_key, config.data_key_version);
    let jwt_verifier = JwtVerifier::new(
        &config.jwt_public_key_pem,
        &config.jwt_issuer,
        &config.jwt_audience,
    )
    .unwrap();

    let presets: Vec<Preset> =
        serde_json::from_str(include_str!("../src/Seed/Presets.json")).unwrap();
    let agent_repo = Arc::new(MockAgentRepo::new(Vec::new()));
    let preset_repo = Arc::new(MockPresetRepo { presets });
    let prefs_repo = Arc::new(MockPrefsRepo::new());
    let recipient_repo = Arc::new(MockRecipientRepo::new(HashMap::new()));
    let notification_repo = Arc::new(MockNotificationRepo::new());
    let widget_repo = Arc::new(MockWidgetRepo::new());
    let delivery_repo = Arc::new(MockDeliveryRepo::new());
    let mailer = Arc::new(CountingMailer::new());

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
        rate_limiter: RateLimiter::new(std::time::Duration::from_secs(60)),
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
        scheduler_service,
    };

    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        axum::serve(listener, build_router(state)).await.unwrap();
    });

    let client = reqwest::Client::new();
    let token_a = sign_user_jwt(&priv_pem, "user-a");
    let token_b = sign_user_jwt(&priv_pem, "user-b");

    let create_res = client
        .post(format!("http://{addr}/v1/agents"))
        .bearer_auth(&token_a)
        .json(&serde_json::json!({
            "name": "Claude Code",
            "presetKey": "claude-code",
            "plan": "pro",
            "logoUrl": null,
            "purchaseDate": "2026-01-01",
            "limits": [
                { "type": "FIVE_HOUR", "scope": "", "nextResetAt": null }
            ]
        }))
        .send()
        .await
        .unwrap();
    assert_eq!(create_res.status(), reqwest::StatusCode::CREATED);
    let agent: Agent = create_res.json().await.unwrap();

    let get_b = client
        .get(format!("http://{addr}/v1/agents/{}", agent.id))
        .bearer_auth(&token_b)
        .send()
        .await
        .unwrap();
    assert_eq!(get_b.status(), reqwest::StatusCode::NOT_FOUND);

    let del_b = client
        .delete(format!("http://{addr}/v1/agents/{}", agent.id))
        .bearer_auth(&token_b)
        .send()
        .await
        .unwrap();
    assert_eq!(del_b.status(), reqwest::StatusCode::NOT_FOUND);

    let start_b = client
        .post(format!(
            "http://{addr}/v1/agents/{}/limits/{}/start",
            agent.id, agent.limits[0].id
        ))
        .bearer_auth(&token_b)
        .send()
        .await
        .unwrap();
    assert_eq!(start_b.status(), reqwest::StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn two_parallel_ticks_send_only_one_email() {
    let (_, pub_pem) = test_ed25519_pair();
    let config = test_config(&pub_pem);
    let crypto = CryptoService::new(config.data_key, config.data_key_version);
    let now = Utc::now();

    let agent_doc = AgentDoc {
        id: "ag-1".to_string(),
        user_id: "user-1".to_string(),
        name_enc: crypto.encrypt("Claude Code").unwrap(),
        preset_key: "claude-code".to_string(),
        plan_enc: crypto.encrypt("pro").unwrap(),
        logo_url: None,
        purchase_date_enc: crypto.encrypt("2026-01-01").unwrap(),
        limits: vec![Limit {
            id: "lim-1".to_string(),
            limit_type: LimitType::FiveHour,
            scope: String::new(),
            anchor: Anchor::FirstUse,
            window_minutes: Some(300),
            next_reset_at: Some(now - Duration::minutes(1)),
            status: Status::Cooling,
            alerts_enabled: true,
        }],
    };

    let mut recipients = HashMap::new();
    recipients.insert(
        "user-1".to_string(),
        RecipientDoc {
            user_id: "user-1".to_string(),
            user_id_field: "user-1".to_string(),
            email_enc: crypto.encrypt("user@example.com").unwrap(),
            display_name_enc: crypto.encrypt("User One").unwrap(),
        },
    );

    let agent_repo = Arc::new(MockAgentRepo::new(vec![agent_doc]));
    let prefs_repo = Arc::new(MockPrefsRepo::new());
    let recipient_repo = Arc::new(MockRecipientRepo::new(recipients));
    let notification_repo = Arc::new(MockNotificationRepo::new());
    let delivery_repo = Arc::new(MockDeliveryRepo::new());
    let mailer = Arc::new(CountingMailer::new());

    let scheduler = SchedulerService::new(
        config,
        crypto,
        agent_repo,
        prefs_repo,
        recipient_repo,
        notification_repo,
        delivery_repo,
        mailer.clone(),
    );

    let (r1, r2) = tokio::join!(scheduler.run_tick(now), scheduler.run_tick(now));
    let total_processed = r1.unwrap() + r2.unwrap();
    assert_eq!(total_processed, 1);
    assert_eq!(mailer.count.load(Ordering::SeqCst), 1);
}
