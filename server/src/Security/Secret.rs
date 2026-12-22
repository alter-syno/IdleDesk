use sha2::{Digest, Sha256};
use subtle::ConstantTimeEq;

pub fn constant_time_eq(a: &str, b: &str) -> bool {
    let hash_a = Sha256::digest(a.as_bytes());
    let hash_b = Sha256::digest(b.as_bytes());
    hash_a.ct_eq(&hash_b).into()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn constant_time_compare_works() {
        assert!(constant_time_eq("secret-123", "secret-123"));
        assert!(!constant_time_eq("secret-123", "secret-124"));
        assert!(!constant_time_eq("short", "much-longer-secret"));
    }
}
