# Changelog

## [1.0.0] - 2026-12-22
### Added
- Next.js App Router client (`client/`) with Auth.js v5 (Google + Argon2id credentials), Prisma RLS, dashboard countdowns, 3-step agent wizard, notifications, settings, and embeddable `/embed/[token]` timer.
- Rust/axum server (`server/`) with EdDSA JWT verification, MongoDB repositories with AES-256-GCM encryption, DST-safe/monthly-clamped limit state machine, atomic scheduler deliveries, and Brevo 3-tone email templates.
- Self-hosting Docker Compose stack, `scripts/Setup.ts`, Render free-tier (`render.yaml`) and Vercel (`client/vercel.json`) configs, Vitest, Playwright, Prettier, CI workflows, and Dependabot.
