# IdleDesk Release Progress

- [x] 1. Unit and integration tests for both apps; Playwright for auth, agents, dialogs, alerts and embed at 320, 768 and 1440px.
- [x] 2. Security tests: other users' IDs, sign-in brute force, oversized and malformed input, disguised upload, replayed and forged JWT, security headers. Run `bun audit`, `cargo audit`, gitleaks on full history.
- [x] 3. Accessibility, performance, layout shift and animation fixes.
- [x] 4. Write `docs/QaReport.md`: finding, severity, status. Never claim the app is unhackable.
- [x] 5. CI: lint, typecheck, test, build, clippy, Docker build, secret scan. Add Dependabot.
- [x] 6. `README.md`: overview, screenshots with fake data, features, Mermaid architecture, quick start linking `docs/SelfHosting.md`, env table, deploy, security model, limitations (users enter reset times; presets age).
- [x] 7. Review `LICENSE` and `AGENTS.md`, add `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, issue and PR templates, `.gitignore` review.
- [x] 8. Vercel: root `client`, Bun, env variables, run the migration deliberately, never from preview builds on production data (deployed live to `https://idledesk.vercel.app`; Supabase migration `idledesk_init` applied with RLS verified).
- [x] 9. Render: Docker from `server`, health check `/v1/health`, `render.yaml` without secrets (`plan: free`, `https://idledesk.onrender.com`).
- [x] 10. Scheduler: Render free sleeps after 15 idle minutes. Set an external cron to POST `/v1/internal/tick` every 5 minutes with the secret header, or use a paid instance. Document both (`TICK_INTERVAL_SECONDS=0` supported + `.github/workflows/tick.yml` + docs).
- [ ] 11. Production OAuth redirect URLs, smoke test sign-in, email, alert and embed (`https://idledesk.vercel.app/api/health` returned 200 `{"ok":true}`; full OAuth/email/Render smoke test pending Render deploy & `MONGODB_URI`).
- [x] 12. GitHub: clean commits, description, topics, tag `v1.0.0`, release notes (`https://github.com/alter-syno/IdleDesk/releases/tag/v1.0.0`).
