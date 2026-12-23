# Labels & Feedback — visual mock

Canonical route: `#labels`, detail `#labels/LBL-01`. Learning navigation and the
existing role matrix are retained. Only existing LAPNET analyst/supervisor personas
have page access; member-bank staff, ML specialists, SREs and auditors retain their
existing permissions. UI permissions are prototype presentation, not server controls.

## Scope and evidence

Five independent mock review records cover pending, verified, correction pending
and withdrawn states. Only LBL-01 references current Q-01 / REP-BATCH-01 / ROW-A01.
The member claim of legitimacy is not verified by a matched request, gateway block
or report intake. Its independent supporting evidence remains incomplete.
Four explicitly archived scenarios demonstrate revision workflows without claiming
current payment evidence. The archived verified example does not affect the current
Models readiness count or Transactions reviewed label. Legacy prototype label state
is displayed with unknown original reviewer/timestamps rather than invented metadata.

The queue has search, member/state/source filters, updated-date sorting, scoped metrics
and responsive record cards. Detail offers overview, evidence and revision history.
LBL-03 preserves effective archived revision 1 separately from candidate revision 2.
LBL-02 retains superseded history; withdrawn revisions remain visible for provenance.
No new chart is needed for this five-record review queue.

## Interaction

Proposal, verification, correction and withdrawal actions only open dialogs and
shared bottom-right preview toasts. Neither business state nor audit/model/dataset
state is written. Independent SUP-02 review requires the exact pending revision,
a different proposer, assigned-reviewer compatibility and evidence readiness.
Maker self-verification is disabled and guarded again by the action callback.
Correction previews create the next proposed revision number. Withdrawal previews
are limited to the independent supervisor on a verified example. Required reasons
and explicit revision/scope confirmation apply to previews.

Frozen historical datasets are never rewritten; verified examples still need a
separate dataset scope/maturity review. Unverified/withdrawn candidates are excluded
from new selection. There is no payment replay or release control.

Uses portal base tokens, semantic status colors, shared Lucide icons, GSAP route and
dialog transitions, and default Lao/optional English UI. Authored English evidence
narratives follow the existing locale fallback policy. Filters, sort, scroll and
record-link focus are restored on detail return. Deep links resolve within member
scope independently of queue filters.

## Validation

TypeScript and production build passed. Browser checks covered 5 reviews (2 pending,
1 verified, 1 correction pending, 1 withdrawn), TEST_A=3 / TEST_B=2, preserved filters
and link focus, disabled maker and missing-evidence verification, independent SUP-02
verification preview with unchanged status, next correction revision 3, withdrawal
and proposal previews without mutation, two-revision history, member-bank detail
denial, and Lao queue/detail at 390px without horizontal overflow.

This documents a visual prototype. It does not mark production plan items complete.
