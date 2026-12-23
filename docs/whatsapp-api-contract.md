# WhatsApp portal integration — proposed contract

The frontend is implemented at `#whatsapp`, with a separate final navigation item.
These endpoints and provider integration are **proposed, not implemented**.
No core scoring, dispatch, database migrations or production settings were changed.

## Transport

Same-origin `/api/portal/whatsapp`, authenticated session cookie, JSON, `Cache-Control:
no-store`. The portal sends `credentials: same-origin` and a 10-second timeout.
Bootstrap returns an in-memory `csrfToken`; all mutations send `X-CSRF-Token`.
The backend must enforce authentication, bank scope, role authorization, capability
checks and CSRF for every endpoint. Frontend permissions are presentation controls.

| Method and suffix | Request | Result |
| --- | --- | --- |
| GET `?bank=<scope>` | Requested permitted bank scope | `{schemaVersion:1, environment:"production", csrfToken, providers, connections}` |
| POST `/sessions` | `{providerId, connectionId?, bank}` | Connection session |
| GET `/sessions/:id` | — | Latest session, polled while pending |
| POST `/sessions/:id/refresh` | `{}` | New session and expiry; invalidate previous QR |
| DELETE `/sessions/:id` | — | JSON acknowledgement; cancel pending session |
| GET `/connections/:id/destinations` | — | `{destinations:[{id,name,access}]}` |
| GET `/connections/:id/configuration` | — | Saved configuration |
| PUT `/connections/:id/configuration/destinations` | `{destinationIds,revision}` | New configuration, `enabled:false` |
| PUT `/connections/:id/configuration/automation` | `{enabled,revision}` | New configuration |
| POST `/connections/:id/disconnect` | `{}` | Updated connection; pause automation atomically |
| POST `/connections/:id/test-messages` | `{destinationIds,revision,requestId}` | Test result, initially pending/accepted |
| GET `/test-messages/:requestId` | — | Latest test result |

DTO types are in `src/whatsapp-service.ts`. Dates are ISO instants. IDs are stable
opaque identifiers, never group names. Revisions are opaque concurrency tokens.

- Provider: `id`, `name`, `capabilities` with explicit boolean `qrLogin`, `groups`,
  `automaticMessages`, `testMessages`. Unsupported operations stay unavailable.
- Connection: `id`, `providerId`, `bankId`, `displayName`, `maskedPhone`,
  `status` (`connected`, `disconnected`, `reconnect-required`, `failed`,
  `unavailable`), `lastActivityAt`. Return masked phone numbers only.
- Session: `id`, `providerId`, `state` (`waiting-qr`, `waiting-scan`, `authorizing`,
  `connected`, `expired`, `failed`, `cancelled`), `expiresAt`, `qrImageDataUrl`,
  `connection`, `instructions:string[]`. `waiting-scan` requires a valid backend
  PNG data URL (under 2 MB); other states return `qrImageDataUrl:null`. Confirmed
  sessions return their connected account. IDs must be bound to the caller,
  scope, provider and reconnect target. Cancel/expiry must revoke pending sessions;
  cancellation must never disconnect an already confirmed account.
- Configuration: `connectionId`, `destinationIds:string[]`, `enabled:boolean`,
  `revision`, `updatedAt`, `lastTest:null|TestResult`. Keep destination selections
  across reconnects, but reconnect and selection changes leave automation paused.
- Destination: `id`, `name`, `access:"available"|"lost"`. Duplicate names are valid;
  IDs must be unique. Revalidate access on save, enable and test. Lost access must
  pause affected delivery and remain visible for review.
- Test result: `requestId`, `connectionId`, `destinationIds`, `status` (`pending`,
  `accepted`, `delivered`, `failed`, `unknown`), `updatedAt`. Persist request IDs
  idempotently per scope/account and reject mismatched reuse. Accepted is not proof
  of delivery; only return delivered with provider confirmation for the complete
  selected destination set. Retain the latest result for reopening/reload.

Errors use HTTP status plus `{code}`: `disconnected`, `unsupported`, `conflict`,
`destination-lost`; 401/403 indicate forbidden, 404/501/502/503 unavailable. Other
errors are sanitized to a generic failure. Missing/non-JSON endpoints show
unavailable and never fall back to simulated production success.

The frontend never retries a test POST automatically. On an uncertain outcome,
check the existing request ID with GET before allowing another deliberate send.
Provider acceptance with a lost response requires server-side reconciliation;
internal idempotency alone cannot guarantee the provider displays no duplicate.
Configuration updates should compare revisions atomically; refresh after conflict.

## Separation of states

Connection, saved destinations and automation enablement are independent. Enabling
this channel does not enable fraud scoring, financial enforcement, or production
alert dispatch. Those integrations require separate backend work and authorization.
Production credentials/access tokens remain server-side. QR payloads/session IDs
are transient browser memory only, never storage or logs. Backend session TTL must
also clean up after a browser disappears before cancellation completes.

## Local demo and verification

Development mode offers an explicitly labeled in-memory demo. Simulate scan,
expiry, failure, empty groups, lost access and test outcomes from the page controls.
The demo generates no QR and sends no external messages. Production builds remove
the demo option and require real endpoints. Refresh resets demo records.

Use `pnpm test:whatsapp`, `pnpm i18n:check`, `pnpm test:i18n`,
`pnpm exec tsc --noEmit`, `pnpm build`. The user-supplied WhatsApp SVG is copied to
`public/icons/whatsapp.svg`. Lao/English copy lives in `src/i18n/locales/translations.properties`; `src/i18n/README.md` documents editing.
