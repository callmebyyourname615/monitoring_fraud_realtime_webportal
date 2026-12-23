# Accounts and Account Detail

Use MASTER.md: exact Webportal tokens, Lato, shared red/green/yellow semantics,
GSAP entrances and skeletons, responsive tables/cards, and bottom-right toast
feedback. The verified local style match is Minimalism & Swiss Style; preserve
the established operations interface instead of generated marketing-page patterns.

## Data and identity

P08.02.2 / P08.02.3: investigate tokenized account context, linked requests,
directed counterparties and supporting work. Derive the whole page from the
existing six Operations requests. Do not add personal identities, account numbers,
balances, classifications, historical baselines or new transactions.

`account-data.ts` groups by member request scope AND token: nine observed accounts,
five senders, four recipients and five with listed follow-up signals. Member labels
describe the request scope, not verified account ownership or the recipient bank.
Canonical IDs are `TEST_A~A-01`. Legacy raw-token links resolve only when unique
within the permitted scope; ambiguous or inaccessible tokens show an unavailable view.
Transaction and Case links carry canonical IDs. The dedicated Relationships
explorer accepts the same IDs, keeps edges within the selected member and links
back to the canonical account. See relationships.md for its graph and evidence views.

## Queue

Scoped/windowed metrics: observed accounts, accounts with effective blocked
requests, unknown core outcomes and confirmed SUCCESS activity. These groups can
overlap. Do not count a SHADOW would-block as an effective BLOCK.

All accounts / Senders / Recipients / Needs follow-up views; search token, request
or reference; filter member, window, signal and observed role; sort recent, request
count, request value or token. Keep queue filters, scroll and link focus on return
from detail. Desktop uses a semantic table; narrow screens use cards.

## Detail and value interpretation

Overview, Transactions and Counterparties views show request direction, effective
gateway action, current core outcome and shadow signal separately. Detail lookup
uses all permitted records, independently of list filters/window. A narrower empty
window leaves context visible and shows a no-observations state for activity.

The lazy ECharts grouped bars compare request value with its known-successful
subset as sender/recipient, with exact equivalent table values. No chart history
is fabricated. Request value includes blocked/failed/unknown requests and is not
money moved. Known-successful value uses only stored SUCCESS outcomes and is not
a settlement balance. An observed zero is limited to the selected fixture/window.

Example: A-01 has 2,730,000 LAK outgoing request value but only 300,000 LAK known
successful. R-17 has 3,250,000 LAK incoming request value and 820,000 LAK known
successful. First/last observation and role use the full scoped fixture; activity
cards and related-work links follow the selected window.

## Permissions and scope

Accounts remains a LAPNET analyst/supervisor page under the existing access matrix.
Member-bank staff cannot open it; their own Transactions/Alerts/Appeals remain
available. Related alerts and cases require the same member and supporting request
IDs. Copy token uses the shared toast; all other new controls are read-only views.
There are no account restriction, payment, list, audit or workflow mutations.

## Validation

TypeScript and Vite build pass. Browser/data checks cover 9/2/2/6 metric counts,
sender/recipient values, exclusion of blocked requests from known success, shadow
separation, repeated tokens across members, ambiguous legacy denial, search,
filters/empty states, scoped details, narrower windows, queue focus return,
Transaction/Case/Relationships cross-links, header search, member-bank denial,
ECharts SVG rendering, 375px/tablet/landscape overflow and reduced-motion charts.
No new dependencies were added.
