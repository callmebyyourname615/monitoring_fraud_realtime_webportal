# Alert Delivery Monitoring + Delivery Detail

Routes: `#alert-delivery`, `#alert-delivery/DLV-004`.

## Presentation

Follow MASTER.md's flat bordered sections, divided metrics, existing typography and
semantic colors. The skill search's Minimalism & Swiss Style match informs hierarchy;
marketing sections and generated colors/fonts do not replace portal design tokens.
Use existing bank logos, shared Lucide icons, Skeleton, GSAP page/dialog motion and
reduced-motion guards. English/Lao copy is in `src/i18n/locales/translations.properties`.

List: pending jobs, scheduled retries, unknown outcomes and dead letters; queue tabs,
search, source-bank/status/destination/created-period filters and sort. Counts distinguish
delivery jobs from logical alerts. Metrics/oldest pending use bank + period scope;
the result count additionally reflects tabs, status, destination and search. Pending
means Queued, Processing or Retry scheduled. It excludes receipt-waiting jobs and dead
letters. Date and age use the explicit 17 December 2026 10:15 ICT fixture snapshot.

Detail: current transport status, receipt coverage, timeline, per-attempt response
evidence, masked message preview, stored decision evidence and correlation references.
Provider accepted is blue, receipt-confirmed delivery green, uncertainty/partial delivery
amber and dead letters red. Text/icons accompany color. A provider response alone is
never shown as confirmed delivery; partial receipts do not imply whole-group delivery.

## Data and WA01–WA04 boundaries

- Independent WA-prefixed synthetic decision/transaction/alert records; do not attribute
  new candidate scores to the existing legacy payment/alert fixtures or rewrite them.
- Nine jobs, eight logical alerts, four destinations. One alert has two destinations;
  each transaction/destination pair has one job and a distinct deduplication reference.
- Every queued fixture refers to a complete, stored candidate score of exactly 100.
  Scores 99, incomplete/missing scores, caller-supplied values and unrecorded decisions
  fail the eligibility helper. Negative fixtures have no alert/job.
- Score enforcement is Disabled; the existing payment route remains ALLOW. Financial
  outcomes are independent of delivery: success, pending, unknown and failure fixtures
  are retained as evidence. No financial workflow is modified.
- Decision and outbox fixtures share a commit reference. This illustrates an intended
  backend contract; the frontend does not implement atomic writes or durable storage.
- Attempts distinguish explicit refusal/rate limits from a response lost after submission.
  Unknown has no scheduled retry; an accepted or partially delivered job cannot be
  manually retried here. Processing includes a worker lease observation.
- WhatsApp is the intended channel. Transport is explicitly Local mock receiver in
  Sandbox. Receipts and provider IDs are synthetic; no receiver, provider connection,
  worker process, credential, webhook or external message send is implemented.

## Permissions and preview commands

LAPNET Admin, Supervisor, Analyst, SRE and Auditor may read. Admin/Supervisor/SRE may
preview delivery operations; Analyst/Auditor are read only. Member staff, Bank Admin
and ML identities are denied the entire workspace. Source bank, rather than destination
bank, determines scope. Deep links resolve independently of local filters but always
against the identity/global-bank boundary. Existing SRE/Auditor landing pages remain.

Retry delivery preview is available only for Retry scheduled / Dead letter records;
dead letters require destination review. Check outcome preview is available for Unknown,
Partial delivery and Provider accepted. Both use the shared reason/confirmation dialog
and completion toast, leave all fixtures unchanged, and make no provider/financial API
request. Guard checks use the canonical stored job rather than a supplied status value.
Real worker leasing, retry authorization, deduplication, ambiguous-outcome reconciliation
and durable audit must be enforced by the later backend implementation.

## Validation

`pnpm test:delivery` checks exact-score eligibility and negative cases, correlation,
deduplication, source-bank isolation, role permissions, receipt certainty, retry/check
guards, chronological attempts, snapshot metrics and immutable evidence.

Browser checks cover bank A (5 jobs), bank B (2), two destinations for one alert,
Last 15 minutes (8), Unknown/partial/accepted/confirmed details, preview non-mutation
and no POST requests, invalid/foreign deep links, read-only roles, member denial,
filter retention and reference focus on Back. English/Lao layouts checked at 1440px,
768px and 375px, including dialog overflow, Escape/focus return and reduced motion.
TypeScript, locale checks, production build and unchanged base-token comparison apply.
