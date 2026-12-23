# User Management

Routes: `#user-management`, `#user-management/USR-006`.

The prototype starts with `LA-07 · LAPNET Admin` so the directory opens directly
without configuring an identity first. Reload and Reset demo restore this default;
the identity switcher still supports explicit bank-admin/read-only scope previews.

Uses the portal's flat table/section layout, divided metrics, shared Lucide icons,
bank assets, GSAP page/dialog motion and reduced-motion behavior. The 375px layout
uses record cards. Copy is in `src/i18n/locales/translations.properties`; record names/emails remain data.

## Directory and permissions

- Eleven fictional records across LAPNET, BCEL, LDB and JDB. Roles belong either
  to LAPNET or member banks; organization and role are separate fields.
- `LA-07 · LAPNET Admin` manages permitted organizations. `BA-08 · Bank Admin`
  manages BCEL only, independently of displayed/global scope. `AU-06 · Auditor`
  reads permitted records. Existing analyst/member/operator identities cannot
  open this workspace. These are frontend demo boundaries.
- List search, organization/role/status filters and sorting survive detail/back
  navigation. Detail resolves against permitted records, independent of filters.
- Local creation starts Pending setup, without MFA enrollment or last sign-in.
  Editing changes name/role only; email and organization are immutable here.
  Status changes support activation, suspension and reactivation, with confirmation.
- The command boundary checks identity, actor status/role, organization, role
  compatibility and case-insensitive email uniqueness. It prevents editing oneself
  and removing the last active administrator in an organization. Auditor/foreign
  record commands return the unchanged directory.
- Local activity records actor, time and before/after values. Per-user activity is
  resolved only after the user itself passes scope checks.

## Prototype limits

Creation and updates affect an in-memory demo directory, reset by refresh or Reset
demo. No email, password, invitation, session revocation or identity-provider account
is created. Activating a demo record does not enroll MFA or simulate a sign-in.
The new registry's role descriptions are a proposed capability model; editing a
record does not alter the existing fixed demo personas' page permissions. The two
new administration personas are demonstration identities, not provisioned users;
Bank Admin currently demonstrates the user-directory workflow only.

Real provisioning, SSO/MFA/login validation, durable audit and server-side bank/role
authorization remain the later integration phase requested by the user.

## Validation

`pnpm test:users` checks organization isolation, privilege boundaries, read-only
behavior, duplicate emails, self/last-admin protection, status transitions, actor
status checks, immutable records and activity. Browser checks cover creation,
editing, activation/suspension/reactivation, duplicate-email focus, Escape/focus
return, direct-link denial and Auditor access. English/Lao list, detail and dialog
layouts checked at 375px; tablet 768px and desktop 1440px checked for overflow.
Reduced motion uses the existing shared animation guards.
