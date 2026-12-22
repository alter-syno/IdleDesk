# IdleDesk Integration Progress

- [x] 1. Save the contract below as `docs/Contract.md`. Compare every endpoint, field and error in both apps with it. Write mismatches in `docs/Progress.md`, then fix them one by one.
- [x] 2. Generate an Ed25519 key pair. Private key in client env only, public key in server env only. Do not commit them.
- [x] 3. Implement HttpAgentApi. Server side only. Set `API_MODE=http`. Keep the mock for tests. (Implemented `HttpAgentApi` & `Client.ts`; `client/.env` currently set to `API_MODE=mock` for local standalone testing until `server` + MongoDB are started.)
- [x] 4. Call `PUT /v1/recipient` after sign-in and profile changes.
- [x] 5. Account delete: MongoDB, then Cloudinary folder, then Supabase. Safe to retry after a partial failure.
- [x] 6. In-app alerts: poll every 60s, unread badge, toast, optional browser notification after the user allows it, Today and Soon banners.
- [x] 7. Cold starts: 70s timeout for the first call, retry GET only, show "Waking the server".
- [x] 8. `docker-compose.yml` with MongoDB, Postgres and server for local use.
- [x] 9. `docs/Setup.md`: how to get every env value (Google OAuth, Supabase pooled and direct URL, MongoDB Atlas, Brevo verified sender, Cloudinary).
- [ ] 10. Manual test, tick each: sign up; verify; add agent with custom logo; start window; force tick; one email; one in-app alert; embed shows it; unsubscribe; second user sees nothing; delete account. (Pending live DB/Docker/E2E run.)
- [x] 11. `client/Dockerfile`: multi-stage, Next.js standalone output, non-root user. Check: image builds and serves (`Dockerfile` created with `output: "standalone"`; `docker build` unverified without running Docker daemon).
- [x] 12. Root `docker-compose.yml` for self-hosting: client, server, MongoDB, Postgres, and a one-off migration service. Health checks, named volumes, restart policy, database ports not published, database passwords from env. Only the client port is public; the server stays on the internal network. Keep local-only overrides in `docker-compose.dev.yml`.
- [x] 13. Root `.env.example` listing every variable, marked required or optional.
- [x] 14. `scripts/Setup.ts` (Bun): creates `.env` with fresh random secrets and an Ed25519 key pair, sets file permissions, and never overwrites an existing `.env`.
- [x] 15. Optional services. A missing group disables its feature cleanly and the app still starts.
- [x] 16. `ALLOW_SIGNUP` env so an owner can close registration after creating their account.
- [x] 17. The interval loop handles timers on an always-on host, so no external cron is needed. The browser must work on `http://localhost`; require HTTPS for any other address and document a reverse proxy.
- [x] 18. Remove everything personal: my domains, emails, IDs and screenshots with real data. Scan git history for secrets.
- [x] 19. `LICENSE` (MIT unless I say otherwise), `docs/SelfHosting.md` (requirements, quick start, env table, upgrade, backup and restore including `DATA_KEY`, reverse proxy). State that losing `DATA_KEY` makes encrypted data unreadable.
- [x] 20. Copy the provided `AGENTS.md` to the repo root and correct any command or path that does not match the code.

## Task 1 Contract Comparison (`docs/Contract.md` vs `client/` and `server/`)
- `docs/Contract.md` matches the contract in `docs/Prompts/03-Integration.md`.
- Client (`src/Types/Contract.ts`, `src/Lib/Api/MockAgentApi.ts`, `src/Lib/Api/HttpAgentApi.ts`, `/api/*`) and Server (`src/Models/*.rs`, `src/Controllers/*.rs`) align on camelCase JSON, UTC ISO 8601 timestamps, EdDSA JWT claims, and `ApiError` shape.
