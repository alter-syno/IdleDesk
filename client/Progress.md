# IdleDesk Client Progress

- [x] 1. Scaffold with Bun, Tailwind, shadcn, strict TS, lint, `.gitignore`, `.env.example`. Check: `bun run build`.
- [x] 2. `Lib/Config` with Zod env validation. Check: removing a variable gives a clear error.
- [x] 3. Design tokens and app shell: left sidebar (drawer on mobile), top bar, command menu, theme switch. Check: 320px and 1440px.
- [x] 4. `Types/Contract.ts`, AgentApi interface, MockAgentApi with realistic data for every endpoint and state. Check: typecheck.
- [ ] 5. Prisma schema, migration, RLS. Check: migration applies (schema & migration SQL created, `prisma generate` & `prisma validate` passed; `prisma migrate deploy` pending live DB).
- [x] 6. Auth: Google and credentials, JWT sessions that compare sessionVersion. Password at least 12 characters, Argon2id. Check: sign up, sign in, sign out.
- [x] 7. Email verification and password reset: hashed single-use tokens (verify 24h, reset 30m), same reply whether the account exists or not. Reset increases sessionVersion. Google links to a password account only after the password is confirmed.
- [x] 8. Security: RateLimit service with atomic upsert (sign-in 5 per 15 min per email and IP, sign-up and reset 3 per hour, mutations 60 per minute, values from env or config), Zod on every input, origin check, CSP, HSTS, nosniff, frame deny. Check: 6th bad sign-in gets 429.
- [x] 9. Signed Cloudinary upload: PNG, JPEG, WEBP, max 2 MB, no SVG, per-user folder, server sets the restrictions.
- [x] 10. Dialog components: PasswordInput with show/hide, ConfirmDialog, ReauthDialog, toasts.
- [x] 11. Dashboard: "Available now" and "Cooling down", live countdown, soonest first, badge "5-hour", "Weekly" or "Monthly", "Today" and "Soon" markers.
- [x] 12. Add and edit agent in 3 steps: preset and plan; name, logo, purchase date; reset times and timezone. Show only the fields that plan needs. Validate that reset times are in the future.
- [x] 13. Agent detail: limit cards, "Start window", edit time, alerts toggle, delete. Handle `?start=`.
- [x] 14. Notifications page with unread badge, and Unsubscribe page.
- [x] 15. Settings: profile, photo, password, timezone, alert preferences, delete account.
- [x] 16. Embeds page, `/embed/[token]` (refresh every 60s, light and dark, framing allowed on this route only), `/api/widget/[token]` JSON, iframe snippet, Scriptable script, Android web-widget steps, PWA manifest.
- [x] 17. Landing page: headline, one product screenshot style preview, three short features, sign-up button.
- [x] 18. Motion pass, loading, empty and error states, keyboard check, reduced motion.
