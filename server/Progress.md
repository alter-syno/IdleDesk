# IdleDesk Server Progress

- [x] 1. Cargo project, folders, Dockerfile (multi-stage, non-root), ignore files. Check: `cargo build`.
- [x] 2. Config struct with validation. Check: a missing variable stops startup with its name.
- [x] 3. Error type mapping to the ApiError shape, never exposing internals.
- [x] 4. JWT middleware: EdDSA only, check iss, aud, exp. Check with tests for expired and wrong algorithm.
- [x] 5. Mongo connection, models, indexes, encryption service. Check: round-trip test.
- [x] 6. Preset seed and `GET /v1/presets`.
- [x] 7. Agent repository, service, controller, validation (name 1-60, max 30 agents and 6 limits per agent, unknown fields rejected, logoUrl must be your Cloudinary host from env).
- [x] 8. Limit state machine as pure functions. Tests: DST change, 31st of month, late server, double start.
- [x] 9. Preferences, recipient, notifications.
- [x] 10. Widgets: 256-bit random token, store only the hash, return it once. Public endpoint returns the PublicWidget fields only.
- [x] 11. Scheduler service used by both `/v1/internal/tick` and an interval loop. Claim each delivery by inserting unique key `agentId:limitId:kind:resetAt`, so it never sends twice.
- [x] 12. Mailer (Brevo): HTML and plain text, escape all variables, batch alerts due together, respect quiet hours and daily cap, retry 3 times with backoff.
- [x] 13. Email templates: at least 3 variants per kind and limit type, formal, witty, productive. Every email states agent, limit type and local reset time. Example subject: "Claude Code is back at its desk". Include dashboard, "Start window" and unsubscribe links.
- [x] 14. Account deletion (all collections), unsubscribe.
- [x] 15. Hardening: per-IP and per-user rate limits, stricter on public routes, 64 KB body limit, request timeout, locked CORS, constant-time secret compare.
- [x] 16. Tests: user B gets 404 on user A's data; two parallel ticks send one email.
