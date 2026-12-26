# MonitorPortal — AI & Engineering Handoff (Synced with Delivery 76)

## Current State
- **Production Default:** Locked to `Core connection` in `src/App.tsx` (`!import.meta.env.DEV || import.meta.env.VITE_DEFAULT_DATASET === "Core connection"`). Production builds (`pnpm build`) strip all demo controls, PROD/UAT switchers, and synthetic `initialLiveRows()` / `makeLiveRequest()` generators automatically.
- **Core BFF Integration (`src/core-adapter/`):**
  - `client.ts` — Same-origin `/api/portal/v1/*` HTTP client (`credentials: "same-origin"`, `cache: "no-store"`, CSRF header propagation).
  - `mappers.ts` — Maps live Core stream, shadow alerts (`FACT:*` tags stripped for clean UI), reversals, member bank monitoring, latency, deliveries, cases, appeals, lists, labels, approvals, simulations, and users.
  - `use-core-portal.ts` — Initial load + diff-guarded 15s live polling + instant catch-up on browser tab visibility/focus return.
- **Realtime Monitor (`src/realtime-monitor.tsx` & `src/realtime-monitor.css`):**
  - Auto-play live cross-bank feed (no Play/Pause button), 2-second `/api/portal/v1/transactions/stream` poller, drip-queue conveyor (`520ms` paced slide-in), GSAP FLIP vertical glide (without `revertOnUpdate` flicker), 5.5s CSS keyframe arrival highlight + `New` badge + alert risk highlighting.
- **Lao Explanations & 27 LAPNet Bank Logos:**
  - `src/rule-explanations.ts` + `src/i18n/locales/translations.properties` cover all 58 official rules (`R001–R050`, `C001–C008`) plus adaptive detectors (`A001–A008`) in natural institutional Lao.
  - `public/banks/` + `src/bank-logo.tsx` include all 27 LAPNet member bank logos (including custom `umoney-mb.png` and `mjb.jpg`).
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
