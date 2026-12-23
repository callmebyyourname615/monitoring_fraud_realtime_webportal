# Health & Rollout + Service Detail

Routes: `#health-rollout`, `#health-rollout/SVC-GATEWAY` and the other stable
service IDs in `src/health-data.ts`. Replaces the legacy Health & rollout branch.
This is a visual mock; production plan checkboxes remain unchanged.

## Scope and source

Preserves the existing access matrix: AN-01, SUP-02 and SR-05 can access Health;
member-bank staff, ML specialists and auditors retain their previous page access.
The new UI does not broaden roles or mutate services, modes, models, audit state,
rollouts or payment records. SRE health viewing does not require Transactions access.

Eight isolated synthetic service records cover gateway, core connection, feature
state, database, outbox, event worker, alert delivery and reconciliation. Shared
infrastructure keeps its system-wide observations under a member filter. TEST_A
and TEST_B each see six records including shared dependencies; deep links resolve
within selected scope independently of search/state filters. Cross-scope dependency
links are withheld. Explicitly observed unavailability is distinguished from missing
telemetry. Last observation and age use a fixed 17 December 2026, 10:15 ICT snapshot.

Independent illustrative telemetry is not derived from the six Transactions samples
or the Realtime Monitor feed. Scope-specific p95/p99 values are provided separately,
not averaged. All-scope TPS is the sum of the two sample series. Latest summary and
chart/table samples agree. Null values stay unavailable; an observed zero is retained.
Alert delivery has no current measurements and no invented zero-valued chart.

## Interface

Minimal dark layout uses the existing Webportal base tokens, semantic mint/amber/coral
colors, Lucide icons, shared GSAP route/dialog transitions and loading skeletons.
Default Lao and optional English UI; authored historical evidence narratives follow
the existing English fallback policy. No live telemetry claim or simulated ticker.

Service health includes scope/range controls, four metrics, lazy ECharts throughput
and latency plots, an exact-value sample table, and searchable/sortable service
observations. p95 is solid amber; p99 is dashed coral with an equivalent HTML legend.
Mobile shows service records with 44px reference targets and no document overflow.

Details include response/queue measurements, explicit stale-data context, version,
owner, observation mode, a timeline and scoped dependencies. Queue fixtures show
queue history; latency fixtures show response history. List state, range, scroll and
reference focus are restored when returning from a detail. Header search stays local.

Rollout readiness shows five missing/incomplete review areas, an illustrative candidate,
SHADOW observation context, no approved production scope and recovery boundaries.
Readiness/drill controls are preview dialogs with shared bottom-right toasts. Drill
choices are scoped to visible services and show the related state and follow-up.
There are no activation, restart, payment-release or payment-replay controls.

## Plan trace

- P08.02.1: TPS, p95/p99, errors, lag, scope, mode/version and freshness presentation.
- P07.03.3: a timeout is distinct from a confirmed financial failure.
- P07.04: failure observation and recovery context, without executing controls.
- P08.01.2 / P08.04.1: independent approval, scope/expiry and recovery evidence remain
  prerequisites. A synthetic healthy probe is not an activation approval.

## Validation

## Visual consistency update

The full page uses 20px spacing, the existing flat bordered sections and the shared
DataTable for service records and exact sample data. Both tables retain all fields
in mobile record layouts. Sample disclosure uses the shared Lucide chevron. Service
scope selectors display bank names while retaining canonical values.

Needs-attention and missing-telemetry counts are filter actions. Incident observations
are a separate workspace tab, derived only from stored non-healthy service history,
filtered by permitted scope, state, search and observation range. These are service
observations, not invented incident tickets or financial failure conclusions. Event
links have unique return-focus keys even when one service has multiple observations.

Verified 8 services, 4 needing attention, 8 historical incident observations; BCEL
scope has 6 services and 4 incident observations. Range, empty filters, preview-only
readiness and exact event return focus pass. Service/incident/readiness and three
representative service details pass in both locales at 375px and 844px with reduced
motion. New copy remains in the central catalog. The original GSAP sidebar is retained.

TypeScript and production build passed. Existing >500kB bundle advisory remains.
Browser checks: all eight services (3 healthy, 3 degraded, 1 unavailable, 1 missing
telemetry); per-member six-service scopes and correct independent summary values;
6-minute range returns three samples; filter/sort/range/link-focus restoration;
worker timeline/dependencies; missing-telemetry nulls and no chart; out-of-scope deep
link denial; scoped drill choices; readiness/drill previews remain non-mutating;
SRE access and member-bank denial; local header search; both locales; 375px portrait
and 844px landscape without overflow; reduced motion and no runtime/console warnings.
Base `src/tokens.css` remains byte-identical to the reference Webportal.
