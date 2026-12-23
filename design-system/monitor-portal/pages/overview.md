# Overview

Apply the Member Bank Monitoring visual treatment to the entire page: header and
filters, divided summary strip, activity chart, decision breakdown, member table,
attention queue and gateway telemetry. Every content section uses the background
token, a 1px raised-surface border and input radius. Remove filled card/tile
decoration, while retaining semantic status colors and the blue action accent.

Summary metrics remain clickable; label/value pairs sit between thin dividers.
Request/value selection uses an underlined selected state. Keep ECharts, chart
data disclosure, scoped counts, filter/navigation actions and missing telemetry
semantics. On narrow screens the summary and telemetry use two columns; content
sections stack with 16px internal gutters. Desktop gutters are 20px.

Verified chart measure switching, member scope, responsive list data and reduced
motion alongside the workspace-wide review described in `workspace-minimal.md`.

Inherit the MonitorPortal master and Member Bank Monitoring table treatment.
Member activity and the expandable transaction-activity data view use the shared
`DataTable`: muted headers, subtle row dividers, 12px vertical cell padding,
tabular numbers and right-aligned numeric columns. Mobile cards keep every field
instead of hiding columns or requiring horizontal scrolling.

Member activity combines the official bank logo and name in the existing scope
filter action. Requests, decision mix and gateway modes remain independent data
fields. The decision bar retains textual counts. Bank selector values remain
canonical TEST_A/TEST_B while displaying BCEL/LDB.

The chart data table retains the recorded cumulative observations, with time,
requests, value in LAK, blocks and would-block counts. ECharts, chart filters,
summary metrics and attention actions retain their existing data behavior.
All displayed messages resolve through the central locale catalog.

Verified both data views, member scope, Lao/English and responsive layouts at
375px, 844px and 1440px. TypeScript, locale checks and production build pass.
