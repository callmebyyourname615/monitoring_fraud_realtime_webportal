# Relationships — Relationship Explorer

Follow MASTER.md: exact Webportal tokens, Lato, shared semantic colors, GSAP page
entrances/skeletons, and the restrained operations layout. The verified local style
match is Minimalism & Swiss Style. Local chart guidance recommends a network graph
with an equivalent accessible evidence list; mobile defaults to that list.

## Data boundaries

P08.02.3: explore directed request evidence without inferring responsibility. Use
only the original six Operations requests and member-scoped account identities.
One edge represents one request, not an aggregated payment flow. The full snapshot
contains six requests, nine scoped tokens, one UNKNOWN and three stored SUCCESS
outcomes. All-request value is 4,460,000 LAK; known-successful value is 1,620,000 LAK.
No balances, ownership claims, verified fraud labels or synthetic history are added.

All requests includes blocked/failed/unknown records. Known successful contains
only stored SUCCESS outcomes, including actual allowed SHADOW-mode requests.
Would-block is displayed separately and does not count as an effective block.
Current outcomes are as of 10:15 ICT; the observation-window control filters recorded
request times, not a fabricated historical state of later core events.

## Graph and evidence

The lazy ECharts SVG graph uses a deterministic left-to-right layout. Account keys
contain member scope plus token; disconnected members are never merged. A sender
uses a rounded rectangle, a recipient a circle; a mixed-role token retains its
explicit role in the tooltip. Edges carry request ID and status text. Blocked edges
are red dashed, UNKNOWN yellow dotted, FAILED red solid and SUCCESS green solid.
Colors describe request/payment states, not account classifications.

Selecting a node focuses its direct requests; selecting an edge updates the side
inspector. Native focus/direction/outcome/member/window/search controls provide
equivalent access. Native evidence-list buttons support keyboard selection and
preserve focus. Inspector shows gateway action, dispatch, core outcome, execution
mode and hypothetical shadow signal separately, with scoped Account/Transaction/
Alert/Case links. Selection and filters survive navigation to a transaction and Back.

The graph supports button zoom and fit without requiring drag or wheel capture.
Resize measurement normalizes graph coordinates to the viewport and preserves
aspect ratio, avoiding stretched symbols/edge labels after responsive resizing.
Observers clean up on unmount; shared PortalChart handles disposal and reduced motion.
The graph-selection callback is additive; existing line/pie interactions are retained.

## Responsive behavior and scope

Mobile defaults to Evidence list and lazily mounts the optional graph. Pointer
selection scrolls to the inspector when its layout is stacked; keyboard selection
keeps focus on the evidence button. Reduced motion uses an immediate reveal.
Member-scoped canonical and unique legacy token URLs work. Inaccessible/ambiguous
tokens show an unavailable view; member-bank staff retain no access to Relationships.
The former inline Workspaces relationship branch is replaced by this dedicated route.
All new interactions are read-only; there are no backend or business-state mutations.

## Validation

Browser checks cover physical SVG node/edge clicks, keyboard evidence selection,
All/Successful counts and values, blocked exclusion, SHADOW separation, empty/filter
states, zoom/fit, focused direction, observation windows, member scope and denial,
Account/Transaction navigation, Back selection, legacy links, scoped header search,
mobile list/graph switching and inspector reveal. Checked 375px, tablet, landscape,
desktop-to-mobile resizing and reduced motion. TypeScript and Vite build pass.
# In-place graph selection — 18 December 2026

Node focus stays on the Relationships workspace. Its URL remains bookmarkable,
but focus changes and history traversal within this workspace no longer reset
the main scroll position, block the shell or replay the page loader/reveal.
Navigation to another workspace keeps the normal page transition.

Edge and supporting-list selection no longer scroll to the inspector on narrow
screens. Focus changes preserve graph zoom; selecting the same node is a no-op.
The ECharts graph retains its instance/SVG and merges updates by series/node ID.
A scoped, cleaned-up GSAP opacity transition emphasizes changed inspector data
without translating the panel or scrolling. Reduced motion applies the final state.

Browser checks: node clicks and Back at 380px stayed exactly at 380px with no loader
and the same SVG; tablet edge selection stayed at 380px; evidence-list selection
stayed at 1131.5px; 125% graph zoom persisted; reduced motion stayed at 703px with
inspector opacity 1. These interactions did not alter requests or scope rules.

## View history — 19 December 2026

Two icon-only chevrons beside zoom provide Back one step / Next one step, with
localized accessible labels and disabled endpoints. History includes account focus,
selected request, filters/search, zoom and graph/list presentation. Restoring a view
keeps the main viewport position and uses existing graph/inspector transitions.
New changes after going back discard the forward branch. Keep up to 50 prior views;
changing identity, member scope or observation window clears the view history.
This is view navigation only; financial records and workflow state never rewind.

Checked zoom/focus/selection back and next, branch replacement, disabled endpoints,
scope reset, immutable snapshots, bounded history, stable viewport and 375px layout.

