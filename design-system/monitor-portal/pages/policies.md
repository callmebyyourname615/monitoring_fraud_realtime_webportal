# Rules & Policies

Mock governance library at `#rules-policies`, with details for P-07, P-08 and P-09. Uses the shared portal tokens, status colors, GSAP route reveals, skeleton loader and bottom-right toasts. A searchable table and mobile cards are more useful than a chart for three policy records.

The library separates Policies, Rules and Version history. Scope, status, search and sort refine the policy list; readiness refines the shared signal catalog. The catalog shows definitions, not per-member activation. Disabled device/authentication signals remain disabled and member-data requirements are explicit.

P-07 is the immutable TEST_A baseline; full executable settings are not supplied. P-08 is an illustrative count candidate and links to the existing P-07/P-08 stored simulation. P-09 is a separate TEST_B review scenario; it has no in-scope baseline or simulation fixture. Its missing-data behavior holds the candidate from evaluation. Signal references do not define runnable bindings or confirmed fraud.

Detail views separate overview, rule references and chronology. Draft/revise/submit/compare actions are previews. Native required fields validate the form, then a toast explains that no policy, approval, audit event, simulation or historical payment decision changed. New drafts respect the selected member scope. Proposer and independent reviewer remain separate. Only the analyst/supervisor views expose candidate actions; member-bank staff cannot access governance pages.

Validation: TypeScript, Vite build, browser list/detail navigation, status filtering, preserved filters and focus on return, two disabled signals, preview-only submission, TEST_B draft context, and 390px layout.
