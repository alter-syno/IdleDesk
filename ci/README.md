# IdleDesk QA & CI/CD Pipeline

This directory holds the reusable QA scripts and pipeline documentation referenced by [.github/workflows/](../.github/workflows/).

## Structure
- `ci/Scripts/QaClient.sh` — Runs Prisma generate/validate, Prettier format check, ESLint, TypeScript strict check, Vitest unit/security tests, Next.js production build, and optional Playwright E2E (`RUN_E2E=1`).
- `ci/Scripts/QaServer.sh` — Runs `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test`, and release build verification.
- `.github/workflows/ci.yml` — Automated PR/push QA gates (Client + E2E, Server, Docker builds, Gitleaks secret scan).
- `.github/workflows/cd.yml` — Production deployment to Render Free (`server/`) and Vercel (`client/` with deliberate `prisma migrate deploy`), plus tag-based GitHub Releases (`v*`).
- `.github/workflows/tick.yml` — 5-minute external cron trigger for `POST /v1/internal/tick` on Render Free Tier.
