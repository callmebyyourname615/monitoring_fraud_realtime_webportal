# SLA & Latency Monitoring

Route: `#sla-latency-monitoring`; detail:
`#sla-latency-monitoring/ROUTE-A-C`.

## Scope and presentation

Authorized mock page for LAPNET Analyst/Supervisor and member-bank staff. The
member persona is BCEL/TEST_A and sees four incoming/outgoing routes. LAPNET sees
six directed cross-bank routes. ML, SRE and Auditor personas retain their existing
page restrictions. Models, Access and Audit remain closed.

Uses the existing Webportal tokens, semantic mint/amber/coral palette, Lucide,
Lato/Lao typography, shared GSAP page/dialog motion and skeletons. The UI/UX Pro Max
Line Chart result supports time-series percentiles, distinct line styles and a data
table. Minimalism & Swiss Style fits the existing master; the search's generated
glass/marketing palette is not applied. No subtitles, instructional tip panels or
secondary metric notes are added.

All new copy, including accessibility text and dynamic labels, is in
`src/i18n/locales/translations.properties` with English/Lao values. No separate page dictionary.

## Data and calculations

Independent synthetic latency fixture, fixed at 17 Dec 2026, 10:15 ICT. It is
separate from Transactions, Realtime Monitor and Member Bank Monitoring metrics.
Ten three-minute buckets cover 30 minutes; the default last five cover 15 minutes.

- Each observed active bucket has 40 measured response timings. Percentiles use
  nearest rank over pooled raw timings for the selected route/window. They are not
  averages of bucket percentiles. Trend points show each individual bucket.
- Timeout rate is timeouts / (measured responses + timeouts). Current pending
  requests are excluded from that denominator.
- Pending over SLA counts current observations older than 5,000 ms within the
  selected window. An observation at exactly 5,000 ms is not overdue.
- Missing buckets make window counts/percentiles unavailable. Charts retain real
  points and gaps. Missing pending evidence also prevents an observed SLA state.
- No traffic is observed zero requests; its undefined percentiles and zero-
  denominator timeout rate remain unavailable. It is distinct from no telemetry.
- Timeout/pending observations are network evidence. Their financial/Core outcome
  remains Not supplied; no refund, payment replay or settlement status is inferred.

Illustrative thresholds: p95 1,000 ms; p99 2,000 ms; timeout 5,000 ms; timeout budget
1%; latency warning starts at 80% of the target. Any overdue pending observation
also breaches the illustrative threshold. These are mock settings, not approved
production/member SLAs. All settings/source fields are read-only.

Default 15-minute fixtures: BCEL→LDB within SLA; LDB→BCEL near limit;
BCEL→JDB breached; JDB→BCEL within SLA; LDB→JDB no telemetry; JDB→LDB no traffic.
BCEL→JDB has p95 1,356 ms, p99 1,396 ms, 12 timeouts / 212 closed observations and
one overdue pending observation. The exception list has 13 unique records.

## Navigation and validation

Bank/direction/state/search/sort/range filters compose. Detail records resolve
against role-authorized routes independently of list filters. Shared reference
navigation restores filters, scroll and link focus on return. Request exception
dialogs show source evidence only. Charts are lazy and expose equivalent tables.

Verified: TypeScript and central locale checks; source calculations, null/zero
semantics, six role scopes, member foreign-route denial, scoped incoming/outgoing,
empty filter results, 15/30-minute windows, request-dialog evidence, filter/focus
restoration, Lao/English and 375px list/detail/dialog layouts. Production build and
final checks passed. Viewports 1250px, 844px landscape and 375px had no horizontal
overflow. The 30-minute idle-route history contains 200 measured responses; its
15-minute window correctly shows no traffic. Header search stays on the SLA page.
Existing ECharts/bundle-size advisories remain. Request IDs remain stable between
observation windows.
