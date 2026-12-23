# Cases and Case Detail

Follow MASTER.md: exact Webportal tokens, Lato, global red/green/yellow semantics,
shared GSAP entrances, skeletons and bottom-right toasts. The verified local style
match is Minimalism & Swiss Style, applied as a restrained operations workspace.
The search's marketing-page pattern, generated fonts and palette are not adopted.

## Purpose and scope

P08.03.2: coordinate internal investigations, demonstrate open → assigned →
investigating → resolved → reopened, and connect scoped transactions, account
tokens, source alerts and evidence. P08.03.3: provide a route to member appeals.
These are visual mocks, not a completed case-management backend.

`case-fixtures.ts` seeds four synthetic scenarios into the existing local store:
CS-01 risk review (Q-01/Q-02), CS-03 unknown core outcome (Q-03), CS-04 resolved
member context review (TEST_B/Q-04), CS-06 reopened shadow review (Q-06).
Case chronology, notes and review targets are illustrative; they are not new
gateway events, production SLAs or verified fraud labels. Snapshot: 17 Dec 2026,
10:15 ICT. Keep original gateway outcomes distinct from later authoritative updates.

## Queue

Four scoped counts: active, high priority, overdue follow-ups and resolved.
Search case/request/alert/member/owner; filter view, member, priority, category,
status and owner; sort priority, update time or age. Metric buttons filter the queue.
Keep filters, scroll and link focus on return from details. Use semantic desktop
table and mobile cards; offer a recoverable empty view. No chart is needed for four
case examples: counts, ownership and a readable queue carry the useful information.

## Detail

Overview, Activity and Evidence views; original payment actions, shadow signals,
financial outcomes and reviewed labels stay separate. Show next follow-up,
illustrative lifecycle, linked account tokens, internal/all notes and an explicit
member-facing note preview. Case workspace remains LAPNET-only; previewing a
member-visible note does not grant bank staff access to the case.

All case commands use native dialogs with required fields and preview toasts.
Create/assign/start/escalate/resolve/reopen/note/link/evidence commands never mutate
cases, payments, labels, notes, evidence or audit records. Appeals now has a separate
mock workspace; the seeded AP-01 reference keeps its Q-01/CS-01 links consistent.

## Validation

TypeScript and production build pass. Browser checks cover queue counts/search,
filters, empty states, scope denial, return focus, history/evidence, member preview,
unchanged case state after actions, dialog Escape/focus return, native reference
validation, member-bank denial and hidden case links in Transactions. Checked
375px mobile and landscape overflow, desktop, and reduced-motion content.
