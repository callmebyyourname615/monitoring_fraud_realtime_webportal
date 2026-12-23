# Alerts and alert detail

Inherit MASTER.md. The user limited this phase to visual mocks.

Routes: #alerts and #alerts/<alert_id>. Reuse AL-01 / Q-01 and AL-03 / Q-03,
with the existing fixed 17 December 2026 snapshot. The queue displays priority,
category, member, status, acknowledgment preview, search and filter controls.
Desktop tables become cards on narrow screens.

LAPNET sees owner, delivery, internal risk context and preview workflow buttons.
Member bank staff see only their own bank's public alert summaries and payment
outcomes. Internal delivery, owner details and triage controls stay within LAPNET.

Acknowledge, assign, escalate, close, reopen, create/link case and retry are mock
previews. They show a dialog or information toast and leave alert/case/payment
business state unchanged. SLA values are explicitly illustrative. Delivery metadata
is synthetic. No notification is sent externally.

Detail links use an alert ID and are resolved within member scope independently
of list filters. Back restores list scroll and reference focus. Keep the global
red/green/yellow tokens, existing loader and shared Toast GSAP behavior.
