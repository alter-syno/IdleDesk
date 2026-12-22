use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode};

use crate::models::auth::{AuthUser, Claims};
use crate::models::error::AppError;

#[derive(Clone)]
pub struct JwtVerifier {
    decoding_key: DecodingKey,
    validation: Validation,
}

impl JwtVerifier {
    pub fn new(public_key_pem: &[u8], issuer: &str, audience: &str) -> Result<Self, String> {
        let decoding_key = DecodingKey::from_ed_pem(public_key_pem)
            .map_err(|e| format!("invalid JWT_PUBLIC_KEY: {e}"))?;
        let mut validation = Validation::new(Algorithm::EdDSA);
        validation.set_issuer(&[issuer]);
        validation.set_audience(&[audience]);
        validation.set_required_spec_claims(&["exp", "sub", "iss", "aud"]);
        validation.leeway = 0;
        Ok(Self {
            decoding_key,
            validation,
        })
    }

    pub fn verify(&self, token: &str) -> Result<AuthUser, AppError> {
        let data = decode::<Claims>(token, &self.decoding_key, &self.validation)
            .map_err(|_| AppError::Unauthorized("Invalid or expired token".to_string()))?;
        if data.claims.sub.trim().is_empty() {
            return Err(AppError::Unauthorized("Invalid token subject".to_string()));
        }
        Ok(AuthUser {
            user_id: data.claims.sub,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use jsonwebtoken::{EncodingKey, Header, encode};

    fn test_ed25519_pair() -> (Vec<u8>, Vec<u8>) {
        let pkcs8_header: &[u8] = &[
            0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22,
            0x04, 0x20,
        ];
        let seed: [u8; 32] = [
            0x9d, 0x61, 0xb1, 0x9d, 0xef, 0xfd, 0x5a, 0x60, 0xba, 0x84, 0x4a, 0xf4, 0x92, 0xec,
            0x2c, 0xc4, 0x44, 0x49, 0xc5, 0x69, 0x7b, 0x32, 0x69, 0x19, 0x70, 0x3b, 0xac, 0x03,
            0x1c, 0xae, 0x7f, 0x60,
        ];
        let mut pkcs8 = Vec::with_capacity(48);
        pkcs8.extend_from_slice(pkcs8_header);
        pkcs8.extend_from_slice(&seed);

        let spki_header: &[u8] = &[
            0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
        ];
        let pub_bytes: [u8; 32] = [
            0xd7, 0x5a, 0x98, 0x01, 0x82, 0xb1, 0x0a, 0xb7, 0xd5, 0x4b, 0xfe, 0xd3, 0xc9, 0x64,
            0x07, 0x3a, 0x0e, 0xe1, 0x72, 0xf3, 0xda, 0xa6, 0x23, 0x25, 0xaf, 0x02, 0x1a, 0x68,
            0xf7, 0x07, 0x51, 0x1a,
        ];
        let mut spki = Vec::with_capacity(44);
        spki.extend_from_slice(spki_header);
        spki.extend_from_slice(&pub_bytes);

        use base64::Engine;
        use base64::engine::general_purpose::STANDARD;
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

    fn make_claims(exp: i64, iss: &str, aud: &str) -> Claims {
        Claims {
            sub: "user-123".to_string(),
            iss: iss.to_string(),
            aud: aud.to_string(),
            iat: exp - 60,
            exp,
            jti: "jti-1".to_string(),
        }
    }

    #[test]
    fn valid_eddsa_token_succeeds() {
        let (priv_pem, pub_pem) = test_ed25519_pair();
        let verifier = JwtVerifier::new(&pub_pem, "https://idledesk.app", "idledesk-api").unwrap();
        let now = chrono::Utc::now().timestamp();
        let claims = make_claims(now + 60, "https://idledesk.app", "idledesk-api");
        let token = encode(
            &Header::new(Algorithm::EdDSA),
            &claims,
            &EncodingKey::from_ed_pem(&priv_pem).unwrap(),
        )
        .unwrap();
        let user = verifier.verify(&token).unwrap();
        assert_eq!(user.user_id, "user-123");
    }

    #[test]
    fn expired_token_is_rejected() {
        let (priv_pem, pub_pem) = test_ed25519_pair();
        let verifier = JwtVerifier::new(&pub_pem, "https://idledesk.app", "idledesk-api").unwrap();
        let now = chrono::Utc::now().timestamp();
        let claims = make_claims(now - 10, "https://idledesk.app", "idledesk-api");
        let token = encode(
            &Header::new(Algorithm::EdDSA),
            &claims,
            &EncodingKey::from_ed_pem(&priv_pem).unwrap(),
        )
        .unwrap();
        assert!(matches!(
            verifier.verify(&token),
            Err(AppError::Unauthorized(_))
        ));
    }

    #[test]
    fn wrong_algorithm_is_rejected() {
        let (_, pub_pem) = test_ed25519_pair();
        let verifier = JwtVerifier::new(&pub_pem, "https://idledesk.app", "idledesk-api").unwrap();
        let now = chrono::Utc::now().timestamp();
        let claims = make_claims(now + 60, "https://idledesk.app", "idledesk-api");
        let token = encode(
            &Header::new(Algorithm::HS256),
            &claims,
            &EncodingKey::from_secret(b"super-secret"),
        )
        .unwrap();
        assert!(matches!(
            verifier.verify(&token),
            Err(AppError::Unauthorized(_))
        ));
    }
}
