# IdleDesk QA & Security Report

Date: 2026-12-22
Scope: `client/` (Next.js 16.5.3, Bun), `server/` (Rust/axum), and deployment configs (`render.yaml`, `client/vercel.json`, `docker-compose.yml`).

> No software is unhackable. This report documents verified automated checks, security controls, and items still requiring live production verification.

## Findings & Status

| ID | Finding / Control | Severity | Status | Notes |
| --- | --- | --- | --- | --- |
| QA-01 | Render free-tier background scheduler sleep behavior (`TICK_INTERVAL_SECONDS` previously required `>= 1`) | Medium | Fixed | Updated [Env.rs](server/src/Config/Env.rs) and [main.rs](server/src/main.rs) so `TICK_INTERVAL_SECONDS=0` disables the in-process loop on Render free tier while `POST /v1/internal/tick` remains active via external cron (`.github/workflows/tick.yml`). |
| QA-02 | Cross-user isolation (IDOR) | High | Verified (Unit/Integration) | Server `user_b_gets_404_on_user_a_data` and Client `MockAgentApi` isolation test pass. Live MongoDB/Postgres end-to-end check pending deployment. |
| QA-03 | JWT algorithm confusion & expiry | High | Verified (Unit) | `JwtVerifier` rejects non-EdDSA algorithms and expired tokens (`wrong_algorithm_is_rejected`, `expired_token_is_rejected`). |
| QA-04 | Security headers & framing policy | Medium | Verified (Playwright) | Verified `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `frame-ancestors 'none'` on `/` while `/embed/[token]` allows `frame-ancestors *`. |
| QA-05 | Input validation & disguised uploads | Medium | Verified (Vitest) | Enforces 12+ char passwords, rejects SVG avatars/uploads, restricts Cloudinary formats to `png,jpg,jpeg,webp` <= 2 MB, and rejects oversized agent payloads. |
| QA-06 | Render free-tier cold starts | Low | Mitigated | Client `HttpAgentApi` uses a 70s first-call timeout, retries idempotent `GET` requests only, and displays a "Waking the server" indicator. |
| QA-07 | Live OAuth, Brevo, Cloudinary, MongoDB & Postgres smoke test | Info | Pending Live Deploy | Requires live deployment to `https://idledesk.vercel.app` and `https://idledesk.onrender.com` with production secrets. |
| QA-08 | `bun audit` advisories (`next-auth@5.0.0-beta.30`, `prisma` CLI transitive `deepmerge-ts`/`effect`) | Medium | Mitigated | Upgraded `next-auth` from `beta.25` to `beta.30`. Email inputs are normalized/validated via Zod `emailSchema` before Auth.js, `getToken()` is unused, and `prisma` is dev-only. |
| QA-09 | Widget token creation blocked for Google OAuth users & cross-worker mock store isolation | High | Fixed | Fixed `ReauthDialog` Google session verification, `verifyOrigin` local host matching, SHA-256 hashed widget tokens, and `/embed/[token]` cross-origin iframe rendering (verified by Playwright E2E). |
| QA-10 | Personal local paths in E2E test file | Low | Fixed | Removed all hardcoded user-directory screenshot paths from `client/tests/E2e/App.spec.ts`. |
