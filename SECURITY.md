# Security Policy

## Reporting a Vulnerability
Please do **not** open a public GitHub issue for security vulnerabilities.
Instead, use GitHub's private Security Advisory ("Report a vulnerability" in the Security tab) or contact the repository maintainer directly with steps to reproduce.

## Security Architecture Summary
- Short-lived (60s) EdDSA JWTs between Next.js and Rust.
- AES-256-GCM field encryption at rest in MongoDB.
- Argon2id password hashing (minimum 12 characters) and single-use SHA-256 hashed verification/reset tokens.
- Postgres Row Level Security enabled on all Prisma tables.
- Strict same-origin checks, CSP, HSTS, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY` (except `/embed/[token]`).
