# Workspace visual consistency

Requested scope: Alerts, Cases, Appeals, Accounts, Relationships, Lists,
Rules & Policies, Simulations, Approvals, Member reports and Labels, including
their detail views. Overview receives the same full-page treatment separately.

`src/workspace-minimal.css` is an opt-in shared presentation layer, activated by
the `workspace-minimal` class on each reviewed page root. It applies to the whole
page rather than one list container. Existing page styles retain their responsive
grids, column widths, graph layouts and interaction behavior.

- Flat bordered sections use the unchanged Webportal background, raised-surface
  border and input radius, matching Member Bank Monitoring.
- Summary metrics form a divided strip with 30px figures and 12px labels rather
  than separate filled cards; the mobile strip uses the existing two-column grid.
- Filters, section headings and footers use consistent 20px desktop / 16px mobile
  gutters. Fields have 44px minimum targets and the background token.
- View selectors use an underline plus accent text for both `aria-pressed` and
  `aria-current` selected states. Native labels, keyboard focus and controls stay.
- Status text and semantic icons remain; decorative tinted pill frames are removed.
- Tables align with DataTable's 14px headers/cells, thin dividers and 12px cell
  padding. Existing mobile record views preserve all data and actions.
- Details inherit the same section, summary, field, tab and table treatment.
  Evidence, notes, chronology, permissions and preview-only workflows stay intact.
- The Simulation comparison table wraps in a fixed grid at narrow widths so its
  four columns remain readable without clipping the panel.

No fixture, financial/workflow state, global token, route or locale entry changes.
Copy continues to resolve through `src/i18n/locales/translations.properties`. Closed pages stay closed.

## Verification

All 11 main routes retained their original summary values and row counts. Their
representative details and available detail tabs rendered correctly. Rules library
tab selection retains its accent underline. Overview and 22 workspace list/detail
views fit 375px portrait and 844px landscape, with no unlabeled visible fields.
The same views were checked in Lao with reduced motion. Member staff saw only
their own Alerts, Appeals and Member reports; Cases remained unavailable.

TypeScript, locale source coverage, locale behavior checks and production build
pass. The existing large bundle advisory remains unrelated to this style pass.
