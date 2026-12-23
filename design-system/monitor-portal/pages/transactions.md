# Transactions and transaction detail

Inherit the MonitorPortal master. Keep the existing `/transactions` and
`/transactions/<request_id>` hash routes.

The list provides scoped snapshot metrics, reference/request search, member and
observation-window controls, quick action/outcome filters, sorting, pagination,
empty states and an optional ECharts activity panel. Internal advanced filters add
gateway mode, shadow result and reviewed label; bank staff can filter their own
financial outcomes. Counts and chart data must come from permitted records.

Desktop rows use aligned amounts, request IDs and member names to distinguish
repeated references. Mobile cards show the same action/outcome information.

The list uses the shared `DataTable` from Member Bank Monitoring: a flat bordered
frame, muted column headers, subtle row dividers and 12px vertical cell padding.
Columns are reference/request, recorded time, bank logo/name, amount in LAK,
gateway decision and core outcome. Status icons keep their semantic colors with
plain text, without pill backgrounds. Recorded time and amount header controls
share the existing sort state. Mobile cards retain all six fields.

Displayed bank names are BCEL/LDB; selector values remain TEST_A/TEST_B. Reference
links use the shared review navigation for native links and return focus/scroll.
Verified sorting, pagination, detail return, member-only records, Lao/English and
375px, 844px and 1440px layouts.

Detail separates requested amount, gateway decision, latest core outcome and
internally reviewed outcome. LAPNET roles receive tokenized account links,
decision-time reasons, explicitly missing metadata, original-event timeline,
later outcomes and related work links. Bank staff receive their own submission
and financial outcome information and can follow the existing appeal flow.

List state lives above the detail component. Return restores the originating
reference's focus and scroll. The result container remains visible during this
restoration; entrance animation is applied to the heading and summary instead.
