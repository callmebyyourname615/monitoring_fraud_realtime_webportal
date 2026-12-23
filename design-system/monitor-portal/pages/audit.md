# Audit + Event Detail — mock

Routes: `#audit`, `#audit/MOCK-AUD-01` through `MOCK-AUD-06`, and `LOCAL-<event-id>`.
Six seeded scenarios are separate from earlier `store.audit` session events. Local
records retain original IDs, actors, roles, scope, reason and result; missing time,
trace and before/after evidence stay unavailable. Seeded changes reference mock
records and do not claim actual production actions. Known-time sorting places
untimestamped events after known observations.

Search, member/source/result filters and ordering apply to the authorized list.
Details resolve against the full scoped set independently of list filters. Before/
after evidence keeps the effective FRAUD label unchanged when proposing UNKNOWN.
Restricted-workspace denial does not expose a restricted target. Related links obey
existing page permissions. Auditor and SRE retain Audit access; member banks do not.

Read-only export is a preview of the filtered scope/count only, with no generated
file or mutation. Integrity/retention explicitly show no durable storage, signature
or tamper-evident guarantee. Demo trace strings are illustrative. No delete/edit
control is provided. Production P08.01.3 audit requirements remain open.

Validated: six seeded records; earlier role-denial events appear as separate Local
session records with missing evidence; before/after preserves current label; export
preview leaves record count unchanged; role denial and scoped details; both locales;
375px list/detail without overflow; TypeScript/build pass.
