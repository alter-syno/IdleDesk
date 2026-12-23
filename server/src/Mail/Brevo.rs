use async_trait::async_trait;
use reqwest::Client;
use serde::Serialize;
use std::time::Duration;

use crate::config::env::BrevoConfig;
use crate::models::error::AppError;

#[async_trait]
pub trait Mailer: Send + Sync {
    async fn send_email(
        &self,
        to_email: &str,
        to_name: &str,
        subject: &str,
        html: &str,
        text: &str,
    ) -> Result<(), AppError>;
}

#[derive(Clone)]
pub struct BrevoMailer {
    config: Option<BrevoConfig>,
    client: Client,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BrevoSender<'a> {
    name: &'a str,
    email: &'a str,
}

#[derive(Serialize)]
struct BrevoRecipient<'a> {
    email: &'a str,
    name: &'a str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BrevoPayload<'a> {
    sender: BrevoSender<'a>,
    to: [BrevoRecipient<'a>; 1],
    subject: &'a str,
    html_content: &'a str,
    text_content: &'a str,
}

impl BrevoMailer {
    pub fn new(config: Option<BrevoConfig>) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(10))
            .build()
            .unwrap_or_else(|_| Client::new());
        Self { config, client }
    }
}

#[async_trait]
impl Mailer for BrevoMailer {
    async fn send_email(
        &self,
        to_email: &str,
        to_name: &str,
        subject: &str,
        html: &str,
        text: &str,
    ) -> Result<(), AppError> {
        let Some(cfg) = &self.config else {
            return Ok(());
        };

        let payload = BrevoPayload {
            sender: BrevoSender {
                name: &cfg.sender_name,
                email: &cfg.sender_email,
            },
            to: [BrevoRecipient {
                email: to_email,
                name: to_name,
            }],
            subject,
            html_content: html,
            text_content: text,
        };

        let mut delay = Duration::from_millis(200);
        for attempt in 0..3 {
            let res = self
                .client
                .post("https://api.brevo.com/v3/smtp/email")
                .header("api-key", &cfg.api_key)
                .json(&payload)
                .send()
                .await;

            match res {
                Ok(resp) if resp.status().is_success() => {
                    let status = resp.status();
                    let body = resp.text().await.unwrap_or_default();
                    tracing::info!("brevo email accepted status={} body={}", status, body);
                    return Ok(());
                }
                Ok(resp) if resp.status().is_client_error() && resp.status().as_u16() != 429 => {
                    let status = resp.status();
                    let body = resp.text().await.unwrap_or_default();
                    tracing::warn!("brevo rejected email status={} body={}", status, body);
                    return Err(AppError::Internal);
                }
                Ok(resp) => {
                    let status = resp.status();
                    let body = resp.text().await.unwrap_or_default();
                    tracing::warn!(
                        "brevo transient error status={} attempt={} body={}",
                        status,
                        attempt + 1,
                        body
                    );
                }
                Err(err) => {
                    tracing::warn!("brevo request failed on attempt {}: {}", attempt + 1, err);
                }
            }

            if attempt < 2 {
                tokio::time::sleep(delay).await;
                delay *= 2;
            }
        }

        Err(AppError::Internal)
    }
}
