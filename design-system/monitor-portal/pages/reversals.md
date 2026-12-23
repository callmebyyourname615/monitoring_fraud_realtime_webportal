# Reversal Monitoring + Reversal Detail — mock

Routes: `#reversal-monitoring` and `#reversal-monitoring/REV-001` through REV-008.
Operations navigation adds this page for existing internal AN/SUP personas and
member-bank staff. ML, SRE and auditor roles are denied. Models, Access and Audit
remain disabled. There are now 20 implemented main mock routes, 17 enabled.

## Scope and meaning

Eight independent synthetic cross-bank observations represent Pending=1, Processing=1,
Completed=2, Failed=1, Unknown=1 and Not required=2. BCEL/TEST_A member staff receive
only the six incoming/outgoing records involving their bank; foreign deep links and
internal coordination details are withheld. Internal bank filters include BCEL, LDB
and JDB. Duplicate original references are resolved by unique reversal record ID.
Detail lookup uses the full permitted bank-scoped set, independently of queue filters.

Original request ID/reference, gateway decision, dispatch, financial outcome, debit
evidence and later reversal evidence remain distinct. Original FAILED is preserved
when a separate completion source confirms returned funds. Unknown debit or return
amounts are unconfirmed rather than zero. The zero-debit example has explicit mock
originator evidence and is not inferred from a gateway BLOCK.

`shouldRevert` uses illustrative captured 0/1 values independently from reversal
completion. A requested reversal is not a completed return. Production authority and
mapping remain unverified under Plan/HANDOFF D05 and P01.03.3; no real contract or
financial source is claimed. The independent fixture is not linked to historical
Transactions or the ephemeral Realtime feed by coincident references.

Four open follow-ups, two completed reversals, 1,575,000 LAK confirmed returned and
25-minute oldest waiting age agree with the fixed 17 December 2026, 10:15 ICT data.
Only explicit Completed observations contribute confirmed amounts. Closed rows do
not accumulate waiting age. No automatic refund, transfer, replay or state mutation.

## Interface

Portal tokens, Lucide, shared GSAP route/dialog motion, Lao/English UI. Minimal queue,
original-direction bank logos, bank/status/flag/direction filters, priority/update/age
sorting and exact-ID links. Overview, timeline and original evidence detail views.
Internal follow-up opens a required-reason preview and shared toast only. Member staff
have no internal note/button. Search stays local; filters, scroll and record-link
focus survive detail return. Shared reference URLs now use the canonical slug helper.

Realtime Monitor separately adds a seventh Should revert column, 0/1 in mobile and
request detail, stable across event revisions. Its synthetic flag is independent of
Core outcome. Repeated Interbank labels are removed from all-bank route cells; member
incoming/outgoing labels remain informative. Original new-arrival GSAP and fullscreen
layout remain available.

## Validation

TypeScript and production builds passed; existing chart bundle advisory remains.
Browser checks: eight queue records, 2 zero / 6 one flags, 3 timeline observations,
original FAILED preserved alongside confirmed 975,000 LAK, filter return focus, bank
A six records with 3 incoming/3 outgoing, preview non-mutation, member six-record scope
and foreign-detail denial, hidden internal coordination, 375px list/detail and 844px
landscape without overflow, filtered deep-link resolution, local toolbar search,
Realtime seven columns/0-1 values/no Interbank row labels, 1680/1440/1280px cells and
fullscreen headers without overflow. Disabled pages and original role boundaries stay
in place; other denied personas return no reversal records even at the data helper.

## Full-monitor column follow-up recommendation

Prioritize source response code/reason, pending waiting age and independent reversal
status. Show channel, source update timestamp, measured processing time and trace ID
in detail or optional columns when the source contract supplies them. No response
codes, latency measurements or inferred return confirmations were invented for the
Realtime table.
