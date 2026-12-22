use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ConfigError {
    #[error("missing environment variable: {0}")]
    Missing(&'static str),
    #[error("invalid environment variable {0}: {1}")]
    Invalid(&'static str, &'static str),
}

#[derive(Debug, Clone)]
pub struct BrevoConfig {
    pub api_key: String,
    pub sender_email: String,
    pub sender_name: String,
}

#[derive(Debug, Clone)]
pub struct Config {
    pub app_name: String,
    pub app_url: String,
    pub port: u16,
    pub mongodb_uri: String,
    pub mongodb_db: String,
    pub jwt_public_key_pem: Vec<u8>,
    pub jwt_issuer: String,
    pub jwt_audience: String,
    pub data_key: [u8; 32],
    pub data_key_version: u32,
    pub token_secret: String,
    pub tick_secret: String,
    pub tick_interval_seconds: u64,
    pub brevo: Option<BrevoConfig>,
    pub email_daily_cap: u32,
    pub allowed_origin: String,
    pub trusted_proxy_hops: u32,
    pub email_logo_url: Option<String>,
    pub cloudinary_host: Option<String>,
}

impl Config {
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_lookup(|key| std::env::var(key).ok())
    }

    pub fn from_lookup<F>(lookup: F) -> Result<Self, ConfigError>
    where
        F: Fn(&str) -> Option<String>,
    {
        let app_name = required_str(&lookup, "APP_NAME")?;
        let app_url = required_url(&lookup, "APP_URL")?;
        let port = required_parse::<u16>(&lookup, "PORT", "must be a valid port")?;
        let mongodb_uri = required_str(&lookup, "MONGODB_URI")?;
        let mongodb_db = required_str(&lookup, "MONGODB_DB")?;

        let jwt_public_key_b64 = required_str(&lookup, "JWT_PUBLIC_KEY")?;
        let jwt_public_key_pem = STANDARD
            .decode(jwt_public_key_b64)
            .map_err(|_| ConfigError::Invalid("JWT_PUBLIC_KEY", "must be valid base64"))?;
        if jwt_public_key_pem.is_empty() {
            return Err(ConfigError::Invalid("JWT_PUBLIC_KEY", "must not be empty"));
        }

        let jwt_issuer = required_str(&lookup, "JWT_ISSUER")?;
        let jwt_audience = required_str(&lookup, "JWT_AUDIENCE")?;

        let data_key_b64 = required_str(&lookup, "DATA_KEY")?;
        let data_key_bytes = STANDARD
            .decode(data_key_b64)
            .map_err(|_| ConfigError::Invalid("DATA_KEY", "must be valid base64"))?;
        let data_key: [u8; 32] = data_key_bytes
            .try_into()
            .map_err(|_| ConfigError::Invalid("DATA_KEY", "must decode to 32 bytes"))?;

        let data_key_version =
            required_parse::<u32>(&lookup, "DATA_KEY_VERSION", "must be an unsigned integer")?;
        if data_key_version == 0 {
            return Err(ConfigError::Invalid("DATA_KEY_VERSION", "must be >= 1"));
        }

        let token_secret = required_str(&lookup, "TOKEN_SECRET")?;
        let tick_secret = required_str(&lookup, "TICK_SECRET")?;
        let tick_interval_seconds = required_parse::<u64>(
            &lookup,
            "TICK_INTERVAL_SECONDS",
            "must be an unsigned integer",
        )?;

        let brevo_api_key = optional_str(&lookup, "BREVO_API_KEY");
        let brevo_sender_email = optional_str(&lookup, "BREVO_SENDER_EMAIL");
        let brevo_sender_name = optional_str(&lookup, "BREVO_SENDER_NAME");
        let brevo = match (brevo_api_key, brevo_sender_email, brevo_sender_name) {
            (Some(api_key), Some(sender_email), Some(sender_name)) => Some(BrevoConfig {
                api_key,
                sender_email,
                sender_name,
            }),
            (None, None, None) => None,
            (None, _, _) => return Err(ConfigError::Missing("BREVO_API_KEY")),
            (_, None, _) => return Err(ConfigError::Missing("BREVO_SENDER_EMAIL")),
            (_, _, None) => return Err(ConfigError::Missing("BREVO_SENDER_NAME")),
        };

        let email_daily_cap =
            required_parse::<u32>(&lookup, "EMAIL_DAILY_CAP", "must be an unsigned integer")?;
        let allowed_origin = required_url(&lookup, "ALLOWED_ORIGIN")?;
        let trusted_proxy_hops =
            required_parse::<u32>(&lookup, "TRUSTED_PROXY_HOPS", "must be an unsigned integer")?;
        let email_logo_url = optional_url(&lookup, "EMAIL_LOGO_URL")?;
        let cloudinary_host = optional_str(&lookup, "CLOUDINARY_HOST");

        Ok(Self {
            app_name,
            app_url,
            port,
            mongodb_uri,
            mongodb_db,
            jwt_public_key_pem,
            jwt_issuer,
            jwt_audience,
            data_key,
            data_key_version,
            token_secret,
            tick_secret,
            tick_interval_seconds,
            brevo,
            email_daily_cap,
            allowed_origin,
            trusted_proxy_hops,
            email_logo_url,
            cloudinary_host,
        })
    }
}

fn optional_str<F>(lookup: &F, key: &'static str) -> Option<String>
where
    F: Fn(&str) -> Option<String>,
{
    lookup(key).and_then(|v| {
        let trimmed = v.trim();
        if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        }
    })
}

fn required_str<F>(lookup: &F, key: &'static str) -> Result<String, ConfigError>
where
    F: Fn(&str) -> Option<String>,
{
    optional_str(lookup, key).ok_or(ConfigError::Missing(key))
}

fn required_url<F>(lookup: &F, key: &'static str) -> Result<String, ConfigError>
where
    F: Fn(&str) -> Option<String>,
{
    let value = required_str(lookup, key)?;
    if !value.starts_with("http://") && !value.starts_with("https://") {
        return Err(ConfigError::Invalid(
            key,
            "must start with http:// or https://",
        ));
    }
    Ok(value)
}

fn optional_url<F>(lookup: &F, key: &'static str) -> Result<Option<String>, ConfigError>
where
    F: Fn(&str) -> Option<String>,
{
    match optional_str(lookup, key) {
        Some(value) => {
            if !value.starts_with("http://") && !value.starts_with("https://") {
                return Err(ConfigError::Invalid(
                    key,
                    "must start with http:// or https://",
                ));
            }
            Ok(Some(value))
        }
        None => Ok(None),
    }
}

fn required_parse<T>(
    lookup: &impl Fn(&str) -> Option<String>,
    key: &'static str,
    reason: &'static str,
) -> Result<T, ConfigError>
where
    T: std::str::FromStr,
{
    let raw = required_str(lookup, key)?;
    raw.parse::<T>()
        .map_err(|_| ConfigError::Invalid(key, reason))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn valid_map() -> HashMap<String, String> {
        let mut map = HashMap::new();
        map.insert("APP_NAME".into(), "IdleDesk".into());
        map.insert("APP_URL".into(), "http://localhost:3000".into());
        map.insert("PORT".into(), "8080".into());
        map.insert("MONGODB_URI".into(), "mongodb://localhost:27017".into());
        map.insert("MONGODB_DB".into(), "idledesk".into());
        map.insert("JWT_PUBLIC_KEY".into(), STANDARD.encode("pem-data"));
        map.insert("JWT_ISSUER".into(), "https://idledesk.app".into());
        map.insert("JWT_AUDIENCE".into(), "idledesk-api".into());
        map.insert("DATA_KEY".into(), STANDARD.encode([7u8; 32]));
        map.insert("DATA_KEY_VERSION".into(), "1".into());
        map.insert("TOKEN_SECRET".into(), "token-secret".into());
        map.insert("TICK_SECRET".into(), "tick-secret".into());
        map.insert("TICK_INTERVAL_SECONDS".into(), "60".into());
        map.insert("EMAIL_DAILY_CAP".into(), "100".into());
        map.insert("ALLOWED_ORIGIN".into(), "http://localhost:3000".into());
        map.insert("TRUSTED_PROXY_HOPS".into(), "1".into());
        map
    }

    #[test]
    fn valid_config_loads_without_optional_services() {
        let map = valid_map();
        let cfg = Config::from_lookup(|k| map.get(k).cloned()).expect("valid config");
        assert_eq!(cfg.port, 8080);
        assert!(cfg.brevo.is_none());
        assert!(cfg.email_logo_url.is_none());
    }

    #[test]
    fn missing_variable_names_variable() {
        let mut map = valid_map();
        map.remove("DATA_KEY");
        let err = Config::from_lookup(|k| map.get(k).cloned()).unwrap_err();
        assert!(err.to_string().contains("DATA_KEY"));
    }

    #[test]
    fn invalid_data_key_length_names_variable() {
        let mut map = valid_map();
        map.insert("DATA_KEY".into(), STANDARD.encode([1u8; 16]));
        let err = Config::from_lookup(|k| map.get(k).cloned()).unwrap_err();
        assert!(err.to_string().contains("DATA_KEY"));
    }

    #[test]
    fn partial_brevo_config_names_missing_variable() {
        let mut map = valid_map();
        map.insert("BREVO_API_KEY".into(), "key".into());
        let err = Config::from_lookup(|k| map.get(k).cloned()).unwrap_err();
        assert!(err.to_string().contains("BREVO_SENDER_EMAIL"));
    }
}
