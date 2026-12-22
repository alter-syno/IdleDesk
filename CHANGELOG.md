# Changelog

## [1.0.1] - 2026-12-22
### Fixed
- Fixed Google OAuth re-authentication in `ReauthDialog` and `EmbedsView` so OAuth users can create and revoke widget tokens without losing form state.
- Updated `verifyOrigin` to allow `APP_URL` and local `localhost`/`127.0.0.1` development origins.
- Added hashed widget token persistence in `MockAgentApi` and `await connection()` on `/embed/[token]` for live cross-origin iframe rendering.
- Removed personal local screenshot paths from Playwright E2E tests (`client/tests/E2e/App.spec.ts`).

### Changed
- Redesigned UI with Schibsted Grotesk typography, `#FFFFFF`/`#F3F4F6`/`#101114`/`#2452F5` color tokens, `8px`/`12px`/`20px`/`full` radii, and neutral dark mode.
- Added the interactive **Reset Rail** (`5-hour` and `Weekly` axis) on the Dashboard and Homepage demo (`"I hit my limit"`).
- Made the desktop sidebar collapsible (`expanded` / `icons-only`) with responsive mobile drawer, `N` shortcut, `Ctrl/Cmd+K` commands, and 5-second Undo on agent deletion.
- Added official SVG agent logos in `client/public/agents/`, `UserAvatar` initials fallback, `ProfilePictureEditor` (drag-and-drop, zoom/pan crop, replace/remove), and route `loading.tsx` skeletons.

## [1.0.0] - 2026-12-22
### Added
- Next.js App Router client (`client/`) with Auth.js v5 (Google + Argon2id credentials), Prisma RLS, dashboard countdowns, 3-step agent wizard, notifications, settings, and embeddable `/embed/[token]` timer.
- Rust/axum server (`server/`) with EdDSA JWT verification, MongoDB repositories with AES-256-GCM encryption, DST-safe/monthly-clamped limit state machine, atomic scheduler deliveries, and Brevo 3-tone email templates.
- Self-hosting Docker Compose stack, `scripts/Setup.ts`, Render free-tier (`render.yaml`) and Vercel (`client/vercel.json`) configs, Vitest, Playwright, Prettier, CI workflows, and Dependabot.
