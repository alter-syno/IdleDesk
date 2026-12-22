# IdleDesk API contract
The source of truth between `client/` and `server/`. Change it only with the owner's approval.
Flow: Browser -> Next.js route handlers (`/api/...`) -> Rust API (`/v1/...`). The browser never calls Rust.

Auth between servers: Next.js sends `Authorization: Bearer <jwt>`. Algorithm EdDSA. Claims `sub` (user id), `iss`, `aud`, `iat`, `exp` (iat + 60), `jti`.

JSON is camelCase. Times are UTC ISO 8601. Timezones are IANA names.

```ts
type LimitType = "FIVE_HOUR" | "WEEKLY" | "MONTHLY";
type Anchor = "FIXED" | "FIRST_USE";
type Status = "COOLING" | "READY";
type Kind = "TODAY" | "SOON" | "RESET";

interface Limit { id: string; type: LimitType; scope: string; anchor: Anchor; windowMinutes: number | null; nextResetAt: string | null; status: Status; alertsEnabled: boolean }
interface Agent { id: string; name: string; presetKey: string; plan: string; logoUrl: string | null; purchaseDate: string; limits: Limit[] }
interface Preset { key: string; label: string; logoUrl: string | null; plans: { key: string; label: string; limits: { type: LimitType; scope: string; anchor: Anchor; windowMinutes: number | null; optional: boolean }[] }[] }
interface Notification { id: string; agentId: string; limitId: string; type: LimitType; kind: Kind; message: string; createdAt: string; readAt: string | null }
interface Preferences { timezone: string; emailEnabled: boolean; inAppEnabled: boolean; soonMinutes: Record<LimitType, number>; quietHours: { start: string; end: string } | null }
interface Widget { id: string; label: string; createdAt: string; token?: string }
interface PublicWidget { items: { agentName: string; logoUrl: string | null; type: LimitType; scope: string; nextResetAt: string | null; status: Status }[] }
interface ApiError { error: { code: string; message: string; fields?: Record<string, string> } }
```

| Method and path | Body | Returns |
| --- | --- | --- |
| GET /v1/health | | 200 |
| GET /v1/presets | | Preset[] |
| GET /v1/agents | | Agent[] |
| POST /v1/agents | name, presetKey, plan, logoUrl, purchaseDate, limits[] (type, scope, nextResetAt) | 201 Agent |
| GET, PATCH, DELETE /v1/agents/{id} | PATCH: any create field | Agent, or 204 |
| POST /v1/agents/{id}/limits/{limitId}/start | startedAt optional, not in future | Agent |
| PUT /v1/agents/{id}/limits/{limitId} | nextResetAt, alertsEnabled | Agent |
| GET /v1/notifications | cursor optional | { items, nextCursor } |
| POST /v1/notifications/{id}/read | | 204 |
| GET, PUT /v1/preferences | Preferences | Preferences |
| PUT /v1/recipient | email, displayName | 204 |
| GET, POST /v1/widgets | label | Widget[] or Widget (token only on create) |
| DELETE /v1/widgets/{id} | | 204 |
| GET /v1/public/widgets/{token} | no JWT | PublicWidget |
| POST /v1/public/unsubscribe | token (signed, in email) | 204 |
| DELETE /v1/account | | 204 |
| POST /v1/internal/tick | header `Authorization: Bearer <TICK_SECRET>` | { processed } |

Errors: 400 invalid, 401 no auth, 404 missing or owned by someone else, 409 conflict, 429 rate limited.
Email links: `{APP_URL}/agents/{agentId}?start={limitId}` (needs sign-in, shows a confirm dialog) and `{APP_URL}/unsubscribe?token=...` (acts only after a button press).

Limit state machine:
| Case | Behavior |
| --- | --- |
| Start FIVE_HOUR | nextResetAt = startedAt + windowMinutes, status COOLING |
| FIVE_HOUR time passes | status READY, nextResetAt = null. Never repeats by itself |
| WEEKLY time passes | add 7 days at the same local clock time (DST safe), stays COOLING |
| MONTHLY time passes | add 1 calendar month, clamp to last day, keep the original day |
| User edits time | the user's value wins over preset defaults |

Purchase date is information only. It never sets a weekly reset.

Key format: `JWT_PRIVATE_KEY` and `JWT_PUBLIC_KEY` are the PEM files encoded as single-line base64.