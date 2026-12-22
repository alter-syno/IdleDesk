use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use hmac::{Hmac, Mac};
use rand::RngCore;
use rand::rngs::OsRng;
use sha2::{Digest, Sha256};

use crate::models::error::AppError;

type HmacSha256 = Hmac<Sha256>;

pub fn generate_widget_token() -> String {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    URL_SAFE_NO_PAD.encode(bytes)
}

pub fn hash_token(token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    let digest = hasher.finalize();
    URL_SAFE_NO_PAD.encode(digest)
}

pub fn sign_unsubscribe_token(secret: &str, user_id: &str, exp: i64) -> Result<String, AppError> {
    let payload = format!("{user_id}:{exp}");
    let payload_b64 = URL_SAFE_NO_PAD.encode(payload.as_bytes());
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).map_err(|_| AppError::Internal)?;
    mac.update(payload_b64.as_bytes());
    let sig_b64 = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());
    Ok(format!("{payload_b64}.{sig_b64}"))
}

pub fn verify_unsubscribe_token(secret: &str, token: &str, now: i64) -> Result<String, AppError> {
    let mut parts = token.splitn(2, '.');
    let payload_b64 = parts
        .next()
        .ok_or_else(|| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    let sig_b64 = parts
        .next()
        .ok_or_else(|| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;

    let sig_bytes = URL_SAFE_NO_PAD
        .decode(sig_b64)
        .map_err(|_| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).map_err(|_| AppError::Internal)?;
    mac.update(payload_b64.as_bytes());
    mac.verify_slice(&sig_bytes)
        .map_err(|_| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;

    let payload_bytes = URL_SAFE_NO_PAD
        .decode(payload_b64)
        .map_err(|_| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    let payload = String::from_utf8(payload_bytes)
        .map_err(|_| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    let mut fields = payload.rsplitn(2, ':');
    let exp_str = fields
        .next()
        .ok_or_else(|| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    let user_id = fields
        .next()
        .ok_or_else(|| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    let exp: i64 = exp_str
        .parse()
        .map_err(|_| AppError::Unauthorized("Invalid unsubscribe token".to_string()))?;
    if exp < now {
        return Err(AppError::Unauthorized(
            "Unsubscribe token expired".to_string(),
        ));
    }
    Ok(user_id.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn widget_token_is_random_and_hashed() {
        let t1 = generate_widget_token();
        let t2 = generate_widget_token();
        assert_ne!(t1, t2);
        assert_eq!(hash_token(&t1), hash_token(&t1));
        assert_ne!(hash_token(&t1), hash_token(&t2));
    }

    #[test]
    fn unsubscribe_token_round_trip_and_expiry() {
        let token = sign_unsubscribe_token("secret-key", "user-42", 2000).unwrap();
        assert_eq!(
            verify_unsubscribe_token("secret-key", &token, 1500).unwrap(),
            "user-42"
        );
        assert!(verify_unsubscribe_token("secret-key", &token, 2500).is_err());
        assert!(verify_unsubscribe_token("wrong-key", &token, 1500).is_err());
    }
}
