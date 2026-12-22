<p align="center">
  <img src="client/public/Brand/IdleDeskWordmark.svg" alt="IdleDesk" height="48" />
</p>

<p align="center">
  <a href="https://github.com/alter-syno/IdleDesk/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/alter-syno/IdleDesk/ci.yml?branch=main&label=CI&style=flat-square" alt="CI Status" /></a>
  <a href="https://github.com/alter-syno/IdleDesk/releases"><img src="https://img.shields.io/github/v/release/alter-syno/IdleDesk?style=flat-square&color=5BB8FF" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-000000?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/Rust-axum-000000?style=flat-square&logo=rust" alt="Rust axum" />
  <img src="https://img.shields.io/badge/Docker-Ready-5BB8FF?style=flat-square&logo=docker&logoColor=000000" alt="Docker Ready" />
</p>

# IdleDesk

Open source, self-hostable tracker for AI coding agent limit resets (Claude Code, Codex, Cursor, Antigravity, and custom agents), with live countdowns, in-app and email alerts, and an embeddable timer widget.

---

## Table of Contents
1. [Features](#features)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Quick Start (Self-Hosting & Cross-OS)](#quick-start-self-hosting--cross-os)
5. [Local Development](#local-development)
6. [Environment Variables](#environment-variables)
7. [API Contract & Limit State Machine](#api-contract--limit-state-machine)
8. [QA & CI/CD Pipeline](#qa--cicd-pipeline)
9. [Deploying to Vercel & Render (Free Tier)](#deploying-to-vercel--render-free-tier)
10. [Security Model & Limitations](#security-model--limitations)
11. [Backup & Restore](#backup--restore)
12. [Contributing & License](#contributing--license)

---

## Features
- **Live countdown dashboard:** Separates **Available now** and **Cooling down** limits, sorted soonest first, with `5-hour`, `Weekly`, and `Monthly` badges plus `Today` and `Soon` markers.
- **3-step agent wizard:** Preset plans for Claude Code, Codex, Cursor, Antigravity, and custom agents; custom logos via Cloudinary (or letter tiles when unconfigured).
- **In-app & email alerts:** 60-second in-app polling, unread badge, quiet hours, daily email cap, and 3-tone Brevo HTML/text email templates (formal, witty, productive) with one-click unsubscribe and `?start=` window links.
- **Embeddable timer widget:** Read-only `/embed/[token]` route (light & dark, 60s refresh, framing allowed on embed route only), `/api/widget/[token]` JSON feed, iOS Scriptable snippet, Android web-widget steps, and PWA manifest.
- **Privacy & security:** AES-256-GCM field encryption in MongoDB, 60-second EdDSA JWTs between Next.js and Rust, Argon2id password hashing (12+ chars), Prisma Row Level Security on Postgres, and atomic rate limiting.

---

## Architecture
```mermaid
flowchart LR
  Browser["Browser / Embed Widget"] -->|HTTPS + Session Cookie| Next["Next.js Client (Vercel: idledesk.vercel.app)"]
  Next -->|Prisma + RLS| Postgres["Postgres (Supabase)"]
  Next -->|EdDSA Bearer JWT (60s exp)| Rust["Rust / axum Server (Render Free: idledesk.onrender.com)"]
  Rust -->|AES-256-GCM Encrypted Docs| Mongo["MongoDB Atlas"]
  Rust -->|HTTPS API| Brevo["Brevo Email"]
  Browser -->|Signed Upload| Cloudinary["Cloudinary"]
  Cron["External Cron (5m)"] -->|POST /v1/internal/tick| Rust
```

---

## Tech Stack
- **Frontend / BFF (`client/`):** Next.js 16 (App Router, `standalone`), TypeScript (strict), Bun, Tailwind CSS v4, shadcn/ui, `motion/react`, Auth.js v5 (`next-auth`), Prisma, `@node-rs/argon2`, Zod, Vitest, Playwright, Prettier.
- **Backend (`server/`):** Rust (edition 2024), axum, tokio, MongoDB driver, `jsonwebtoken` (EdDSA), `aes-gcm`, `garde`, `chrono` + `chrono-tz`, `tower-http`, `reqwest` (Brevo).
- **Databases:** PostgreSQL (Supabase / Docker) for auth/accounts/rate limits; MongoDB (Atlas / Docker) for encrypted agents, limits, notifications, preferences, and widget tokens.

---

## Quick Start (Self-Hosting & Cross-OS)
Full self-hosting guide: [docs/SelfHosting.md](docs/SelfHosting.md).

### OS Prerequisites
- **Windows (WSL2):** Enable Docker Desktop with WSL2 backend and run inside WSL2 or PowerShell. `.gitattributes` enforces LF line endings for Linux containers.
- **macOS:** Install Docker Desktop or OrbStack (`brew install --cask docker` or `orbstack`).
- **Linux / Arch Linux:** Install Docker & Compose (`sudo pacman -S docker docker-compose` on Arch), start the service (`sudo systemctl enable --now docker`), and add your user to `docker` (`sudo usermod -aG docker $USER`).

### Run with Docker Compose
```bash
bun run scripts/Setup.ts
docker compose up -d --build
```
Open `http://localhost:3000`. To also expose Postgres (`5432`), MongoDB (`27017`), and the Rust server (`8080`) locally:
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

---

## Local Development
1. **Generate Ed25519 keys & secrets** (see [docs/Setup.md](docs/Setup.md) or run `bun run scripts/Setup.ts`).
2. **Start the Rust server (`server/`):**
   ```bash
   cd server
   cargo run
   ```
3. **Start the Next.js client (`client/`):**
   ```bash
   cd client
   bun install
   bunx prisma migrate deploy
   bun run dev
   ```
   Set `API_MODE=mock` in `client/.env` to develop UI flows without the Rust server, or `API_MODE=http` with `API_URL=http://localhost:8080` for full-stack local development.

---

## Environment Variables
See [.env.example](.env.example), [client/.env.example](client/.env.example), and [server/.env.example](server/.env.example).

| Variable | Scope | Required | Description |
| --- | --- | --- | --- |
| `APP_NAME` / `NEXT_PUBLIC_APP_NAME` | Both | Yes | Product display name (`IdleDesk`) |
| `APP_URL` / `ALLOWED_ORIGIN` | Both | Yes | Public frontend URL (`https://idledesk.vercel.app`) |
| `DATABASE_URL` / `DIRECT_URL` | Client | Yes | Postgres pooled & direct connection strings |
| `AUTH_SECRET` | Client | Yes | Auth.js v5 session encryption secret |
| `API_MODE` / `API_URL` | Client | Yes | `mock` or `http`, and Rust API URL (`https://idledesk.onrender.com`) |
| `JWT_PRIVATE_KEY` | Client | When `http` | Single-line base64 Ed25519 PKCS#8 private PEM |
| `JWT_PUBLIC_KEY` | Server | Yes | Single-line base64 Ed25519 SPKI public PEM |
| `JWT_ISSUER` / `JWT_AUDIENCE` | Both | Yes | Must match between client and server |
| `MONGODB_URI` / `MONGODB_DB` | Server | Yes | MongoDB connection string & database name |
| `DATA_KEY` / `DATA_KEY_VERSION` | Server | Yes | 32-byte base64 AES-256-GCM key & version |
| `TOKEN_SECRET` / `TICK_SECRET` | Server | Yes | Secrets for unsubscribe tokens & `/v1/internal/tick` |
| `TICK_INTERVAL_SECONDS` | Server | Yes | `0` on Render Free (external cron), `60` on always-on hosts |
| `EMAIL_DAILY_CAP` / `TRUSTED_PROXY_HOPS` | Server | Yes | Daily email cap (`300`) and reverse-proxy hop count (`1`) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Client | Optional | Google OAuth (hidden if unset) |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | Both | Optional | Signed avatar/logo uploads (letter tiles used if unset) |
| `BREVO_API_KEY` / `SENDER_EMAIL` / `SENDER_NAME` / `EMAIL_LOGO_URL` | Both | Optional | Email alerts & verification/reset emails |
| `ALLOW_SIGNUP` / `ALLOW_UNVERIFIED_SIGNUP` | Client | Optional | Toggle public registration & unverified sign-up |

---

## API Contract & Limit State Machine
The full contract is defined in [docs/Contract.md](docs/Contract.md).
- **Browser → Next.js (`/api/*`) → Rust (`/v1/*`):** The browser never calls the Rust server directly.
- **Limit transitions:**
  - `FIVE_HOUR` (`FIRST_USE` or `FIXED`): transitions to `READY` (`nextResetAt = null`) when time passes; never auto-restarts.
  - `WEEKLY` (`FIXED`): advances +7 days at the same local clock time (DST-safe via `chrono-tz`).
  - `MONTHLY` (`FIXED`): advances +1 calendar month clamped to the month's last day while preserving the original day.

---

## QA & CI/CD Pipeline
All QA scripts and pipeline documentation live in [ci/](ci/README.md) and [.github/workflows/](.github/workflows/):
- **CI ([ci.yml](.github/workflows/ci.yml)):** Runs Prettier format check, ESLint, TypeScript strict check, Vitest unit/security tests, Next.js build, Playwright E2E (320px, 768px, 1440px, `/embed/[token]`, `/api/*` 401), Rust `fmt`/`clippy`/`test`, Docker builds (`client/` & `server/`), and Gitleaks secret scanning.
- **CD ([cd.yml](.github/workflows/cd.yml)):** Triggers Render deploy hook, runs deliberate production `prisma migrate deploy`, deploys `client/` to Vercel production, and creates GitHub Releases on `v*` tags.
- **Scheduler Cron ([tick.yml](.github/workflows/tick.yml)):** Calls `POST https://idledesk.onrender.com/v1/internal/tick` every 5 minutes for Render Free Tier.
- **QA Report:** See [docs/QaReport.md](docs/QaReport.md) and [docs/ReleaseProgress.md](docs/ReleaseProgress.md).

---

## Deploying to Vercel & Render (Free Tier)
1. **Server on Render Free (`https://idledesk.onrender.com`):**
   - Deploy with [render.yaml](render.yaml) (`plan: free`, `runtime: docker`, `rootDir: server`, `healthCheckPath: /v1/health`, `TICK_INTERVAL_SECONDS=0`).
   - Add secret env vars in Render Dashboard (`MONGODB_URI`, `JWT_PUBLIC_KEY`, `DATA_KEY`, `TOKEN_SECRET`, `TICK_SECRET`, and optional `BREVO_*` / `CLOUDINARY_CLOUD_NAME`).
   - Enable `.github/workflows/tick.yml` (set `TICK_SECRET` in GitHub Actions secrets) or an external cron to `POST https://idledesk.onrender.com/v1/internal/tick` every 5 minutes with `Authorization: Bearer <TICK_SECRET>`.
2. **Client on Vercel (`https://idledesk.vercel.app`):**
   - Set Root Directory to `client` (uses [client/vercel.json](client/vercel.json): `bun install`, `bun run build`).
   - Configure `APP_URL=https://idledesk.vercel.app`, `API_MODE=http`, `API_URL=https://idledesk.onrender.com`, Postgres URLs, `AUTH_SECRET`, `JWT_PRIVATE_KEY`, and optional OAuth/Cloudinary/Brevo variables.
   - Add Google OAuth redirect URI: `https://idledesk.vercel.app/api/auth/callback/google`.
   - Run `bunx prisma migrate deploy` deliberately against production before promoting—never run migrations from preview builds.

---

## Security Model & Limitations
- **Security:** See [SECURITY.md](SECURITY.md) and [docs/QaReport.md](docs/QaReport.md). Every query filters by `userId`, Postgres tables enforce RLS, and MongoDB sensitive fields are encrypted with AES-256-GCM.
- **Limitations:** Users enter their own reset times shown in each AI coding tool; built-in presets reflect plans checked in December 2026 and may age as providers change tiers.

---

## Backup & Restore
> **Important:** Back up `DATA_KEY`. Losing `DATA_KEY` makes all encrypted agent and recipient records in MongoDB permanently unreadable.

See [docs/SelfHosting.md](docs/SelfHosting.md) for `pg_dump` and `mongodump` backup commands.

---

## Contributing & License
- Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) before opening a PR.
- Licensed under [MIT](LICENSE).
