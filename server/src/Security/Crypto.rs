use aes_gcm::aead::{Aead, KeyInit, OsRng};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use rand::RngCore;

use crate::models::error::AppError;

#[derive(Clone)]
pub struct CryptoService {
    key: [u8; 32],
    key_version: u32,
}

impl CryptoService {
    pub fn new(key: [u8; 32], key_version: u32) -> Self {
        Self { key, key_version }
    }

    pub fn encrypt(&self, plaintext: &str) -> Result<String, AppError> {
        let cipher = Aes256Gcm::new_from_slice(&self.key).map_err(|_| AppError::Internal)?;
        let mut nonce_bytes = [0u8; 12];
        OsRng.fill_bytes(&mut nonce_bytes);
        let nonce = Nonce::from_slice(&nonce_bytes);
        let ciphertext = cipher
            .encrypt(nonce, plaintext.as_bytes())
            .map_err(|_| AppError::Internal)?;
        Ok(format!(
            "v{}:{}:{}",
            self.key_version,
            STANDARD.encode(nonce_bytes),
            STANDARD.encode(ciphertext)
        ))
    }

    pub fn decrypt(&self, encoded: &str) -> Result<String, AppError> {
        let mut parts = encoded.splitn(3, ':');
        let version_part = parts.next().ok_or(AppError::Internal)?;
        let nonce_part = parts.next().ok_or(AppError::Internal)?;
        let cipher_part = parts.next().ok_or(AppError::Internal)?;

        let version: u32 = version_part
            .strip_prefix('v')
            .and_then(|v| v.parse().ok())
            .ok_or(AppError::Internal)?;
        if version != self.key_version {
            return Err(AppError::Internal);
        }

        let nonce_bytes = STANDARD
            .decode(nonce_part)
            .map_err(|_| AppError::Internal)?;
        if nonce_bytes.len() != 12 {
            return Err(AppError::Internal);
        }
        let ciphertext = STANDARD
            .decode(cipher_part)
            .map_err(|_| AppError::Internal)?;

        let cipher = Aes256Gcm::new_from_slice(&self.key).map_err(|_| AppError::Internal)?;
        let plaintext = cipher
            .decrypt(Nonce::from_slice(&nonce_bytes), ciphertext.as_ref())
            .map_err(|_| AppError::Internal)?;
        String::from_utf8(plaintext).map_err(|_| AppError::Internal)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn aes_gcm_round_trip_and_unique_nonce() {
        let svc = CryptoService::new([42u8; 32], 1);
        let enc1 = svc.encrypt("alice@example.com").unwrap();
        let enc2 = svc.encrypt("alice@example.com").unwrap();
        assert_ne!(enc1, enc2);
        assert!(enc1.starts_with("v1:"));
        assert_eq!(svc.decrypt(&enc1).unwrap(), "alice@example.com");
        assert_eq!(svc.decrypt(&enc2).unwrap(), "alice@example.com");
    }

    #[test]
    fn tampered_ciphertext_fails() {
        let svc = CryptoService::new([42u8; 32], 1);
        let mut enc = svc.encrypt("secret").unwrap();
        enc.push('A');
        assert!(svc.decrypt(&enc).is_err());
    }
}
