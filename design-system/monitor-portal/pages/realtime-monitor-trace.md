# Realtime Monitor — pre-implementation trace

## Existing sources inspected

- `src/App.tsx`: hash-route lookup uses `groups` and `slug`; current bank persona MB-03 is forced to TEST_A. `go` resets main scroll and shows route loader. Therefore live intake must update local page state without navigation or route-wide loading. Header search currently routes unrecognized pages to Transactions and needs a local Realtime Monitor branch.
- `src/demo-data.ts`: six historical requests have a single member request scope. This does not prove the receiver bank. Changing those fixtures would affect Accounts, Relationships, Reconciliation, Reports and policy simulations. They remain untouched. Existing references may repeat across members.
- `src/operations.tsx`: modern pages are lazy loaded with skeletons. Its `rows` filter is based on the historical single-member model, so it must not be reused as the realtime authorization predicate.
- `src/animation/motion.ts`: shared GSAP instance/useGSAP, reduced-motion media and centralized timings. The new feed needs transform/opacity animation, interruption cleanup and unchanged shell tokens.
- `src/portal-ui.tsx`, `src/alert-ui.tsx`, `src/tokens.css`, `src/index.css`: existing icon, dialog, facts, surface and semantic status systems. The supplied image is a layout reference only. No customer names, avatars, checkboxes or copied gradients are needed for payment monitoring.
- P08.01/P08.02: role/member scoping, decision-time evidence, freshness and no payment replay. The requested feature is a UI mock; it does not implement server-side stream authorization or complete plan requirements.

## Scope contract

The new synthetic feed declares `senderBank` and `receiverBank` explicitly. LAPNET analyst/supervisor views can inspect all demo members and filter a member. MB-03 receives only rows where senderBank OR receiverBank equals TEST_A. Both sides TEST_A yield one Internal row. B→A is Incoming, A→B is Outgoing; B→C is never exposed to MB-03. Bank routing is fixture metadata, not inferred ownership of historical account tokens. ML/SRE/Auditor keep their existing workspace matrix and do not gain realtime access.

Separate RT request IDs and fictional SYN tokens avoid misleading links into historical Transactions, whose bank scope cannot currently represent inbound records. Row inspection uses a read-only live-event dialog with the same scoped lookup as the list. Existing transactions and reports are not mutated.

## UI and event contract

Operations → Realtime Monitor (`#realtime-monitor`). Eight desktop columns: event time (ICT), reference + request ID, sender→receiver banks/direction, masked synthetic sender→receiver tokens, amount/currency, gateway decision + mode/would-action, dispatch, core outcome. Selected row highlights and opens scoped detail. Mobile uses equivalent cards. Search, direction and member filters operate on authorized data. Counts are for the retained authorized window; filters and retention are labelled, not represented as global historical totals or actual TPS.

A deterministic mock clock begins at 17 Dec 2026 10:15 ICT. New requests enter periodically; later mock outcome events update the same request ID/revision. Blocked requests are not forwarded and never receive a successful core outcome. Retain at most 80 visible/buffered authorized rows. No backend, payment dispatch, durable audit or verified labels are involved.

Pause, hidden-tab state, inspecting a row, scrolling below the feed top and keyboard focus inside the list hold visible updates. Intake continues into a bounded buffer; existing rows are not moved under the reader. Resume explicitly merges buffered revisions by ID and returns the feed to its top. Scope/search changes do not reveal forbidden buffered data. No auto-scroll when new events arrive during reading.

GSAP captures previous keyed row positions before DOM update, then animates the inverse Y offset to zero and fades/slides new rows into place. No height animation. Later revisions briefly highlight the existing row. Kill interrupted tweens and clean up on unmount; reduced motion renders final positions without motion. Hidden tabs produce no animation. Announce summaries rather than marking the entire changing table as an aria-live region.

## Planned files and checks

New: realtime-data.ts, realtime-monitor.tsx/css; copy is now centralized in i18n/locales/translations.properties. Integrate groups/permission, lazy route, search routing, motion settings and catalog. Validate TypeScript/build, all/incoming/outgoing/internal scopes, foreign ID denial, pending→final update without duplicate rows, pause/buffer/resume, scroll hold, hidden tab/reduced motion, focus, native filter values and mobile layout.

## Implemented refinements and verification

The route and role matrix, isolated RT fixture model, keyed ID/revision merge and bounded buffers are implemented. Desktop table and mobile cards use original BCEL/LDB/JDB images; only RT presentation maps TEST_A/TEST_B/TEST_C to these brands. No ownership or real bank routing is claimed. Asset provenance is recorded in `public/banks/README.md`.

Fullscreen uses native Fullscreen API with a fixed-window fallback. In fullscreen the heading, description and metrics are hidden as requested; small bottom-right controls retain pause/resume and exit. First entry in each browser session shows a GSAP-animated Esc guide with modal focus handling and a Got it button. Dismissing via Esc exits fullscreen. The sessionStorage flag prevents repeated hints in that tab. Intake buffers while the guide is open.

Amounts are bold 900 at 18–25px on desktop and 28px on mobile. Financial FAILED/blocked requests are red; monitored requests are yellow; ordinary successful requests are green; pending requests retain the neutral color. Failed takes precedence over monitor. Global semantic aliases were subsequently changed at the user's request to mint #54C995, amber #E4B65F and coral #E87575; all charts, badges, amounts and toasts inherit these aliases. Original Webportal base tokens and bank brand artwork remain unchanged.

Verified: TypeScript/build; native fullscreen entry/exit; hidden heading and metrics; first hint appears once and second entry does not repeat it; 900-weight enlarged amounts with correct semantic colors; logos load and keep proportions; paused row count stays fixed while buffering and resume merges updates; maximum 80 unique retained IDs and highest-revision merge; blocks are never sent/successful; bank staff see only BCEL-originating/receiving/internal examples; Incoming ends at BCEL and Internal has BCEL both sides; foreign deep ID RT-00003 is denied; 375px portrait and 844px landscape do not overflow; reduced motion and Lao labels are supported. Screenshot artifacts are `output/playwright/realtime-*.png`.

Fullscreen density refinement: 8px desktop / 4px mobile viewport padding; accessible labels are visually hidden only in fullscreen; controls remain at least 44px. Filter spacing is 4–8px, running status strip 24px, and rows use 76px height with 4px gaps. A flex/grid viewport layout gives all remaining height to the scrollable list instead of fixed height deductions. Footer reserves space for bottom-right controls. Normal mode is unchanged. At 1680×1050 the live list measures 913px high; at 375×812 it measures 635px with no page overflow, and controls retain a minimum 44px height. TypeScript and production build passed. Screenshot: output/playwright/realtime-fullscreen-compact.png.

Regular-workspace visual refinement: replaced the generic breadcrumb/title block with a compact Operations eyebrow and mock-feed tag, aligned fullscreen and primary feed controls, and consolidated stream status plus the three counters into one restrained surface strip. Smaller icon tiles, consistent separators and tabular numbers clarify hierarchy. Search/member/direction remain labelled native controls. Buffered updates now use a labelled refresh icon in a reserved toolbar slot when pending, removing the duplicate action row without restoring the deleted status text/counters. Fullscreen retains its separate compact layout and bottom-right tools. Scoped GSAP route reveals, shared tokens and role filters are preserved. Verified buffer refresh, empty status strip, desktop/mobile overflow, native fullscreen and production build. Screenshots: realtime-clean-header.png and realtime-clean-header-mobile.png.

### Table refinement — 18 December 2026

Kept the eight existing columns. Reduced row surfaces and logo tiles, fixed proportional
column widths, aligned the amount header and values to the right, and separated smaller
LAK units from bold semantic amount figures. References include their request IDs inside
the same 44px target. Core outcomes use a compact Lucide icon and label, with CircleMinus
for not applicable; gateway outcomes keep tinted badges. Dispatch uses localized
"Not forwarded" instead of a raw enum. Fullscreen stays compact, mobile uses cards,
and existing keyed GSAP feed transitions and pause-on-read behavior remain in place.

Column review: the current identity, routing, amount, gateway, dispatch and core fields
cover the fixture. Consider pending age once reliable event timestamps exist, then
channel and latency if provided by the source. No additional mock telemetry was added.

### Minimal table redesign — 18 December 2026

The user authorized an independent minimalist direction, superseding the earlier
card-row and eight-column presentation. The table now has six primary columns:
Transaction (reference and request ID), Time with ICT/date in the header, Bank route,
Amount (LAK in the header), Gateway decision/mode, and Core outcome/dispatch.
Sender and recipient tokens remain available in the read-only request dialog and
search. Existing scope filtering and original event semantics remain intact.

Rows use the portal background, thin horizontal dividers and restrained hover/focus
states. Removed per-row surfaces, rounding, header icons and repeated date/currency
text. Currency remains available to assistive reading on each amount. Bank logos
use their original images at 36 × 30px; their readable names remain in alt/title.
Gateway and core states use Lucide symbols with text rather than enclosing badges.
The regular table uses 68px rows and fullscreen uses 64px rows. Mobile presents the
same quiet vertical list with inline currency and a 44px reference target.

Validation: TypeScript and production build passed; Lao desktop, 1440px, 1280px,
375px phone, 844px landscape, fullscreen, detail opening and Escape tested without
horizontal overflow or runtime errors. Confirmed six columns and 64px fullscreen
rows. Reduced-motion updates are static, normal feed remains keyed GSAP, and
member-bank rows still require the bank to be sender or receiver.

### Cross-bank scope and arrival recognition — 18 December 2026

Removed same-bank fixture routes. Admission, member visibility and bounded merge
reject senderBank===receiverBank, so internal traffic cannot enter counts, buffers or
detail selection. Direction has no Internal option. All-bank monitoring displays a
fixed Cross-bank only direction; selected banks retain Incoming/Outgoing filters.

A newly displayed request is timestamped by ID in a bounded arrival map. GSAP slides
it from above while existing rows keep spatial continuity; a three-second row tint,
New marker and leading flash identify the arrival. Revision updates reuse the same
ID and remaining marker lifetime, never create a second transaction. Initial fixture
rows do not animate as arrivals. Reduced motion shows a static timed marker. Cleanup
removes animations/timers on update/unmount; existing pause/read/hidden buffering and
fullscreen behavior are preserved. Verified RT-00013 rev1 → rev2 on one row, visible
New marker/tint, exclusively different sender/receiver logos and static reduced mode.

### Should revert column — 18 December 2026

Added the requested seventh column with explicit synthetic 0/1 flags, mobile and
request-detail equivalents. Values remain stable across event revisions and do not
confirm financial reversal. Removed repetitive Interbank text beside the logo pair
in all-bank table/mobile views. Selected-bank Incoming/Outgoing labels remain.
Checked 1680/1440/1280px cells and fullscreen headers without overflow.
