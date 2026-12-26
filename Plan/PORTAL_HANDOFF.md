# MonitorPortal — AI & Engineering Handoff (Delivery 86 packaged — 26 December 2026)

## Release & Sync Status
| Component | Version / Ref | Status |
| --- | --- | --- |
| **MonitorPortal Git (`main`)** | `dae5db8` (Delivery 86 source) | Pushed & verified (`tsc`, `i18n:check`, all 6 domain tests, `vite build` PASS) |
| **Core Repo (`core/mariadb-paged35` & `main`)** | `c4f3bf6`+ | Synced with Delivery 86 handoff |
| **Packaged Bundle (Mac)** | `/Users/macbookpro/Downloads/2/86/lmps-portal-core-app01-f3027c9ee447.tar.gz` | 38/38 E2E PASS; SHA256 `2bacb359c9a2a78bc39b9c47cb22a194afddec8688a29e51d38ceb8ef2b96a20` |
| **`app01` Live Runtime** | `shadow-worker` Delivery 77 + `portal-live` Delivery 85 | Delivery 86 portal-only rollout pending (fixes live `AnimatedBeam` center-alignment on dynamic growth/reorder, `LFX` badge contrast, left-edge clipping) |

## Current State
- **Streamlined 12-Page / 4-Group Navigation (`src/demo-data.ts`, `src/App.tsx`, `src/operations.tsx`):**
  - **Operations:** `Overview`, `Realtime Monitor`, `Monitors Member` (100% live Core stream with zero mock/demo data; all active member banks split evenly left & right with zero duplicates, matte `honest-animated-beam` aesthetic with Green/Blue/Orange health-legend beams, clickable inline Live Bank Detail Inspector with outgoing/incoming LAK, success rate, avg/P95 latency, corridors, and clickable latest live transactions), `Transactions`, `Reports & Analytics`
  - **Investigations:** `Alerts` (with embedded `Cases` tab), `Relationships`, `Lists`
  - **Governance:** `Rules & policies`, `WhatsApp` (with embedded `Alert Delivery Monitoring` tab)
  - **Administration:** `User Management`, `Health & rollout`
  - Cut/redundant/static pages (`Reconciliation`, `Reversal Monitoring`, `Member Bank Monitoring`, `SLA & Latency Monitoring`, `Notifications`, `Appeals`, `Accounts`, `Simulations`, `Approvals`, `Member reports`, `Labels`, `Models`, `Access`, `Audit`) are closed in `disabledPages` and removed from sidebar/polling.
  - Top-right Bell icon shows live Open Alerts count and opens `Alerts` directly (eliminating duplicate Lao `ການແຈ້ງເຕືອນ` menu).
- **Production Default:** Locked to `Core connection` in `src/App.tsx` (`!import.meta.env.DEV || import.meta.env.VITE_DEFAULT_DATASET === "Core connection"`). Production builds (`npm run build`) strip all demo controls, PROD/UAT switchers, and synthetic `initialLiveRows()` / `makeLiveRequest()` generators automatically.
- **Core BFF Integration (`src/core-adapter/`):**
  - `client.ts` — Same-origin `/api/portal/v1/*` HTTP client (`credentials: "same-origin"`, `cache: "no-store"`, CSRF header propagation).
  - `mappers.ts` — Maps live Core stream, shadow alerts (`FACT:*` tags stripped for clean UI), deliveries, cases, lists, health, rules, policies, and users.
  - `use-core-portal.ts` — Initial load (9 active endpoints) + diff-guarded 15s live polling (4 live endpoints: stream, alerts, deliveries, health) + instant catch-up on browser tab visibility/focus return.
- **Realtime Monitor (`src/realtime-monitor.tsx` & `src/realtime-monitor.css`):**
  - Auto-play live cross-bank feed (no Play/Pause button), 2-second `/api/portal/v1/transactions/stream` poller, drip-queue conveyor (`520ms` paced slide-in), GSAP FLIP vertical glide (without `revertOnUpdate` flicker), 5.5s CSS keyframe arrival highlight + `New` badge + alert risk highlighting.
- **Lao Explanations & 27 LAPNet Bank Logos:**
  - `src/rule-explanations.ts` + `src/i18n/locales/translations.properties` cover all 58 official rules (`R001–R050`, `C001–C008`) plus adaptive detectors (`A001–A008`) in natural institutional Lao.
  - `public/banks/` + `src/bank-logo.tsx` include all 27 LAPNet member bank logos (including custom `umoney-mb.png` and `mjb.jpg`).
- **Reports & Analytics (`src/reports-analytics.tsx` & `src/reporting-data.ts`):**
  - Live Core aggregation (`buildLiveReportingBuckets`, `buildLiveReportingSnapshots`, dynamic `reportingByRoute`) computes KPI cards, transaction trend charts, outcome donuts, directed bank-route tables, and daily breakdowns directly from live Core transactions/alerts with dynamic ICT date bounds.
  - Real UTF-8 BOM `.csv` download (`buildReportingCsv`) and printable PDF (`window.print()`) via the Export report dialog.
- **Full Live Core Action Coverage (All 13 Active Routes Verified):**
  - `Alerts` (`#alerts`): Real `acknowledge`, `resolve`, `false-positive` (feeds Core allowlist), `create-case`, and `link-case` actions wired to `/api/portal/v1/alerts/:id/commands` and `/api/portal/v1/cases`.
  - `Cases` (`#cases` tab inside `Alerts`): Real `createCase` and `commandCase` (`assign`, `start`, `escalate`, `resolve`, `reopen`, `note`, `link`) with live LAPNet member dropdown.
  - `Lists` (`#lists`): Real `createListEntry` (Watchlist / Restriction List with 12-char hex entity hash prefix) and `commandListEntry` (`renew`, `revoke`) syncing immediately to `core-feedback.json` for `shadow-worker` hot-reload.
  - `Alert Delivery Monitoring` (`#alert-delivery` tab inside `WhatsApp`): Real refresh via `core.refresh()`, dynamic destination filter, and live clock age/period calculation.
- **WhatsApp (`src/whatsapp.tsx` & `src/whatsapp-dialogs.tsx`):**
  - Production mode uses live `/api/portal/whatsapp*` HTTP service backed by WAHA Gateway (zero mock fallback; fails closed with `503 unavailable` when gateway is offline).

## Standard Verification Commands
```bash
npx tsc --noEmit
pnpm i18n:check
pnpm test:i18n
pnpm build
```

## Safety Invariants (Never Violate)
- Strictly **Zero-PII** (12-char entity hash prefixes only; never display raw account numbers or customer names).
- Enforce `ALERT_ONLY` (`blockingEnabled: false`, `productionReady: false`) and cross-bank-only filtering (excluding internal same-bank transfers and `EASYTAX`).
- All i18n copy changes must pass `pnpm i18n:check` and `pnpm test:i18n`.
