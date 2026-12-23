# Changelog

## [1.0.8] - 2026-12-23
### Fixed
- Matched the `ResetRail` left-edge `Now` line color to each bar's green/yellow/red urgency tone so it no longer renders as a clashing blue stripe.

### Changed
- Revamped `/sign-in`, `/sign-up`, `/forgot-password`, and `/reset-password` with a shared `AuthShell` header, dark-mode-friendly visual/info panel, interactive step tabs (`1. Account`, `2. Security`, `3. Avatar`), live password length meter, and clean placeholders.

## [1.0.7] - 2026-12-23
### Changed
- Synced the Dashboard header **I hit my limit** button (left of **Add timer**) with the active Reset Rail mode (`5-hour` vs. `Weekly`), showing **Weekly timer running** / **Monthly timer running** when all weekly/monthly limits already have active countdowns, or opening the in-place reset modal when ready.
- Color-coded `ResetRail` cooldown bars and mobile countdowns by remaining time: green (`< 1/3` remaining), yellow (`1/3`–`2/3`), and red (`>= 2/3` remaining).
- Added **I hit my limit** action on Dashboard **Weekly** and **Monthly** timer rows that opens an in-place 12-hour `DateTimePicker` modal with Yes/No confirmation (`PUT /api/agents/[id]/limits/[limitId]`).
- Added a **Blocked by Weekly/Monthly** badge on Ready 5-hour rows when a higher-tier cap on the same agent is still cooling.
- Organized row action icon buttons (`Bell`, `Pencil`, `Trash2`) into a grouped pill and added informative `<Tooltip>` icons across the Dashboard header, Timers section, and Alerts panel.

## [1.0.6] - 2026-12-23
### Changed
- Updated `DateTimePicker` to 12-hour format (`1`–`12`) with `AM` / `PM` toggle buttons and 12-hour display formatting.
- Added the **I hit my limit** button to the Dashboard header to start the next ready 5-hour cooldown window (matching the homepage interactive demo).

## [1.0.5] - 2026-12-23
### Fixed
- Portaled `ComboboxSelect` and `DatePicker`/`DateTimePicker` popovers to `document.body` (`position: fixed` with viewport collision flipping) so they are never clipped by `overflow-hidden` cards in the Add/Edit Agent wizard.

### Changed
- Replaced the native `<select>` timezone dropdown with a searchable shadcn-styled `ComboboxSelect` popover (`client/src/Components/Ui/ComboboxSelect.tsx`) supporting **Custom timezone...** entry in Settings and the Add/Edit Agent wizard.
- Replaced native `<input type="date">` and `<input type="datetime-local">` controls with custom shadcn-styled `DatePicker` and `DateTimePicker` calendar/time popovers (`client/src/Components/Ui/DateTimePicker.tsx`) in `AgentWizard` and `AgentDetailView`.
- Added per-section helper descriptions and `Tooltip` info icons across `SettingsView` (Profile, Timezone & Alerts, Soon lead times, and Change Password).
- Wired `AgentWizardSkeleton` (`SkeletonCrossfade`) into `AgentWizard` so `/agents/new` and `/agents/[id]/edit` show component-matched skeletons while loading.

## [1.0.4] - 2026-12-23
### Fixed
- Fixed overlapping limit bars/text in `ResetRail` when an agent has multiple limits in the same view mode (e.g. Antigravity Gemini models + Claude & GPT models) by rendering one track row per limit.
- Disabled dragging, selection, right-click saving, and direct image clicks across all `<img>` elements via `globals.css`.

### Changed
- Added Yes/No confirmation (`ConfirmDialog`) before deleting an agent on the Dashboard.
- Replaced the plain timezone text field in Settings with a dropdown of IANA timezones plus a **Custom timezone...** option that reveals a text input.
- Converted the header notification bell into a social-style dropdown overlay (capped at 5 items with click-to-open `/notifications`, **Read more** link, and **Clear** action), and added **Clear notifications** (`DELETE /api/notifications`, persisted in database) to both the overlay and `/notifications` page with Yes/No confirmation.

## [1.0.3] - 2026-12-23
### Fixed
- Centered the moon/sun icons inside `ThemeSwitch` on both mobile and desktop (`inline-grid grid-cols-2` with exact `3px` padding and `24px` thumb offset).
- Removed the mismatched background fill on the `CommandMenu` search input so it blends with the dialog surface.
- Added responsive per-container skeletons (`PageSkeletons.tsx`) across Dashboard, Embeds, Notifications, Settings, Agent Detail, and Agent Wizard routes and loading states.

### Changed
- Added an explicit one-time warning and **Download JSON** export button when creating a widget token in `EmbedsView`.
- Added a spinner and progress toast (`toast.loading` -> `toast.success`/`toast.error`) on the timer notification bell toggle, plus a secondary background fill on timer Edit buttons.
- Added Yes/No confirmation dialogs (`ConfirmDialog`) for profile, preferences, password, reset time, and alert updates.

## [1.0.2] - 2026-12-23
### Fixed
- Persisted `MockWorkspace` and `MockWidgetToken` (hashed token + `prefix`) in Supabase Postgres (`0003_mock_workspace` migration with RLS), added per-user async locking + conditional persistence in `MockAgentApi`, and set `Cache-Control: no-store, max-age=0` on `/api/agents`, `/api/agents/[id]`, and `/api/widgets` so agents and widget tokens survive refreshes and restarts.
- Added `400`/`409` validation in `MockAgentApi.startLimit`, double-click guards (`starting`/`busy`), and server error message surfacing for the `"Start window"` action.
- Rewrote `Tooltip` to render in a `document.body` portal with `position: fixed`, viewport collision clamping (`max-w-[min(280px,calc(100vw-24px))]`), zero layout shift, and tap-to-open support on touch screens.
- Centralized Antigravity plan/limit rules in `client/src/Lib/Limits/AntigravityRules.ts` (`free`, `ai-plus`, `ai-pro`, `ai-ultra`), hid 5-hour and Claude/GPT controls on Free/AI Plus, added non-destructive legacy migration, and aligned `server/src/Seed/Presets.json`.

### Changed
- Added centralized Motion configuration (`client/src/Lib/Motion.ts`) and reusable primitives (`PageTransition`, `SkeletonCrossfade`, `AnimatedList`, `AnimatedListItem`, `SlidingIndicator`, `ActionButton`, `ResetReadyPulse`) respecting `prefers-reduced-motion` and animating `transform`/`opacity` and `layout`.
- Added sliding indicators on sidebar navigation, Reset Rail mode switch, wizard preset/plan selectors, `Switch`, and `ThemeSwitch`; added Start-button-to-countdown morph, timeline bar growth from `Now`, and one-shot `Ready` logo pulse.
- Replaced placeholder SVGs with official brand assets (`client/public/brand/idledesk-icon.png`, `home-hero.png`, `auth-visual.png`), resized favicons/Apple/manifest icons (`icon.png`, `apple-icon.png`, `favicon.ico`, `icon-192.png`), and added `client/public/og/*.png` social previews.
- Added `NEXT_PUBLIC_SITE_URL` (`metadataBase`), Google Search Console verification tag, per-page canonical/Open Graph/Twitter metadata (`client/src/Lib/Seo.ts`), `noindex` on private/auth/embed routes, `sitemap.ts`, `robots.ts`, `WebSite`/`SoftwareApplication` JSON-LD on `/`, and three guide pages (`/guides/claude-code-limits`, `/guides/cursor-limits`, `/guides/antigravity-limits`).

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
