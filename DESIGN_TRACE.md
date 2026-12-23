# MonitorPortal design trace

Reference: `/Users/macbookpro/Desktop/LAPNET_STUDIO/Webportal`.
Verified on 17 December 2026.

## Product purpose

MonitorPortal is the operations interface for LMPS Secure real-time fraud prevention.
The project objective is documented in `../LMPS_Secure/Plan/README.md`; the portal's
scope is defined in `../LMPS_Secure/Plan/P08.md`.

The gateway assesses payments before LMPSCore. Operations users monitor decisions,
inspect transaction evidence and account relationships, handle alerts and cases,
review false blocks, and manage policies and verified feedback within their role
and member scope. The payment path does not wait for per-payment human approval.
A high risk score or a blocked payment does not establish confirmed fraud.

This change applies the reference design system to the existing synthetic prototype.
It does not complete the backend, authentication, gateway integration, or P08 acceptance.

## Exact design tokens

`src/tokens.css` is a verbatim copy of the reference's `src/tokens.css`.
All 61 tokens match, including color, spacing, radius, typography, layout and shadow.
The browser's computed custom properties were checked against all 61 reference values;
there were zero differences.

SHA-256 of both CSS files:
`8d8a47f5f4b863e93e6a5d27dd2ff8506571c0c249e587236c5147f682433e34`.

The old local palette already matched most values. The reference specifies an 80px
header and 44px button height. Both values are now synchronized. Lato 400/700/900
and Noto Sans Lao are loaded with the same font import as the reference.

`src/tokens.json` is generated directly from the copied CSS, preserving exact values.
To synchronize again:

```sh
pnpm tokens:sync '/Users/macbookpro/Desktop/LAPNET_STUDIO/Webportal/src/tokens.css'
```

`src/index.css` maps the portal's existing Tailwind semantic names to reference
variables. Application-specific success/monitor/block status colors remain separate aliases;
they do not override reference tokens. Responsive layout rules remain tailored to
the transaction investigation interface.

## Shared animation

Copied from the reference with existing values preserved:

- `src/animation/motion.ts`: all original durations, easing, reveal presets and loader settings are preserved. The shared `motion.toast` settings were subsequently added for the global notification system.
- `src/animation/motion.css`, `Skeleton.tsx`, `index.ts` and `portal-loader.css`.
- `public/branding/lapnet-loading-source.png`.

The shared `Skeleton.tsx` and `motion.css` were subsequently customized at the user's
request: GSAP now drives a diagonal shimmer and soft opacity pulse using
`motion.shimmer` / `motion.skeleton`. Loops pause offscreen and in hidden tabs;
reduced motion keeps a static surface. Existing Skeleton consumers inherit the
effect without an artificial loading delay. Browser checks confirmed the GSAP
transform, reduced-motion cleanup, restart and zero remaining tweens after unmount.

`PortalLoader.tsx` keeps the original SVG water mask, gray track, white fill, wave
motion, percentage, dots, success state, backdrop blur, focus restoration and cleanup.
The reference's locale hook was replaced with the same English labels because this
prototype has no locale provider. `installMotionTokens()` runs in `src/main.tsx`.

The loader shows on initial entry. Later views only show it when pending assets
remain after the original 450ms delay. Images and fonts settle on success or failure;
ready views open immediately. Progress describes these assets, not backend readiness.
Navigation, identity, scope, session and reset changes cancel the previous loader.
Search and table filtering do not mount a full-page loader.

Content and dialogs use the shared entrance presets. The replay sample's existing
pending state now uses the shared shimmer Skeleton.

## Validation

Relationships now has a dedicated lazy explorer with ECharts graph selection,
member-scoped node IDs, explicit request-status edge styles and an equivalent native
evidence list. The former inline Workspaces branch is removed. Responsive graph
coordinates preserve symbol/text aspect ratio, with mobile list-first presentation.
All/Successful modes preserve the distinction between requests and confirmed core
outcomes. Shared PortalChart now exposes an additive graph-selection callback.
See `design-system/monitor-portal/pages/relationships.md` for scope and validation.

Accounts + Detail now derive nine observed tokens from the original six-request
fixture. Member-scoped canonical IDs prevent merging reused tokens; legacy token
links resolve only when unique. Request value and known-successful value are
separate, with a lazy ECharts direction comparison and equivalent exact-value table.
No account balances or historical baselines are invented. Transaction/Case links
and the existing Relationships mock carry member scope. The old Accounts branch
was removed from Workspaces; Accounts retains the existing LAPNET-only permissions.
See `design-system/monitor-portal/pages/accounts.md` for interpretation and validation.

Appeals + Detail now use four fixed mock scenarios covering Received, Under review,
Awaiting evidence and Resolved. AP-01 links to the original Q-01 / AL-01 / CS-01;
three archived demo request snapshots stay outside current Operations totals.
`src/investigations.tsx` was replaced by the dedicated lazy Appeals route. Its former
appeal/label mutations are removed; all new commands show preview dialogs/toasts.
Member views filter private evidence, activity and internal notes in addition to
member scope. See `design-system/monitor-portal/pages/appeals.md` for details.

Reconciliation + Detail now replace the former inline dispatch-exception view.
They derive five forwarded records from the existing six-request fixture, with
one UNKNOWN outcome and four stored final outcomes. A resolved status check can
have a FAILED financial outcome. Core response timestamps/IDs are not fabricated.
See `design-system/monitor-portal/pages/reconciliation.md` for data and role boundaries.
The former "Receive status update" mutation is replaced by preview-only follow-up
dialogs. Member-bank staff can read their own records without internal case links,
owner information or workflow actions. Related links follow the page permission.

Cases + Case Detail now use the shared visual system and four synthetic case
scenarios over the existing transaction fixture (`src/case-fixtures.ts`). See
`design-system/monitor-portal/pages/cases.md` for P08.03 mapping and mock boundaries.
The queue and detail replaced the former Cases branch of `Investigations`; Appeals
subsequently moved to its own mock route. Seeded case links are restricted by `canSee` in
Transaction Detail so member-bank staff cannot see internal case identifiers.
All new case actions only open previews/toasts and leave business state unchanged.

- `pnpm exec tsc --noEmit` and `pnpm build` passed.
- CSS byte equality, all 61 JSON values, shared motion files and logo asset matched the reference.
- Browser check: all 61 computed reference properties matched.
- Initial entry showed progress and blocked background interaction; completion restored it.
- Ready navigation completed without a visible loader.
- Delayed and failed image requests both completed and restored interaction.
- Navigation cancellation left the correct view usable with no page errors.
- Desktop 1440×1000 and mobile 390×844 had no horizontal page overflow.
- Reduced motion completed without content transforms or looping motion.
- Dialog Escape restored focus to the transaction reference; filters and skeleton states worked.

Screenshots are in `output/playwright/monitor-{loader,ready}-{desktop,mobile}.png`.
Failed-request checks deliberately abort a synthetic image request; the resulting
network error is expected and is not an application exception.


## Overview dashboard refinement

The default entry now opens Operations / Overview. `src/overview.tsx` replaces the
old Overview panels with four drill-through metrics, an Apache ECharts cumulative
activity chart (request count / attempted LAK value), an effective-decision donut,
member activity, follow-up actions and a clearly disconnected telemetry section.

Charts derive their values from the same six Operations fixtures as the tables.
The activity chart uses real timestamp spacing, step lines and observed timestamps
only. It does not fill gaps with zero or present cumulative counts as TPS. Chart
values have an accessible table alternative; donut filters have ordinary buttons.
The member filter preserves the observation window. Reconciliation updates the
Unknown metric and follow-up queue.

The user's latest instruction applies the supplied status palette **across the entire
portal**: Allow/Success `#82DD55`, Block/Error `#E23636`, Monitor/Warning `#EDB95E`.
These values live in the global `--status-success`, `--status-block` and
`--status-monitor` variables in `src/index.css`. Tailwind utilities, shared badges,
icons, validation messages, replay charts and ECharts use these same semantic tokens.
Overview has no page-specific status override. The reference `src/tokens.css`
remains byte-identical and can still be synchronized independently.

ECharts uses modular imports, SVG rendering, ResizeObserver, cleanup on unmount and
reduced-motion support. It loads with the Overview chunk. The production build has
an advisory that this deferred chart chunk exceeds 500 KB before gzip.
Implementation references:
- https://echarts.apache.org/handbook/en/basics/import/
- https://echarts.apache.org/handbook/en/concepts/chart-size/
- https://echarts.apache.org/handbook/en/best-practices/aria/

Verified: TypeScript and production build; two rendered ECharts; 6 total / 1 block /
1 shadow would-block / 1 unknown; cumulative attempted value 4,460,000 LAK; narrow
window totals; member scope; filter drill-through; successful reconciliation;
resize at 375/768/1024/1440px without page or main overflow; reduced motion;
rendered chart colors matching all three requested hex values; no page exceptions.
Screenshots: `output/playwright/overview-final-desktop.png` and
`output/playwright/overview-mobile*.png` (the earlier mobile captures precede the
status-color refinement).


## Transactions, detail, notifications and audiences

`src/transactions.tsx` and `src/transaction-detail.tsx` replace the old transaction
panels. They retain the six stored Operations requests and resolve detail links by
request ID within permitted members. Duplicate references across banks remain
separate. A detail can open outside the list's search/time filter while retaining
that filter for the return trip.

The list supports reference/request search, member/window scope, quick filters,
progressively disclosed advanced filters, time/amount sorting, pagination, empty
states and an optional ECharts bar chart of matching recorded requests. Tables
become cards on narrow screens. Filters, sort, pagination, scroll and reference
focus survive returning from detail. Global search from detail opens the list.

Detail separates gateway action, core outcome, verified label and shadow result.
LAPNET roles see tokenized account links, decision-time explanations, absent metadata,
original timeline and later outcomes, plus linked alerts, reconciliation, cases and
appeals. It does not invent per-stage times or scores and provides no payment resend.
The original UNKNOWN remains visible after a later authoritative SUCCESS.

The user clarified two audiences: LAPNET administration/operations and **member bank
staff** monitoring their own bank, not retail bank customers. The member persona is
named Member bank staff. Its list/detail includes own-bank financial outcomes and
core-outcome filters. Internal policy/model evidence, shadow evaluations, accounts
and other banks' transactions are excluded from that view. The sidebar and profile
identify the organization context. This remains a UI prototype; production
server-side authorization and SSO are still P08 requirements.

Transient application feedback now uses `ToastProvider` / `useToast` in `src/toast.tsx`.
The old inline message banner was removed. Notifications render at the bottom right
outside the app layout, with centralized GSAP entrance/exit/progress, global status
colors, up to three items, duplicate counts, five-second dismissal, hover/focus
pause, manual close, focus restoration and reduced-motion support. Context changes
clear notifications. Clipboard failures use an error toast; snapshot refresh uses
an information toast; operation updates share this same service. Record explanations
and form validation retain their context.

Validation:
- TypeScript and production build passed. The existing deferred ECharts bundle size
  advisory remains; transactions and their optional activity chart are separate chunks.
- Six request rows and 6/1/1/1 internal metrics matched the fixture. Reference DEMO-201
  resolved separately to Q-01 / TEST_A / 2,430,000 LAK and Q-04 / TEST_B / 500,000 LAK.
- Advanced filters, empty/reset, sorting, 5+1 pagination, optional chart and Overview
  drill-through worked. Back restored the same reference focus, search, sort and scroll.
- Copy wrote the actual reference to the clipboard. Global detail search opened the
  filtered list. Narrow-window list counts and independent permitted detail lookup passed.
- Reconciliation preserved original UNKNOWN and added the later SUCCESS. SHADOW
  details kept hypothetical BLOCK distinct from actual ALLOW.
- Member bank staff saw five TEST_A requests, only financial outcome advanced filters,
  and their own outcomes; direct Q-04 access was denied without another bank's data.
- List and detail passed 375/768/1024/1440px checks without main/page overflow.
- Toast tests passed success/info/error, maximum-three stacking, deduplication,
  auto-dismiss, pause beyond five seconds, manual close, focus return, context cleanup,
  reduced motion and mobile safe layout. No inline success banner remained.
- Browser validation recorded no page exceptions in the final flows.

Current visual/interaction guidance is recorded in
`design-system/monitor-portal/MASTER.md` and `pages/transactions.md`.
Screenshots include `transactions-final-desktop.png`,
`transaction-detail-final-desktop.png`, `transactions-mobile*.png`,
`member-bank-transaction-mobile.png`, and `portal-toast-mobile.png` in `output/playwright/`.


## Alerts and alert detail — visual mock phase

The user narrowed this phase to page mocks. `src/alerts.tsx`, `alert-detail.tsx`,
`alert-dialog.tsx`, `alert-ui.tsx`, `alert-data.ts` and `alerts.css` provide the queue,
record detail, public member-bank view, workflow dialog previews and synthetic
notification history. Queue filters, navigation and read markers are UI interactions.
Workflow actions show an information toast; they do not transition alert/case/payment
state or call an API. Illustrative acknowledgment targets are labeled as demo values.

The member-bank persona can view scoped Alerts. Private risk evidence, owner controls,
delivery history and triage actions are omitted from its detail view. The original
Cases and Appeals prototypes remain in place. Further pages should follow the user's
mock-only preference recorded in the design-system master.

Verified TypeScript/build, two fixture queue rows, responsive queue/detail layouts at
375/768/1024/1440px, LAPNET/member-bank presentation, unavailable record handling,
delivery-tab display and mock acknowledge/close/assign actions leaving status New.
Browser checks recorded no page exceptions. Screenshots are
`output/playwright/alerts-mock-{desktop,mobile}.png` and
`output/playwright/alert-detail-mock-{desktop,mobile}.png`.


## Sidebar animation refinement

`src/sidebar.tsx` and `sidebar.css` replace the inline Workspace navigation markup.
The existing role filters, navigation, compact icon mode and palette are retained.
Each submenu has a scoped reversible GSAP timeline for expansion, child-label stagger
and chevron rotation. Rapid toggles reverse the existing timeline. Closed panels are
inert / aria-hidden and keyboard focus returns to their header when needed.

The active marker uses one reusable quickTo transform tween, a ResizeObserver batched
with requestAnimationFrame, and explicitly cleaned-up visibility styles. Existing
motion tokens are unchanged; new timings are centralized under `motion.sidebar`.

Verified initial load, submenu transitions, nine rapid toggles, final marker alignment,
keyboard collapse focus, compact navigation at 390px, reduced-motion final states,
and role changes between LAPNET and member bank menus. The active marker stayed
visible and aligned in all final checks. TypeScript and production build passed;
no page exceptions occurred in the sidebar interaction checks. Screenshot artifacts:
`output/playwright/sidebar-gsap-{desktop,mobile}.png`.


Sidebar highlight refinement: clicking a group header now selects and animates its
highlight immediately while the current page stays open. Collapsing that group keeps
it highlighted. Selecting a subpage or using browser Back resynchronizes the header.
Verified Investigations selected from Overview without a route change, marker
alignment, collapsed selection, Intelligence selection and browser Back to Operations.

## Simulations mock phase

Added the scoped simulation library and detail views in `src/simulations.tsx` and
`src/simulation-detail.tsx`, with static scenarios in `src/simulation-data.ts`.
The completed fixture separates hypothetical comparison actions from original
gateway/core evidence. ECharts grouped bars include an equivalent value table;
queued and missing-data scenarios have no fabricated result charts. Preview forms
leave workflow stores unchanged. The former mutating Simulations branch and timer
were removed from Workspaces. P-08 now links directly to SIM-P08.

Lao/English copy, responsive cards, reduced motion, retained filters/focus, member
scope denial and member-bank access checks were verified in the browser, alongside
TypeScript and the production build. See `design-system/monitor-portal/pages/simulations.md`
for fixture provenance and validation details. No P08 plan item is marked complete.
