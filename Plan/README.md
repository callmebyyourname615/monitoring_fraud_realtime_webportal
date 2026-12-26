# MonitorPortal → Core support plan

**Current Status (26 December 2026 — Delivery 87):** **Live Core integration implemented and verified.** `MonitorPortal` (`main` @ `8c6db79`) runs against the standalone Core BFF (`/api/portal/v1/*` and `/api/portal/whatsapp/*`), locked to `Core connection` in production builds (`npm run build` strips all demo controls and synthetic generators).

- **[Current AI & Engineering Handoff (Delivery 87)](PORTAL_HANDOFF.md)** — **Read this first for current live status, active 12-page/4-group navigation, and verification commands.**
- [Core integration execution plan (Stages 0–7, historical 29-page mapping)](CORE_INTEGRATION_EXECUTION_PLAN.md)
- [Core support plan and execution order](PORTAL_CORE_SUPPORT_PLAN.md)
- [Every-page contract and acceptance matrix](PORTAL_PAGE_CONTRACT_MATRIX.md)
- [WhatsApp connection, groups and delivery contract](WHATSAPP_CONNECTION_CONTRACT.md)
- [Historical review evidence (21 Dec 2026)](review-20261221/review.json)

### Active Live Portal Surface (12 Pages / 4 Groups + Embedded Tabs)
- **Operations:** `Overview`, `Realtime Monitor` (2s live auto-play stream), `Monitors Member` (100% live Core `honest-animated-beam` member hub, zero duplicates, permanently pinned fixed left/right bank slots, center-locked beam alignment, matte flat aesthetic, Green/Blue/Orange legend, inline Live Bank Detail Inspector), `Transactions` (+ Detail), `Reports & Analytics` (live aggregation + real CSV/PDF export)
- **Investigations:** `Alerts` (+ embedded `Cases` tab), `Relationships`, `Lists` (syncs `core-feedback.json`)
- **Governance:** `Rules & policies`, `WhatsApp` (+ embedded `Alert Delivery Monitoring` tab, backed by live WAHA Gateway)
- **Administration:** `User Management`, `Health & rollout`
- **Safety Invariants:** Strictly Zero-PII, `ALERT_ONLY` (`blockingEnabled: false`, `productionReady: false`), cross-bank-only (`EASYTAX` excluded). Core's original `Plan` acceptance counts remain authoritative.
