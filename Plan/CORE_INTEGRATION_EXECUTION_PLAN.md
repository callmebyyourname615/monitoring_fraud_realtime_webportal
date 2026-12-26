# MonitorPortal ↔ LMPS_Secure Core Integration Execution Plan

- **Date:** 2026-12-24
- **Status:** Detailed Planning Complete — Pending Owner Approval Before Implementation
- **Web Portal Path:** `/Users/macbookpro/Documents/Security_project/MonitorPortal`
- **Core Repository Path:** `/Users/macbookpro/Documents/Security_project/LMPS_Secure/LMPS_Secure`
- **Core Base Branch:** `origin/core/si09-perf01` (head `481da29`, containing verified `PC00–PC02` and migrations `001–018`)
- **Related Contracts:**
  - [PORTAL_CORE_SUPPORT_PLAN.md](PORTAL_CORE_SUPPORT_PLAN.md)
  - [PORTAL_PAGE_CONTRACT_MATRIX.md](PORTAL_PAGE_CONTRACT_MATRIX.md)
  - [WHATSAPP_CONNECTION_CONTRACT.md](WHATSAPP_CONNECTION_CONTRACT.md)
  - [../docs/whatsapp-api-contract.md](../docs/whatsapp-api-contract.md)

---

## 1. Goal & Non-Negotiable Rules

**Owner Objective:** Connect the `LMPS_Secure` Core backend to `MonitorPortal` by **developing and adapting the Core to match MonitorPortal's pages and workflows** — **without deleting, removing, or redesigning any MonitorPortal page or UI layout**.

### Strict Guardrails

1. **Zero Page Deletion / Zero UI Redesign in `MonitorPortal`:**
   - All **29 screens** (23 enabled main pages, 3 intentionally disabled pages `Models`/`Access`/`Audit`, plus `Login`, `Transaction monitor` Synthetic Replay, and `WhatsApp`) stay intact with their existing navigation, layout, visual design, and i18n copy.
   - Stages 0–6 make **zero source-code edits** inside `MonitorPortal/src/`.
   - Stage 7 (`PC09`) touches **only a thin data-adapter / API client seam and dev proxy** so the existing untouched UI components read live responses from Core instead of static fixtures.
2. **Core-First Engineering & Safety Preservation:**
   - Develop and verify every Core backend stage independently in `LMPS_Secure` first.
   - Keep `LMPS_Secure/apps/fraud-web/` completely untouched (owner-managed).
   - Preserve all existing applied SQL migrations (`001`–`018`) and `packages/observations/*.sql` witness hashes byte-for-byte; every new table/function must be **additive** (`019+` or dedicated additive `portal_*` schema).
   - Never fabricate financial outcomes, fraud labels, canonical bank accounts, thresholds, or production readiness. Where domain inputs are pending, Core returns explicit `UNKNOWN`, `UNMAPPED`, `FACT_UNAVAILABLE`, `EMPTY`, or `null` with coverage/freshness metadata, keeping `scoringEnabled: false`, `dispatchEnabled: false`, and `productionReady: false` until formally approved.
   - Apply the `ponytail` discipline (minimal cohesive changes, reuse existing Core packages, focused runtime verification traces without adding unwanted standalone test-suite bloat).

---

## 2. Verified Baseline Audit (What Exists Today)

### 2.1 MonitorPortal Current Data Coupling (`src/`)

| Category | Screens | Current Data Source | Existing HTTP Calls |
|---|---|---|---|
| **WhatsApp (`#whatsapp`)** | 1 screen (`src/whatsapp.tsx`) | `src/whatsapp-service.ts` + dev-only `src/whatsapp-demo.ts` | **YES** — `fetch('/api/portal/whatsapp/...')` (`credentials: same-origin`, `X-CSRF-Token`, 10s timeout, 12 endpoints defined in `docs/whatsapp-api-contract.md`) |
| **Synthetic Replay (`#transaction-monitor`)** | 1 screen (`src/replay.tsx`) | Static `src/replay.synthetic.json` | **NO** (Core already exposes `GET /api/replay` which can be wired in Stage 7) |
| **Login (`#login`)** | 1 screen (`src/App.tsx` + `auth-fuse`) | Local persona switcher (`people` in `src/demo-data.ts`, default `LA-07`) | **NO** |
| **Enabled Operations / Investigations / Intelligence / Governance / Learning / Admin** | 23 screens (`src/operations.tsx` → lazy pages) | Hardcoded fixtures (`src/demo-data.ts`, `src/*-data.ts`, `src/*-fixtures.ts`) + React `useState<Store>` | **NO** |
| **Intentionally Disabled Admin/ML Pages** | 3 screens (`Models`, `Access`, `Audit`) | Closed in `disabledPages` (`src/demo-data.ts#L52`) | **NO** (remain closed in UI; backend APIs built in Stage 5) |

### 2.2 LMPS_Secure Core Baseline (on `origin/core/si09-perf01`)

- **Portal HTTP Server (`PC02` — Verified Locally):**
  - Entrypoint: `apps/fraud-api/src/portal-main.ts`, `apps/fraud-api/src/portal-runtime.ts`
  - Base path: `/api/portal/v1` (HTTPS loopback, strict origin/CSRF/cookie bounds, fail-closed private audit sink, opaque server-side cursor handles)
  - Auth mode today: `LOCAL_MTLS_SYNTHETIC` only (real IdP/SSO is explicitly `BLOCKED`).
  - **10 Implemented Endpoints:**
    - `GET /api/portal/v1/session/challenge`
    - `POST /api/portal/v1/session`
    - `GET /api/portal/v1/session`
    - `DELETE /api/portal/v1/session`
    - `GET /api/portal/v1/capabilities`
    - `GET /api/portal/v1/overview`
    - `GET /api/portal/v1/transactions` (`CURRENT` and `EVENT_HISTORY` views)
    - `GET /api/portal/v1/transactions/:id`
    - `GET /api/portal/v1/transactions/:id/history`
    - `GET /api/portal/v1/health`
- **Scoped Go Operational Query Engine (`PC00–PC01` — Verified Locally):**
  - `packages/observations/query_contracts.go`, `query.go`, `query_authority.go`, `query_admin.go`, `query.sql`, `query_scope.sql`
  - Contract `lmps-core-operational-query-v1`: bounded 1000+sentinel scans, 5s statement / 1s lock / 6s handler limits, HMAC-bound cursors, server-derived member intersection.
- **Reusable Core Domain Building Blocks (Ready to Wire into Portal APIs):**
  - **Cases (`CR10–11`):** `apps/fraud-api/src/cases.ts`, `case-runtime.ts`, `database/experiments/cases.sql`, plus `packages/observations/signal_cases.go` (`SI09`)
  - **Score-100 Alerts & Delivery (`AF01`, `BH06`, `013`/`017`/`018`):** `packages/sandbox/alerts.go`, `alert_delivery.go`, `outbox.go`, `case_notice.go`
  - **Reconciliation & Recovery (`CR04`, `CR09`, `BH01–05`):** `packages/sandbox/payment.go`, `recovery.go`, `control.go`, `dispatch.go`
  - **Profiles, Flows & Graph (`BH11–12`, `BH16–19`, `BH24`):** `packages/sandbox/profiles.go`, `behavior.go`, `counters.go`, `flow_aggregates.go`, `packages/observations/sender_*.go`, `qr_facts.go`
  - **Rules, Evaluation & Replay (`BH13–15`, `SI06–08`):** `packages/sandbox/rules.go`, `policy.go`, `packages/observations/activity_rules.go`, `review.go`, `readiness.go`
  - **Verified Outcomes, Frozen Datasets & Drift (`CR12–13`, `BH20`, `008`/`009`):** `apps/fraud-ai/outcomes.py`, `intake.py`, `datasets.py`, `evaluation.py`, `monitoring.py`

---

## 3. Target Integration Architecture

```text
+-------------------------------------------------------------------------+
| MonitorPortal (React 19 + Vite SPA — ALL 29 PAGES PRESERVED AS-IS)      |
|  - Existing page components (*.tsx), CSS, i18n: UNCHANGED               |
|  - Stage 7 only: Thin Data Adapter (src/core-adapter/*) + Vite proxy    |
+----------------------------------+--------------------------------------+
                                   | Same-origin HTTPS/HTTP (dev proxy)
                                   | /api/portal/v1/*
                                   | /api/portal/whatsapp/*
                                   | /api/replay (Synthetic Replay only)
                                   v
+-------------------------------------------------------------------------+
| LMPS_Secure: apps/fraud-api (Portal BFF / API Gateway — portal-main.ts) |
|  - Auth & Session Manager (mTLS / Local Dev Session / future OIDC IdP)  |
|  - Server-side RBAC + Organization/Member Scope Enforcement             |
|  - CSRF, Origin/Host check, Rate Limit, Request-ID, Idempotency         |
|  - Mandatory Append-Only Audit Sink (fail-closed)                       |
+-------------------+---------------------------+-------------------------+
                    |                           |
         Pinned Go Worker Bridge         Scoped SQL / Job Services
         (query-core-scoped,             (PostgreSQL additive schemas:
          alert/rule/sim runners)         fraud_query, portal_ops,
                    |                     portal_cases, portal_gov,
                    v                     portal_dir, portal_wa)
+-----------------------------------+   +---------------------------------+
| packages/observations (Go)        |   | packages/sandbox & fraud-ai     |
| - Shared ESlip observation facts  |   | - Cases, Alerts, Deliveries     |
| - Scoped transactions/overview    |   | - Profiles, Graph, Lists        |
| - Readiness (50 rules / 8 comp.)  |   | - Rules, Simulations, Approvals |
| - Signal cases & sender frequency |   | - Labels, Outcomes, Reports     |
+-----------------------------------+   +---------------------------------+
```

### Common API Contract Conventions (Across All Stages)

1. **Uniform Response Envelope (`/api/portal/v1/*`):**
   - Every response carries `contract`, `requestId`, `dataMode` (`SYNTHETIC` | `OBSERVATION_SHADOW` | `PRODUCTION`), `asOfUtc`, `effectiveScope` (`organization`, `members`, `capabilities`), `state` (`OK` | `EMPTY` | `FACT_UNAVAILABLE` | `STALE`), `coverage`, `freshness`, `nextCursor`, and explicit safety flags (`scoringEnabled`, `dispatchEnabled`, `productionReady`).
2. **Exact Money & IDs:**
   - All monetary values serialized as **exact decimal strings + explicit currency code** (never floating-point sum across currencies). Stage 7's adapter formats them for MonitorPortal's existing display helpers without silently mixing currencies.
   - All entity IDs are **namespaced opaque strings** (e.g., `lmps.source.transaction.v1:...`, `lmps.case.inv.v1:...`, `lmps.case.signal.v1:...`, `lmps.alert.v1:...`) so cross-page deep links (`#transactions/:id`, `#cases/:id`, `#alert-delivery/:id`) remain stable across filters and restarts.
3. **Typed Commands with Concurrency & Idempotency:**
   - Every write uses a typed command endpoint (`POST .../:id/commands` or explicit `PUT`/`POST` matching WhatsApp contract) with `idempotencyKey`, `expectedRevision`, and `reason`.
   - Standardized HTTP status mapping: `401` (unauthenticated), `403` (capability/member/CSRF denied), `404` (non-enumerating absent or foreign entity), `409` (stale revision / illegal transition / cursor resync required), `422` (validation), `429` (rate/concurrency limit), `503` (dependency/audit unavailable).
4. **Role & Persona Alignment (Server-Enforced):**
   - MonitorPortal's 8 personas (`AN-01` Analyst, `SUP-02` Supervisor, `MB-03` Member bank staff, `ML-04` ML specialist, `SR-05` SRE, `AU-06` Auditor, `LA-07` LAPNET Admin, `BA-08` Bank Admin) are modeled as **server-side capability & organization bindings**. Frontend `canSee()` remains UI convenience only; backend enforces scope on every list, count, detail, command, export, and stream.

---

## 4. Complete 29-Page → Core API Mapping Matrix

| # | Portal Page & Route | MonitorPortal Data Types (`src/`) | Target Core Endpoints | Reusable Core Assets | Stage |
|---|---|---|---|---|---|
| 01 | Overview (`#overview`) | `Store`, `Request` (`demo-data.ts`) | `GET /api/portal/v1/overview` | `PC01/02` (`query.go`, `portal-runtime.ts`) — **EXISTS**, extend summary links/counts | 0 & 1 |
| 02 | Realtime Monitor (`#realtime-monitor`) | `LiveRequest` (`realtime-data.ts`) | `GET /api/portal/v1/transactions` + `GET /api/portal/v1/transactions/stream` (cursor polling / SSE resume) | `PC01` keyset cursor + new resumable delta cursor | 1 (`PC03`) |
| 03 | Transactions (`#transactions`, `/:id`) | `Request`, `TransactionFilters` (`demo-data.ts`, `transaction-state.ts`) | `GET /api/portal/v1/transactions`, `/:id`, `/:id/history` | `PC01/02` — **EXISTS**, extend filter parity (mode/action/would/outcome/label/sort) | 0 & 1 |
| 04 | Reconciliation (`#reconciliation`) | `ReconciliationRecord`, `ReconciliationAction` (`reconciliation-data.ts`) | `GET /api/portal/v1/reconciliation`, `/:id`, `POST /api/portal/v1/reconciliation/:id/commands` | `CR04/09` (`packages/sandbox/payment.go`, `recovery.go`) + additive `portal_reconciliation` | 1 (`PC03`) |
| 05 | Reversal Monitoring (`#reversal-monitoring`) | `ReversalRecord`, `ReversalState` (`reversal-data.ts`) | `GET /api/portal/v1/reversals`, `/:id`, `POST /api/portal/v1/reversals/:id/commands` | `packages/observations` source facts + additive `portal_reversals` (never fabricates refund confirmation) | 1 (`PC03`) |
| 06 | Member Bank Monitoring (`#member-bank-monitoring`) | `MonitoredBank`, `BankSample` (`member-bank-data.ts`) | `GET /api/portal/v1/members/monitoring`, `/:code/monitoring` | `packages/observations/activity.go` + probe telemetry table (missing probe ≠ offline) | 1 (`PC03`) |
| 07 | SLA & Latency (`#sla-latency-monitoring`) | `LatencyRoute`, `LatencyBucket`, `LatencyException` (`latency-data.ts`) | `GET /api/portal/v1/latency`, `/latency/routes/:id` | `packages/sandbox/metrics.go` + raw duration buckets (pooled nearest-rank percentiles) | 1 (`PC03`) |
| 08 | Reports & Analytics (`#reports-analytics`) | `ReportingSnapshot`, `ReportingBucket`, `ReportingTotals` (`reporting-data.ts`) | `GET /api/portal/v1/reports/summary`, `GET /reports`, `POST /report-jobs`, `GET /report-jobs/:id`, `GET /report-jobs/:id/artifact` | Scoped SQL aggregates + durable async report-job worker (CSV/PDF export) | 1 (`PC03`) |
| 09 | Notifications (`#notifications`) | `PortalNotification` (`notification-data.ts`) | `GET /api/portal/v1/notifications`, `POST /api/portal/v1/notifications/read` | Additive `portal_notifications` + per-user read state (isolated per actor) | 2 (`PC04`) |
| 10 | Alert Delivery (`#alert-delivery`, `/:id`) | `DeliveryJob`, `DeliveryAttempt`, `DeliveryDecision` (`delivery-data.ts`) | `GET /api/portal/v1/deliveries`, `/:id`, `POST /api/portal/v1/deliveries/:id/commands` (`retry`/`check`) | `013_score100_alerts.sql`, `017/018_alert_delivery*.sql`, `packages/sandbox/alert_delivery.go` | 2 (`PC04`) |
| 11 | Alerts (`#alerts`) | `AlertRecord`, `AlertCommand` (`alert-data.ts`) | `GET /api/portal/v1/alerts`, `/:id`, `POST /api/portal/v1/alerts/:id/commands` (`ack`/`assign`/`escalate`/`close`/`reopen`/`link-case`/`drill`) | `packages/sandbox/alerts.go` + `SI09` signal cases + additive `portal_alerts` | 2 (`PC04`) |
| 12 | Cases (`#cases`) | `Case`, `CaseFixture`, `CaseAction` (`case-data.ts`, `case-fixtures.ts`) | `GET /api/portal/v1/cases`, `POST /cases`, `GET /cases/:id`, `POST /cases/:id/commands` | `apps/fraud-api/src/cases.ts` (`CR10–11`) extended with portal namespace (`lmps.case.inv.v1`) | 2 (`PC04`) |
| 13 | Appeals (`#appeals`) | `AppealRecord`, `AppealAction` (`appeal-data.ts`, `appeal-fixtures.ts`) | `GET /api/portal/v1/appeals`, `POST /appeals`, `GET /appeals/:id`, `POST /appeals/:id/commands` | Additive `portal_appeals` (bank-scoped; resolution never mutates payment/label directly) | 2 (`PC04`) |
| 14 | Accounts (`#accounts`) | `AccountRecord`, `AccountFilters` (`account-data.ts`) | `GET /api/portal/v1/accounts`, `GET /api/portal/v1/accounts/:id` | `BH11/18` (`012`/`015` profiles) + `packages/observations/identifiers.go` (explicit `UNMAPPED` flag) | 3 (`PC05`) |
| 15 | Relationships (`#relationships`) | `RelationshipFilters`, `RelationshipView` (`relationship-data.ts`) | `GET /api/portal/v1/relationships`, `GET /api/portal/v1/relationships/evidence` | `BH19` (`packages/sandbox/behavior.go`) bounded member-scoped directed graph | 3 (`PC05`) |
| 16 | Lists (`#lists`) | `ListEntry`, `ListKind`, `ListAction` (`list-data.ts`) | `GET /api/portal/v1/lists`, `POST /lists`, `POST /lists/:id/commands` (`propose`/`renew`/`revoke`) | Additive `portal_lists` (strict separation of `WATCH` vs `RESTRICTION`; never auto-enforces) | 3 (`PC05`) |
| 17 | Rules & Policies (`#rules-policies`) | `PolicyRecord`, `PolicyAction` (`policy-data.ts`) | `GET /api/portal/v1/rules`, `GET /policies`, `POST /policies`, `POST /policies/:id/commands` | `packages/observations/readiness.go` (full 50 rules + 8 composites), `packages/sandbox/rules.go`, `policy.go` | 4 (`PC06`) |
| 18 | Simulations (`#simulations`) | `SimulationRecord`, `SimulationAction` (`simulation-data.ts`) | `GET /api/portal/v1/simulations`, `POST /simulations`, `GET /simulations/:id`, `POST /simulations/:id/commands` (`rerun`/`cancel`) | `BH14/15` (`apps/fraud-ai/evaluation.py`, `packages/observations/review.go`) frozen replay jobs | 4 (`PC06`) |
| 19 | Approvals (`#approvals`) | `ApprovalRecord`, `ApprovalAction` (`approval-data.ts`) | `GET /api/portal/v1/approvals`, `GET /approvals/:id`, `POST /approvals/:id/commands` (`approve`/`reject`/`return`) | Additive `portal_approvals` enforcing maker ≠ checker, revision lock, expiry | 4 (`PC06`) |
| 20 | Member Reports (`#member-reports`) | `ReportBatch`, `ReportRow`, `ValidationState` (`report-data.ts`) | `GET /api/portal/v1/member-reports`, `POST /member-reports`, `GET /member-reports/:id`, `POST /member-reports/:id/commands` | `apps/fraud-ai/intake.py` + additive `portal_member_reports` (immutable raw upload) | 5 (`PC07`) |
| 21 | Labels (`#labels`) | `LabelRecord`, `LabelAction` (`label-data.ts`) | `GET /api/portal/v1/labels`, `POST /labels`, `POST /labels/:id/commands` (`propose`/`verify`/`correct`/`withdraw`) | `CR12` (`008_verified_outcomes.sql`, `apps/fraud-ai/outcomes.py`) | 5 (`PC07`) |
| 22 | Models (`#models` — *disabled UI*) | `ModelRecord` (`model-data.ts`) | `GET /api/portal/v1/models`, `GET /models/:id` | `CR13` (`009_frozen_datasets.sql`), `apps/fraud-ai/catalog.py` (UI stays closed) | 5 (`PC07`) |
| 23 | User Management (`#user-management`) | `PortalUser`, `UserDirectory`, `UserCommand` (`user-data.ts`) | `GET /api/portal/v1/users`, `POST /users`, `POST /users/:id/commands` (`edit`/`activate`/`suspend`/`reactivate`) | Additive `portal_users` + own-account & last-admin guards | 5 (`PC07`) |
| 24 | Health & Rollout (`#health-rollout`) | `HealthService`, `HealthSample` (`health-data.ts`) | `GET /api/portal/v1/health`, `GET /health/services/:id`, `POST /health/drills/preview` | `PC01/02` `/health` — **EXISTS**, extend with dependency status & drill previews | 0 & 1 |
| 25 | Access (`#access` — *disabled UI*) | `GrantRecord` (`access-data.ts`) | `GET /api/portal/v1/access/grants`, `POST /access/grants/proposals` | Additive `portal_access_grants` (UI stays closed) | 5 (`PC07`) |
| 26 | Audit (`#audit` — *disabled UI*) | `AuditRecord` (`audit-data.ts`) | `GET /api/portal/v1/audit-events`, `POST /audit-events/exports` | Durable append-only `portal_audit_events` written from Stage 0 onward (UI stays closed) | 0 & 5 |
| 27 | Login (`#login`) | `Person` (`App.tsx`, `auth-fuse`) | `GET /session/challenge`, `POST /session`, `GET /session`, `DELETE /session` | `PC02` — **EXISTS** (mTLS), add explicit `LOCAL_DEV_SESSION` option for browser dev before real IdP | 0 & 7 |
| 28 | Transaction Monitor (`#transaction-monitor`) | `replay.synthetic.json` (`replay.tsx`) | `GET /api/replay` (existing Core synthetic endpoint) | Existing `apps/fraud-api` `/api/replay` | 0 & 7 |
| 29 | WhatsApp (`#whatsapp`) | `WaBootstrap`, `WaSession`, `WaConnection`, `WaDestination`, `WaConfiguration`, `WaTestRun` (`whatsapp-service.ts`) | **All 12 endpoints under `/api/portal/whatsapp`** (exact spec in `docs/whatsapp-api-contract.md`) | `013`/`017`/`018` delivery tables + new `portal_whatsapp` module + provider adapter seam | 6 (`PC08`) |

---

## 5. Stage-by-Stage Execution Plan

### Stage 0 — Branch Setup, Auth Alignment & Shared Portal Foundations (`LMPS_Secure` Only)

**Goal:** Establish a clean development branch from the latest verified Core and close the structural gaps between `PC02` and browser-based `MonitorPortal`.

- **Git Preparation:**
  - Create branch `portal/core-integration` from `origin/core/si09-perf01` (preserving `main` and `core/si09-perf01` untouched).
- **Additive Core Foundation (`LMPS_Secure`):**
  - Modularize `apps/fraud-api/src/portal-main.ts` into feature controllers under `apps/fraud-api/src/portal/` (`session`, `operations`, `investigations`, `intelligence`, `governance`, `learning`, `admin`, `whatsapp`) while keeping existing `/api/portal/v1` `PC02` routes and tests 100% backward compatible.
  - Add additive migration `database/migrations/019_portal_foundation.sql`:
    - `portal_audit_events` (append-only, immutable trigger, actor/role/org/entity/revision/before-after redacted hash/result/reason/trace_id)
    - `portal_command_idempotency` (scoped `(actor_subject, command_type, idempotency_key)` deduplication & conflict detection)
  - **Browser Auth Mode Alignment (Explicit Gate):**
    - Keep `LOCAL_MTLS_SYNTHETIC` intact and unchanged.
    - Add strictly guarded `LOCAL_DEV_BROWSER_SESSION` mode (allowed **only** when `LMPS_ENV=local`, `mode=SYNTHETIC`, loopback `127.0.0.1`, explicit private dev-users config file) so `MonitorPortal`'s `#login` screen can authenticate in a normal browser with `HttpOnly; SameSite=Strict` session cookie + CSRF token while deriving all roles/member scopes strictly server-side. Real production IdP/SSO remains explicitly `BLOCKED` until approved OIDC/SAML inputs arrive.
- **Verification:**
  - Re-run existing `apps/fraud-api` build + `PC02` checks + focused local login/session/audit/idempotency runtime checks.
  - Confirm `0` files modified in `MonitorPortal/src/` and `LMPS_Secure/apps/fraud-web/`.

---

### Stage 1 (`PC03`) — Operations, Realtime, Monitoring & Reporting APIs

**Pages Covered:** `01 Overview` (enrich), `02 Realtime Monitor`, `03 Transactions` (filter parity), `04 Reconciliation`, `05 Reversal Monitoring`, `06 Member Bank Monitoring`, `07 SLA & Latency`, `08 Reports & Analytics`, `24 Health & Rollout` (enrich).

- **Additive Migration:** `020_portal_operations.sql`
  - `portal_reconciliation_followups` (references immutable source/payment key; stores ack/assignee/notes/revision — no payment mutation)
  - `portal_reversal_followups` (tracks requested/processing/confirmed status separately from original failure; explicit `NULL` for unconfirmed refunds)
  - `portal_member_probes` (health/availability probe samples separated from payment success rates)
  - `portal_report_jobs` (frozen query criteria, status `QUEUED|GENERATING|READY|FAILED`, checksummed artifact path, scope lock)
- **Go / NestJS Endpoints:**
  - Extend `packages/observations/query.go` & `apps/fraud-api/src/portal/operations/`:
    - `GET /api/portal/v1/transactions/stream` (bounded cursor polling & optional SSE with `Last-Event-ID`, gap detection → `RESYNC_REQUIRED`, max buffer cap)
    - `GET /api/portal/v1/reconciliation`, `GET /reconciliation/:id`, `POST /reconciliation/:id/commands` (`acknowledge`, `assign`, `note`)
    - `GET /api/portal/v1/reversals`, `GET /reversals/:id`, `POST /reversals/:id/commands`
    - `GET /api/portal/v1/members/monitoring`, `GET /members/:code/monitoring`
    - `GET /api/portal/v1/latency` (pooled nearest-rank p50/p95/p99 from raw measured buckets, explicit `NO_TELEMETRY` vs `NO_TRAFFIC`)
    - `GET /api/portal/v1/reports/summary`, `GET /reports`, `POST /report-jobs`, `GET /report-jobs/:id`, `GET /report-jobs/:id/artifact` (scoped CSV/PDF generation with frozen snapshot metadata)
    - Enrich `/overview` and `/health` with service drill previews and honest `UNAVAILABLE` counters where metrics do not exist.
- **Verification:**
  - Focused native PostgreSQL + NestJS + Go runtime trace covering: member scope isolation, cursor gap resync, reconciliation idempotency/revision conflict (`409`), proof that reconciliation/reversal commands cannot trigger payment dispatch, exact decimal currency separation in reports, and scoped CSV/PDF download denial for foreign bank.

---

### Stage 2 (`PC04`) — Notifications, Alerts, Alert Delivery, Cases & Appeals APIs

**Pages Covered:** `09 Notifications`, `10 Alert Delivery Monitoring`, `11 Alerts`, `12 Cases`, `13 Appeals`.

- **Additive Migration:** `021_portal_investigations.sql`
  - `portal_notifications` + `portal_notification_reads` (per-user durable read tracking; reading never implies alert ACK)
  - `portal_alerts` + `portal_alert_events` (unifies read view over score-100 alerts and `SI09` signal cases with explicit `sourceType` namespace; supports `New|Acknowledged|Assigned|Escalated|Closed|Reopened`, SLA due timestamps, internal vs bank-visible notes)
  - `portal_investigation_cases` + `portal_case_events` + `portal_case_links` (extends `CR10` case lifecycle `Open|Assigned|Investigating|Escalated|Resolved|Reopened` under namespace `lmps.case.inv.v1`, strictly separate from synthetic sandbox cases and signal cases)
  - `portal_appeals` + `portal_appeal_events` (member-bank submitted false-block appeals; shared vs internal communications; resolution does **not** alter original payment decision or auto-create verified fraud labels)
- **NestJS Endpoints (`apps/fraud-api/src/portal/investigations/`):**
  - `GET /api/portal/v1/notifications`, `POST /notifications/read`
  - `GET /api/portal/v1/deliveries`, `GET /deliveries/:id`, `POST /deliveries/:id/commands` (`retry` eligible scheduled/dead-letter only, `check` for `unknown`/provider-accepted jobs — backed by `013`/`017`/`018` tables)
  - `GET /api/portal/v1/alerts`, `GET /alerts/:id`, `POST /alerts/:id/commands` (`acknowledge`, `assign`, `escalate`, `close`, `reopen`, `create-case`, `link-case`, `retry-delivery`, `delivery-drill` with synthetic-only drill isolation)
  - `GET /api/portal/v1/cases`, `POST /cases`, `GET /cases/:id`, `POST /cases/:id/commands` (`assign`, `start`, `escalate`, `resolve`, `reopen`, `note`, `link`, `evidence`)
  - `GET /api/portal/v1/appeals`, `POST /appeals`, `GET /appeals/:id`, `POST /appeals/:id/commands` (`begin`, `assign`, `request-evidence`, `resolve`, `note`)
- **Verification:**
  - Focused runtime trace covering: User A vs User B notification read isolation, stale revision `409`, concurrent command idempotency, Member Bank (`MB-03`) cross-bank `404`/redaction of internal notes, dead-letter vs `unknown` delivery retry guards, and persistence across process restart.

---

### Stage 3 (`PC05`) — Intelligence APIs (Accounts, Relationships & Lists)

**Pages Covered:** `14 Accounts`, `15 Relationships`, `16 Lists`.

- **Additive Migration:** `022_portal_intelligence.sql`
  - `portal_list_entries` + `portal_list_revisions` (`WATCH` vs `RESTRICTION` kinds, scope, evidence refs, maker/reviewer, effective/expiry dates, revocation preserving full history; watch matches are observation-only and never trigger blocking)
- **Go / NestJS Endpoints (`apps/fraud-api/src/portal/intelligence/`):**
  - `GET /api/portal/v1/accounts`, `GET /accounts/:id` (queries `012`/`015` profiles & `packages/observations` identifiers; explicitly reports `mappingStatus: UNMAPPED | VERIFIED`, never merges tokens across members or treats request value as balance)
  - `GET /api/portal/v1/relationships`, `GET /relationships/evidence` (reuses `BH19` bounded directed graph logic; enforces member scope *before* graph expansion; edges represent observed requests, not confirmed fraud)
  - `GET /api/portal/v1/lists`, `POST /lists`, `GET /lists/:id`, `POST /lists/:id/commands` (`propose`, `renew`, `revoke`)
- **Verification:**
  - Focused runtime trace verifying: cross-member token non-merging, explicit `UNMAPPED` account representation, bounded graph node/edge limits, list expiry/revocation state transitions, and denial of watch-list auto-enforcement.

---

### Stage 4 (`PC06`) — Governance APIs (Rules & Policies, Simulations & Approvals)

**Pages Covered:** `17 Rules & policies`, `18 Simulations`, `19 Approvals`.

- **Additive Migration:** `023_portal_governance.sql`
  - `portal_policy_drafts` + `portal_policy_versions` (immutable versioned bindings to rule/feature/mapping versions, author, diff, evidence)
  - `portal_simulation_jobs` (frozen baseline, candidate policy, source scope, chronological/knowledge cutoffs, status `QUEUED|RUNNING|NEEDS_DATA|COMPLETED|FAILED|CANCELLED`, explicit hindsight warning)
  - `portal_approvals` + `portal_approval_events` (unified maker-checker queue for policy, list restriction, grant, and model proposals; enforces `reviewer != author`, current revision lock, expiry)
- **Go / NestJS / Python Endpoints (`apps/fraud-api/src/portal/governance/`):**
  - `GET /api/portal/v1/rules` (serves the complete **50 rules `R001–R050` + 8 composites `C001–C008`** readiness catalog from `packages/observations/readiness.go`)
  - `GET /api/portal/v1/policies`, `POST /policies`, `GET /policies/:id`, `POST /policies/:id/commands` (`revise`, `submit`, `compare`)
  - `GET /api/portal/v1/simulations`, `POST /simulations`, `GET /simulations/:id`, `POST /simulations/:id/commands` (`rerun`, `cancel`) — wired to `BH14/15` & `review.go` read-only replay
  - `GET /api/portal/v1/approvals`, `GET /approvals/:id`, `POST /approvals/:id/commands` (`approve`, `reject`, `return`)
- **Verification:**
  - Focused runtime trace verifying: all 58 rule/composite entries returned accurately, maker self-approval rejected (`403`), approval never auto-activates scoring/enforcement, and simulation jobs remain read-only with frozen manifests.

---

### Stage 5 (`PC07`) — Learning, User Directory & Governed Admin APIs

**Pages Covered:** `20 Member reports`, `21 Labels`, `23 User Management`, plus backend support for owner-disabled pages `22 Models`, `25 Access`, `26 Audit`.

- **Additive Migration:** `024_portal_learning_admin.sql`
  - `portal_member_report_batches` + `portal_member_report_rows` (immutable uploaded batches, validation/matching states `Matched|Unmatched|Duplicate|Conflicting|Incomplete`, internal vs member-shared notes)
  - `portal_users` + `portal_user_events` (organization, role, status `Pending setup|Active|Suspended`, immutable email/org rules, last-admin & self-demotion protection, session revocation hook)
  - `portal_access_grants` (governed privilege proposals/revocations for future `#access`)
- **NestJS / Python Endpoints (`apps/fraud-api/src/portal/learning/` & `admin/`):**
  - `GET /api/portal/v1/member-reports`, `POST /member-reports`, `GET /member-reports/:id`, `POST /member-reports/:id/commands`
  - `GET /api/portal/v1/labels`, `POST /labels`, `POST /labels/:id/commands` (`propose`, `verify`, `correct`, `withdraw`) — backed by `CR12` (`008_verified_outcomes.sql`) without mutating frozen datasets (`009_frozen_datasets.sql`)
  - `GET /api/portal/v1/users`, `POST /users`, `GET /users/:id`, `POST /users/:id/commands` (`edit`, `activate`, `suspend`, `reactivate`)
  - Future/disabled UI endpoints: `GET /api/portal/v1/models`, `GET /api/portal/v1/access/grants`, `GET /api/portal/v1/audit-events`, `POST /audit-events/exports` (UI routes stay disabled in MonitorPortal until owner explicitly reopens them)
- **Verification:**
  - Focused runtime trace covering: label revision/withdrawal immutability against frozen datasets, Bank Admin (`BA-08`) organization isolation, self-suspension & last-admin denial (`409`/`403`), and append-only audit query/redaction.

---

### Stage 6 (`PC08`) — WhatsApp Portal Backend (`/api/portal/whatsapp/*`)

**Page Covered:** `29 WhatsApp` (`#whatsapp`) — **100% contract parity with `MonitorPortal/src/whatsapp-service.ts` and `docs/whatsapp-api-contract.md`**.

- **Additive Migration:** `025_portal_whatsapp.sql`
  - `portal_wa_connections` (providerId, bankId, displayName, maskedPhone, status, lastActivityAt — credentials/tokens stay server-side only, never in DTOs)
  - `portal_wa_sessions` (caller-bound, scope-bound, TTL expiry, state machine `waiting-qr|waiting-scan|authorizing|connected|expired|failed|cancelled`, QR PNG data URL kept ephemeral/non-logged)
  - `portal_wa_configurations` (connectionId, opaque `destinationIds[]`, `enabled` flag, atomic `revision` token, `updatedAt`)
  - `portal_wa_test_runs` (idempotent `requestId` per scope/connection, status `pending|accepted|delivered|failed|unknown`, never auto-retried on uncertain outcome)
- **Exact 12 Endpoints (`apps/fraud-api/src/portal/whatsapp/`):**
  1. `GET /api/portal/whatsapp?bank=<scope>` → `{schemaVersion:1, environment:"production", csrfToken, providers, connections}`
  2. `POST /api/portal/whatsapp/sessions`
  3. `GET /api/portal/whatsapp/sessions/:id`
  4. `POST /api/portal/whatsapp/sessions/:id/refresh`
  5. `DELETE /api/portal/whatsapp/sessions/:id`
  6. `GET /api/portal/whatsapp/connections/:id/destinations`
  7. `GET /api/portal/whatsapp/connections/:id/configuration`
  8. `PUT /api/portal/whatsapp/connections/:id/configuration/destinations` (resets `enabled: false` atomically)
  9. `PUT /api/portal/whatsapp/connections/:id/configuration/automation`
  10. `POST /api/portal/whatsapp/connections/:id/disconnect` (atomically pauses automation)
  11. `POST /api/portal/whatsapp/connections/:id/test-messages`
  12. `GET /api/portal/whatsapp/test-messages/:requestId`
- **Provider Adapter Seam:**
  - Implement a clean `WhatsAppProviderAdapter` interface with a safe **loopback/local-verification provider** for development and explicit `unsupported`/`unavailable` capability reporting when no live WhatsApp Business provider/group is configured yet.
  - Link delivery status cleanly to `013`/`017`/`018` (`AF01` alert delivery worker) without enabling automatic score-based blocking.
- **Verification:**
  - Verify all 12 endpoints directly against `MonitorPortal`'s `createWhatsAppHttpService` DTO expectations, CSRF enforcement, revision conflict (`409` → `conflict`), destination-lost handling (`destination-lost`), session expiry/cancellation without disconnecting an active account, and test-message idempotency.

---

### Stage 7 (`PC09`) — Thin Non-Destructive Wiring into `MonitorPortal`

**Goal:** Connect `MonitorPortal` to the verified Core APIs while keeping **every single page, component, CSS file, i18n string, and layout intact**.

- **Exact Minimal Changes in `MonitorPortal`:**
  1. **Proxy Configuration (`vite.config.ts`):** Add dev proxy forwarding `/api/portal/*` and `/api/replay` to the local `LMPS_Secure` Portal API server (`https://127.0.0.1:<port>` or configured `VITE_PORTAL_API_TARGET`).
  2. **New Thin API Adapter Folder (`src/core-adapter/`):**
     - `client.ts` — shared same-origin `fetch` wrapper (`credentials: "same-origin"`, `X-CSRF-Token`, request timeout, uniform `401`/`403`/`409`/`503` handling, no synthetic fallback in Core mode).
     - `mappers.ts` — maps `/api/portal/v1/*` DTOs into MonitorPortal's exact existing TypeScript interfaces (`Request`, `Case`, `AlertRecord`, `DeliveryJob`, `ReconciliationRecord`, `ReversalRecord`, `MonitoredBank`, `LatencyRoute`, `ReportingSnapshot`, `AccountRecord`, `ListEntry`, `PolicyRecord`, `SimulationRecord`, `ApprovalRecord`, `ReportBatch`, `LabelRecord`, `PortalUser`, `HealthService`, `PortalNotification`).
     - `hooks.ts` — data hooks managing loading, honest `UNAVAILABLE`/`EMPTY`/`STALE` banners, cursor pagination, and optimistic-free command submission (UI reflects only committed server response, never a fake success toast).
  3. **Mode & Data Seam Wiring (`src/App.tsx`, `src/operations.tsx`, `src/replay.tsx`, `src/whatsapp.tsx`):**
     - Keep `"Operations demo"` mode isolated for dev/design preview; wire live `"Core API"` mode as the real operational data source fed through the **exact same props (`store`, `rows`, `notificationRead`, `userDirectory`, `onUserCommand`, etc.)** into all existing page components.
     - Wire `#whatsapp` directly to `createWhatsAppHttpService` against Stage 6's `/api/portal/whatsapp`.
     - Wire `#transaction-monitor` to Core's `GET /api/replay` with explicit synthetic mode badge.
     - Keep `Models`, `Access`, and `Audit` closed in `disabledPages` as required by the owner.
- **Verification:**
  - Run `MonitorPortal` checks: `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm i18n:check`, `pnpm test:i18n`, `pnpm test:whatsapp`, `pnpm test:reporting`, `pnpm test:notifications`, `pnpm test:users`, `pnpm test:delivery`.
  - End-to-end browser verification across all 23 enabled routes + Login + Replay + WhatsApp against live local `fraud-api` + PostgreSQL: verify zero console errors, real network calls to `/api/portal/*`, role/member scoping, revision conflicts, and zero unintended UI/layout regressions.

---

## 6. Recommended Execution Order Options

Before writing code, two execution sequences are viable:

- **Option A — Vertical Slice First (Recommended for Early Feedback):**
  1. `Stage 0` (Branch from `core/si09-perf01`, modularize `portal-main.ts`, local browser dev auth + audit/idempotency tables)
  2. `Stage 6` (`PC08` WhatsApp `/api/portal/whatsapp/*` — immediately testable with MonitorPortal's existing `whatsapp-service.ts`)
  3. Early `Stage 7` slice for **`Login` + `Overview` + `Transactions` + `Health` + `Replay` + `WhatsApp`** so you can open MonitorPortal in your browser connected to Core right away
  4. Complete `Stage 1 (PC03)` → `Stage 2 (PC04)` → `Stage 3 (PC05)` → `Stage 4 (PC06)` → `Stage 5 (PC07)` and wire each stage's adapter in `src/core-adapter/` incrementally until all 29 screens are backed by Core.

- **Option B — Full Backend First (Strict `PC03 → PC09` Order):**
  1. Complete and verify `Stage 0` → `Stage 1` → `Stage 2` → `Stage 3` → `Stage 4` → `Stage 5` → `Stage 6` entirely inside `LMPS_Secure` (0 edits to `MonitorPortal` during backend work).
  2. Execute `Stage 7 (PC09)` in one cohesive pass to connect all 29 screens to Core.

---

## 7. Risks, External Blockers & Required Decisions

### External Blockers (Remain Explicit — Never Mocked as Production)
1. **Real IdP / SSO:** No approved OIDC/SAML issuer or production org/role mapping exists yet → production login stays `BLOCKED`; local development uses `LOCAL_MTLS_SYNTHETIC` or explicit `LOCAL_DEV_BROWSER_SESSION`.
2. **Real Bank Domain Mappings:** Canonical bank account identity, settlement/reversal finality, currency/scale confirmation, and real fraud labels (`CR15/CR16`) remain pending → Core reports `UNMAPPED` / `UNKNOWN` / `FACT_UNAVAILABLE` honestly.
3. **Real WhatsApp Business Provider & Group ID:** `WA05` requires an approved provider/account and compatible group ID → Stage 6 implements the full 12-endpoint API + adapter seam; live external sending activates only after provider credentials and group ID are supplied.
4. **Automatic Blocking & Scoring:** Remain disabled (`scoringEnabled: false`, `dispatchEnabled: false`, `productionReady: false`) across all stages.

### Owner Decisions Required to Start Stage 0
- [ ] **D1 — Core Base Branch:** Confirm branching `portal/core-integration` from `origin/core/si09-perf01` (commit `481da29`).
- [ ] **D2 — Execution Sequence:** Choose **Option A (Vertical Slice)** or **Option B (Full Backend First)**.
- [ ] **D3 — Local Browser Auth:** Confirm enabling guarded `LOCAL_DEV_BROWSER_SESSION` (strictly `LMPS_ENV=local` loopback only) so `#login` works directly in Chrome/Safari during development alongside existing `LOCAL_MTLS_SYNTHETIC`.
