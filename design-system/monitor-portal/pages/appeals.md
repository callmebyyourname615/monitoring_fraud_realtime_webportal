# Appeals and Appeal Detail

Follow MASTER.md: exact Webportal tokens, Lato, global semantic red/green/yellow,
shared GSAP entrances, shared loading skeleton and bottom-right toast feedback.
Use a restrained operations layout with clear ownership, status, source and next
follow-up. The verified local style match is Minimalism & Swiss Style; generated
marketing patterns, fonts and palettes are not adopted.

## Purpose and fixtures

P08.03.3: demonstrate member-reported possible false blocks, supporting context,
member coordination and review disposition. Keep the appeal disposition separate
from the gateway decision, financial outcome and independent verified label.

`appeal-fixtures.ts` supplies four fixed synthetic scenarios as of 17 Dec 2026,
10:15 ICT: AP-01 Received, AP-02 Under review, AP-03 Awaiting evidence and AP-04
Resolved. AP-01 links to existing TEST_A/Q-01, AL-01 and CS-01. The other three
are explicitly archived demo requests with separate snapshot IDs. They never enter
the six-row Operations transaction totals and never link to nonexistent transaction
details. AP-04 belongs to TEST_B; bank staff are restricted to the three TEST_A
examples. All review targets, assignments and archived chronology are illustrative.

The initial legacy `store.appeal` summary is seeded from AP-01 so existing
Transactions, Alerts, Cases and Labels references remain consistent. It is a
compatibility summary, not a second editable workflow. The former `Investigations`
component and its appeal/label mutation controls have been replaced by this route.

## Queue

Show scoped active/awaiting-evidence/overdue/resolved counts; status/view buttons;
appeal/reference/request search; member, priority, source and reviewer filters;
recent-update, oldest and priority sorting. Support empty views and preserve filters,
scroll and link focus when returning from detail. Use a semantic table on desktop
and cards on narrow screens. Counts and timeline are sufficient for these fixtures;
do not invent historical chart data.

## Detail and permissions

Overview, Activity and Evidence views show member explanation, shared response,
original payment snapshot, review progress/disposition, evidence references and
chronology. Do not infer that optional evidence collection happened merely because
a review is resolved. Resolution with insufficient evidence leaves UNKNOWN labels.

LAPNET analysts/supervisors see reviewer assignments, internal notes, private
evidence/events and internal case/label links. Member-bank staff see their own
records, shared updates and member-provided references only. Private evidence,
internal events, internal notes, owner controls and case links are hidden. Pager,
counts, search and direct links use the same member scope.

## Mock commands

Submit, begin review, assign, request evidence, resolve, note and provide evidence
all use native dialogs with required fields and preview-only toasts. Internal reason
and member-facing response use separate fields. Evidence is a fictional EVD-
reference; no upload or message delivery occurs. No command changes appeal state,
assignment, evidence, notes, audit, payment or reviewed label.

`#appeals/new` opens the submission preview. The currently eligible blocked payment
already has AP-01, and the form explains that it previews the layout without creating
a duplicate. An out-of-scope source has no eligible current blocked request.

## Validation

TypeScript and Vite production build pass; browser console has no errors. Checked
status/search/priority/source filters, empty view, archived snapshots, focus/filter
return, scope denial, unchanged records after preview commands, synthetic reference
validation, dialog Escape/focus return, member-private evidence/activity filtering,
TEST_B denial, existing cross-links, header search, new-route compatibility,
375px/tablet/landscape overflow and reduced-motion content. No new dependencies.
