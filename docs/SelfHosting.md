# Self-Hosting IdleDesk

IdleDesk can run on any Linux server or local machine using Docker Compose.

## Requirements
- Docker and Docker Compose v2
- Bun (only needed to run `scripts/Setup.ts`, or you can create `.env` manually)
- At least 1 GB RAM

### OS-Specific Notes
- **Windows (WSL2):** Install Docker Desktop with the WSL2 backend enabled, and run commands inside a WSL2 terminal (Ubuntu/Arch/etc.) or PowerShell. `.gitattributes` enforces LF line endings so Linux containers build cleanly.
- **macOS:** Install Docker Desktop or OrbStack (`brew install --cask docker` or `orbstack`).
- **Linux / Arch Linux:** Install `docker` and `docker-compose` (`sudo pacman -S docker docker-compose` on Arch), enable the daemon (`sudo systemctl enable --now docker`), and add your user to the `docker` group (`sudo usermod -aG docker $USER`).

## Quick Start
1. Clone the repository and generate `.env`:
   ```bash
   bun run scripts/Setup.ts
   ```
   `scripts/Setup.ts` generates fresh random secrets, database passwords, and an Ed25519 key pair, sets `0600` permissions, and refuses to overwrite an existing `.env`.
2. Start the stack:
   ```bash
   docker compose up -d --build
   ```
3. Open `http://localhost:3000`.

For local development where you want Postgres (`5432`), MongoDB (`27017`), and the Rust server (`8080`) ports exposed:
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

## Environment Variables
| Variable | Required | Description |
| --- | --- | --- |
| `APP_NAME` / `NEXT_PUBLIC_APP_NAME` | Required | Product name shown in UI and emails |
| `APP_URL` / `ALLOWED_ORIGIN` | Required | Public URL of the client (`http://localhost:3000` locally, `https://...` in production) |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Required | Postgres credentials for Docker Compose |
| `DATABASE_URL`, `DIRECT_URL` | Required | Postgres connection strings for Prisma |
| `MONGO_INITDB_ROOT_USERNAME`, `MONGO_INITDB_ROOT_PASSWORD` | Required | MongoDB root credentials for Docker Compose |
| `MONGODB_URI`, `MONGODB_DB` | Required | MongoDB connection string and database name |
| `AUTH_SECRET` | Required | Auth.js session encryption secret |
| `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY` | Required | Single-line base64 Ed25519 PEM keys for client-to-server auth |
| `JWT_ISSUER`, `JWT_AUDIENCE` | Required | Must match between client and server |
| `DATA_KEY`, `DATA_KEY_VERSION` | Required | 32-byte base64 AES-256-GCM key for encrypting agent & recipient data |
| `TOKEN_SECRET`, `TICK_SECRET` | Required | Secrets for unsubscribe tokens and `/v1/internal/tick` |
| `TICK_INTERVAL_SECONDS` | Required | Background scheduler interval in seconds (default `60`) |
| `ALLOW_SIGNUP` | Optional | Set `false` to disable new registrations after creating your account |
| `ALLOW_UNVERIFIED_SIGNUP` | Optional | Set `true` to allow password sign-up when Brevo is not configured |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Optional | Google OAuth credentials (hidden if unset) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional | Image upload credentials (hidden if unset) |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `EMAIL_LOGO_URL` | Optional | Brevo email delivery (in-app alerts still work if unset) |

## Reverse Proxy & HTTPS
- `http://localhost:3000` works out of the box.
- Any non-localhost deployment **must** be served over HTTPS behind a reverse proxy (Caddy, Nginx, or Traefik) forwarding to port `3000`, with `APP_URL` and `ALLOWED_ORIGIN` set to your `https://` origin and `TRUSTED_PROXY_HOPS` set to match your proxy depth.

## Upgrading
```bash
git pull
docker compose up -d --build
```
The `migrate` service automatically runs `bunx prisma migrate deploy` before `client` starts.

## Backup and Restore
> **Important:** Back up your `.env` file—especially `DATA_KEY`. **Losing `DATA_KEY` makes all encrypted agent and recipient data in MongoDB permanently unreadable.**

- **Postgres:** `docker compose exec postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > postgres.sql`
- **MongoDB:** `docker compose exec mongodb mongodump --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive > mongo.archive`
