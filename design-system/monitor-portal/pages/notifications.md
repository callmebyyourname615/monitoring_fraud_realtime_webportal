# Notification Center

Routes: `#notifications`, `#notifications/NTF-001`.

Persistent mock inbox with thirteen source-linked Fraud, System and Reversal events.
The toolbar bell opens this page. Its unread badge uses the same permitted records
and per-identity reading metadata as the list and detail.

Event visibility requires both the Notifications page and its source workspace;
member staff additionally require their own bank and cannot see internal service
notices. SRE sees service notices; roles without source-page access get an empty
inbox. Detail checks permissions independently of list filters.

Search, category/priority/bank/reading/period filters and sort use fixed historical
event times against the demo snapshot. Opening detail does not automatically mark
read. Individual toggles and Mark shown as read update local reading metadata only,
through an explicit permitted-ID whitelist. Neither action acknowledges an alert,
changes a payment/reversal nor creates any workflow side effect. Reading state is
separate per fictional identity and resets on refresh/Reset demo.

Lists use the shared flat sections, responsive cards and list-focus restoration;
missing rows restore focus to the inbox title. Detail provides source references,
event evidence and permission-filtered related-record links. Copy uses the central
English/Lao catalog. Shared Skeleton, GSAP and reduced-motion behavior apply.

Validation: `pnpm test:notifications` covers scope, internal audience, page access,
periods, immutable events and whitelist/isolation semantics. Browser checks cover
bulk/individual reads, filter retention, empty-result focus and badge consistency.
