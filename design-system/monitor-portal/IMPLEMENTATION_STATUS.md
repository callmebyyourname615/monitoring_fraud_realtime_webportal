# Portal implementation status

## Live Core Integration Status (26 December 2026 — Delivery 87)

The portal is now wired to the live Core BFF (`/api/portal/v1/*` and `/api/portal/whatsapp/*`), locked to `Core connection` in production builds (`npm run build` removes demo controls and synthetic data generators), and consolidated into **12 active sidebar pages across 4 groups** (plus 2 embedded tabs):

| Group | Active Live Core Pages |
| --- | --- |
| Operations | `Overview`; `Realtime Monitor` (auto-play 2s live stream); `Monitors Member` (100% live Core `honest-animated-beam` network hub, zero duplicates, permanently pinned fixed left/right member slots, center-locked beam alignment, crisp fallback badge contrast, matte flat aesthetic, Green/Blue/Orange legend, inline Live Bank Detail Inspector); `Transactions` + Detail (Lao rule explanations + all 27 LAPNet bank logos incl. `ACLE`, `Umoney.MB`, `MJB`); `Reports & Analytics` (live Core aggregation + real UTF-8 CSV & printable PDF export) |
| Investigations | `Alerts` + Detail (live Core acknowledge / resolve / false-positive / case link + embedded `Cases` tab); `Relationships`; `Lists` (live watchlist/restriction mutations synced to `core-feedback.json`) |
| Governance | `Rules & policies` (58 official rules + adaptive `A001–A008`); `WhatsApp` (live WAHA Gateway + embedded `Alert Delivery Monitoring` tab) |
| Administration | `User Management`; `Health & rollout` |

- **Closed / Consolidated Pages:** 14 redundant/static pages (`Reconciliation`, `Reversal Monitoring`, `Member Bank Monitoring`, `SLA & Latency Monitoring`, `Notifications`, `Appeals`, `Accounts`, `Simulations`, `Approvals`, `Member reports`, `Labels`, `Models`, `Access`, `Audit`) are disabled via `disabledPages` and excluded from background polling.
- **Safety Invariants:** Strictly Zero-PII, `ALERT_ONLY` (`blockingEnabled: false`, `productionReady: false`), cross-bank-only (`EASYTAX` excluded). See [Plan/PORTAL_HANDOFF.md](../../Plan/PORTAL_HANDOFF.md) for current release hashes and commands.

---

## Historical Mock Implementation Status (19 December 2026 Archive)

Checked against actual routes on 19 December 2026. Models, Access and Audit are disabled at the user’s request: 23 main pages remain enabled across permitted identities. The 3 completed implementations are retained for later reactivation. `disabledPages` in `src/demo-data.ts` blocks every persona and list/detail URL through the shared visibility guard. **26/26 main Operations-demo pages
now have modernized mock interfaces; no legacy page branch remains.** Detail views
are included where records are inspectable. The separate Synthetic replay workspace
also remains available (one additional menu route).

| Workspace | Completed mock pages |
| --- | --- |
| Operations | Overview; Realtime Monitor; Transactions + Detail; Reconciliation + Detail; Reversal Monitoring + Detail; Member Bank Monitoring + Detail; SLA & Latency Monitoring + Route Detail; Reports & Analytics + Report Detail; Notification Center + Detail; Alert Delivery Monitoring + Delivery Detail |
| Investigations | Alerts + Detail; Cases + Detail; Appeals + Detail |
| Intelligence | Accounts + Detail; Relationships explorer; Lists + Detail |
| Governance | Rules & policies + Detail; Simulations + Detail; Approvals + Detail |
| Learning | Member reports + Batch Detail; Labels & Feedback + Detail; Models + Model Detail |
| Administration | User Management + User Detail + Create/Edit dialogs; Health & rollout + Service Detail; Access + Grant Detail; Audit + Event Detail |

## Remaining work in the authorized mock scope

**0 main pages left to modernize.** This is frontend/mock completion, not production
acceptance. Existing plan checkboxes have not been changed. APIs, live telemetry,
server-side member/role enforcement, SSO/MFA, durable audit, real approvals, model
training/validation and production deployment are separate integration phases.

Financial/investigation workflow commands remain read-only previews with shared toasts.
Notification reading metadata and User Management's demo directory can change locally;
neither changes financial records or provisions a real identity. Portal base
tokens are unchanged; semantic mint/amber/coral colors, Lucide icons, GSAP shared
motion and default Lao/optional English remain in use. English metadata narratives
follow the locale fallback policy documented in `src/i18n/README.md`.

Realtime Monitor now generates and accepts cross-bank requests only. Same-bank
records are excluded before admission, merging, rendering, counts and scoped detail
resolution. New visible transactions receive a three-second New marker, slide-in and
row tint; settlement updates keep the same request identity. Reduced motion uses a
static timed marker. Paused/focused/hidden reading still buffers updates.

Validation includes TypeScript, production build, browser route checks, scoped/role
denials, preview non-mutation, filter/focus restoration, new-arrival/settlement
identity, cross-bank-only routing and 375px list/detail checks. Existing bundle-size
advisories remain; no new backend connection is claimed.

Closure validation: all six personas deny Models/Access/Audit; all six tested list/detail deep links show the unavailable view; sidebar entries are absent. TypeScript and production build passed.

Reversal Monitoring was added as an authorized mock phase: 20 main routes implemented, 17 enabled, 3 intentionally disabled. See pages/reversals.md for source/scoping semantics and validation.

Member Bank Monitoring adds the twenty-first main implementation (18 enabled,
3 intentionally disabled). It uses independent, fixed bank telemetry and the
existing scoped reversal fixtures. It does not connect to banks or the live-style
transaction feed.

The portal-wide minimal-copy pass removes supporting UI prose from all page
implementations, details and dialogs, including the separate Replay workspace.
Primary data, status/field labels, record evidence and validation errors remain.
See pages/minimal-copy.md for scope and checks.

SLA & Latency Monitoring adds the twenty-second main implementation (19 enabled,
3 intentionally disabled). It monitors six directed mock routes, pooled response
percentiles, response timeouts and pending over illustrative SLA limits. See
pages/latency.md for thresholds, scoping and missing-data semantics.

Reports & Analytics adds the twenty-third main implementation (20 enabled,
3 intentionally disabled), plus the existing Login and separate Replay routes.
The page provides independently scoped daily cross-bank aggregates, report archives,
ready/processing/failed detail views and CSV/PDF preview dialogs. No export file or
backend report job is created. See pages/reports-analytics.md for scope and formulas.

Notification Center adds the twenty-fourth main implementation (21 enabled,
3 intentionally disabled), with scoped source-linked events, per-identity unread
counts and local reading controls. See pages/notifications.md.

User Management adds the twenty-fifth main implementation (22 enabled,
3 intentionally disabled). Eight fictional identities now include dedicated
LAPNET Admin and BCEL Bank Admin demos; Auditor has read-only directory access.
Create/edit/status actions update an in-memory directory with scoped activity and
self/last-admin protection. Provisioning and real authentication remain deferred.
See pages/user-management.md and run `pnpm test:users` for boundary tests.

Alert Delivery Monitoring adds the twenty-sixth main implementation (23 enabled,
3 intentionally disabled). Nine local jobs represent eight logical alerts, complete
stored candidate scores of exactly 100 and a separate alert-only decision fixture.
Delivery, acceptance, partial receipts, unknown outcomes and dead-letter observations
remain separate from payment outcomes. Retry/check actions are previews; no provider
is connected and no message is sent. See pages/alert-delivery.md and `pnpm test:delivery`.
