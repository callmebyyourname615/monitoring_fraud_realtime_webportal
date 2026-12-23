# Reports & Analytics + Report Detail

Routes: `#reports-analytics` and `#reports-analytics/RPT-20261217-ALL-01`.
The new Operations entry is separate from Member reports, which remains member-data intake.

## Design

Use the existing portal tokens, flat bordered sections, divided statistics, shared
DataTable, Lucide icons, GSAP page/dialog reveals and shared Skeleton. Do not use
the generated search palette or landing-page structure: the verified Minimalism &
Swiss Style guidance applies within the existing dashboard design system. There are
no subtitles, supporting tip panels, additional gradients or decorative snapshot strips.

Analytics includes calendar-date/bank/direction filters, fixed-snapshot 7/30-day
presets, request/value trend, core-outcome donut with equivalent labeled counts,
gateway decisions, reversal counts, directed route breakdown and paginated daily
counts/values. Both chart series have an exact table equivalent; line styles and
status icons supplement color. Core outcomes exclude blocked/not-forwarded requests.
Search in the toolbar opens the Reports view; selecting Analytics clears that search.

Reports has search, type/status filters, period sorting and deep links. Ready detail
views offer Overview, Daily breakdown and Report information. Generating/failed jobs
show metadata and their recorded state without fabricated totals or usable exports.
Detail scope/period comes from the frozen report rather than the list filters.
Returning preserves list filters, search, scroll and reference focus.

All new English/Lao display copy is in `src/i18n/locales/translations.properties`; Lao is the default.
Report-processing text uses its own lookup key to avoid the existing refund-processing
translation. The known-outcome rate label distinguishes known outcomes from verified
fraud labels. Dates are explicit ICT calendar days, with unambiguous chart labels.

## Mock data and scope

`src/reporting-data.ts` provides 180 deterministic daily aggregates: six directed
cross-bank routes over 18 November–17 December 2026. This fixture is independent of
Realtime Monitor, Transactions, member-intake reports, and bank telemetry. Nine
archived report jobs have fixed periods, bank scope, generation times and readiness.
One observed zero-volume bucket remains zero. All currency is integer LAK.

Analyst and Supervisor retain all-bank access. Member-bank staff are fixed to TEST_A
(BCEL), and only see aggregates with that bank as sender or receiver. Incoming and
outgoing sets are disjoint. A global selected bank further constrains the view; a
local filter cannot expand that scope. A member can open only its own-bank report
snapshots; all-bank and other-bank snapshots return the scoped unavailable view.
SRE, ML specialist and Auditor keep their existing page permissions. Models, Access
and Audit remain closed. These frontend mock checks do not replace backend authorization.

Each directed transfer is counted once, rather than once for each participating bank.
Requested counts equal Allow + Monitor + Block and also Successful + Failed + Pending
+ Unknown + Block. Known-outcome success rate is Successful / (Successful + Failed),
excluding pending/unknown/not-forwarded requests. Zero denominators are unavailable.
Required reversals equal Completed + Pending + Failed; outstanding is Pending + Failed.
Successful/reversed values remain separate gross observations; neither is a net balance.

Export preview offers CSV/PDF context and a preview toast. It creates no file, job,
email, payment action, approval or audit mutation. No production/live claim is made.

## Checks

`pnpm test:reporting` verifies bucket uniqueness, integer money, count partitions,
rate denominators, incoming/outgoing totals, member scope, snapshot access and empty
periods. Run TypeScript, locale coverage/behavior and production build as usual.
Browser checks cover ready/processing/failed details, export preview, restoring list
focus and filters, member/all-bank deep-link denials, 375px/844px layouts and reduced motion.

Verified 7-day all-bank totals: 51,309 requests, 25,241,280,000 LAK requested,
50,392 forwarded, 48,941 successful, 1,155 failed, 92 pending and 204 unknown.
Gateway blocks are the remaining 917 requests. Known-outcome success rate is
97.69%; 147 reversals remain pending/failed. For BCEL's own 7-day scope: 31,882
requests, including 16,522 incoming, with 81 outstanding reversals. These are
synthetic reporting values, not current production measurements.

TypeScript, locale coverage (3,353 entries), locale behavior, reporting checks and
production build pass. Existing charts chunk-size advisory remains. Browser checks
verified 7 initial reports / 9 over 30 days; BCEL sees only its 3 own snapshots over
30 days. Global search, incoming routes, CSV/PDF previews, ready/generating/failed
states, restored list focus/search/status, date-range errors and daily pagination
pass. English and Lao list/detail views fit 375px portrait and 844px landscape;
reduced-motion rendering is supported. Base tokens match the reference byte for byte.
