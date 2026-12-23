# Portal-wide minimal copy

User direction: remove subtitles, subtext, tips and helper sublabels throughout
the portal to reduce reading load. Applies to every list/detail implementation,
shared dialogs, the shell and the separate Synthetic replay workspace.

The established Webportal base tokens, Lato/Lao typography and global status
palette remain the visual foundation. The UI/UX Pro Max Minimalism & Swiss Style
result supports the restrained hierarchy; its generic marketing pattern and
generated palette were not applied.

## Changes

- Shared page/card headers now render only their title and actions.
- Metrics retain their label and value, with secondary explanatory copy removed.
- Repeated demo/scope/snapshot strips and explanatory context/tip boxes are removed.
- Dialogs retain action titles, fields, validation and confirmation controls.
- Empty explanatory sections and obsolete description references are removed.
- Sidebar branding and footer no longer repeat workspace descriptions.
- Card padding and page gaps are more compact. Bank Detail logo spacing aligns
  with its title after removing the eyebrow.
- Table currency and chart units remain explicit in the primary label when a
  removed sublabel previously supplied the unit.

Record IDs, dates, financial statuses, original evidence, staff/member notes,
field labels, chart legends, empty/error states and screen-reader announcements
are data or functional UI, so they remain. This pass does not hide all `p`, `small`
or secondary-color elements with CSS and does not change fixtures or permissions.

## Verification

TypeScript and production build are required. Browser checks cover all 18 enabled
main routes, representative detail routes and tabs, Replay, dialog validation,
member scope, Lao/English, narrow viewports and reduced motion. Models, Access
and Audit remain disabled.

Results: TypeScript and production build passed. All 18 enabled main routes,
15 representative details and their available tabs passed desktop checks. At
375px, 22 list/detail views had no horizontal overflow or unlabeled visible fields;
four landscape views also fit. Six Lao views passed an additional 375px check.
Replay rendered eight rows; the alert assignment dialog retained its fields/actions.
Member Bank Monitoring showed only BCEL to the member persona and denied an LDB
detail deep link. The existing ECharts bundle-size advisory remains.
