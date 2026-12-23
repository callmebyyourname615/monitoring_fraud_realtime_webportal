# Reconciliation and Detail

Use MASTER.md and the existing Overview/Alerts/Cases visual system: exact Webportal
tokens, Lato, shared semantic status colors, GSAP entrances, shared skeleton and
bottom-right toasts. Keep the workspace restrained, readable and responsive.

## Data and meaning

P08.02 / P08.03: follow financial outcomes after gateway decisions and link scoped
transactions, alerts and internal investigations. This is a mock payment-status
workspace, not ledger balancing or a completed reconciliation service.

Use only the existing six-request Operations fixture. Five requests were forwarded;
Q-01 was blocked before dispatch and is excluded. At 10:15 ICT on 17 Dec 2026,
Q-03 is UNKNOWN (210,000 LAK). Q-02/Q-04/Q-05/Q-06 have stored final outcomes,
including Q-05 FAILED. `Resolved` means a definitive core outcome is available;
it does not imply payment success or a preceding UNKNOWN state. No new payment
records, settlement balances or historical exceptions are invented.

The legacy `store.reconciled` flag remains readable for compatibility: when present,
EV-REC-03 supplies a later SUCCESS at 10:14 while the original UNKNOWN stays intact.
The new UI never toggles this flag. Source core-response IDs/timestamps are absent
from the fixture and must display as not supplied. Do not use request time as
confirmation time. Q-03's 10:10 review target and owner assignments are illustrative.

## Queue and detail

Scoped/windowed counts: unresolved, overdue follow-ups, confirmed outcomes and
amount pending confirmation. Unresolved/Resolved/All records views, request/reference
search, member/time/outcome/owner/target filters, and request-time/amount sorting.
Use a desktop table and mobile cards. Preserve filters, scroll and link focus when
returning from a detail. Resolve deep links independently of queue filters/time.

Detail shows original/latest core outcomes, gateway action, dispatch state, missing
timestamps, request-to-outcome chronology, follow-up context and related work.
Keep risk decisions separate from core outcomes. Use counts and timeline rather
than inventing a time-series chart over this small fixed fixture.

## Permissions and preview actions

LAPNET analysts/supervisors can preview acknowledge, assign and note dialogs. All
commands only show a toast; they never change payment/core/alert/case/audit/note or
assignment state. The former mutation control for receiving a status update is removed.

Member-bank staff can monitor only TEST_A. They have no case links, internal notes,
owner filters, scope selector or workflow controls. Alerts and Transactions link
to reconciliation according to the same page permissions. Direct links to another
member or an unforwarded request show an unavailable view. UI checks remain prototype
presentation, with server authorization outside this mock implementation.

## Validation

The queue uses the same `DataTable` and flat frame as Member Bank Monitoring.
Payment/member combines the official bank logo, reference, request ID and bank
name. Amounts align right beneath the LAK column heading. Follow-up state, core
outcome and review target remain separate; only internal roles see owner details.
Member staff see received time instead. Semantic statuses use icons and plain
text. All fields remain available in mobile cards.

Verified unresolved and failed-outcome filters, detail return focus, own-bank
visibility and Lao/English layouts at 375px, 844px and 1440px. Request IDs remain
the navigation keys, including records with repeated references.

Browser checks: 1 unresolved / 4 confirmed; resolved FAILED messaging; search and
empty views; time-window counts; member scope and direct-link denial; return focus;
preview commands preserve state; dialog Escape/focus; bank read-only presentation;
375px, tablet and landscape overflow; reduced-motion timeline. TypeScript and Vite
build pass. No new dependencies.
