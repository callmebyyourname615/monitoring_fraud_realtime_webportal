# WhatsApp frontend handoff

Implemented `#whatsapp` as the final standalone sidebar item, per the latest menu
request. The supplied SVG is used in navigation, page headings and account rows.

## Changed files

- `src/whatsapp.tsx`, `src/whatsapp-dialogs.tsx`, `src/whatsapp-ui.tsx`,
  `src/whatsapp.css`: account list, connection dialog, destination selection,
  automation controls, test confirmation/results and responsive states.
- `src/whatsapp-service.ts`: capability-aware HTTP adapter and DTO validation.
- `src/whatsapp-demo.ts`: explicitly labeled development-only in-memory scenarios;
  never generates a QR or sends messages.
- `src/demo-data.ts`, `src/operations.tsx`, `src/sidebar.tsx`,
  `src/appbar-context.tsx`, `src/portal-ui.tsx`: navigation, role/scope visibility,
  lazy loading, SVG adapter and busy dialog support.
- `public/icons/whatsapp.svg`: supplied asset, copied unchanged.
- `src/i18n/locales/translations.properties`: all 3,795 central messages,
  including WhatsApp, in one editable UTF-8 `Lao = English` file with stable key comments.
- `src/i18n/catalog.ts`, `properties.ts`, `core.ts`: runtime bridge/parser and
  documentation comment; existing JSX localization and canonical keys preserved.
- `scripts/register-locales.mjs`, `locales-loader.mjs`, `check-i18n.mjs`,
  `test-i18n.mjs`, `test-whatsapp.mjs`, `package.json`: raw-file Node loader,
  locale validation and focused checks without a new framework.
- Locale README, design-system/component documentation and API contract updated.

## Verification

Passed: TypeScript, production build, source-copy coverage, locale behavior/parser
checks, WhatsApp service checks, existing reporting/notifications/users/delivery
checks. Production build retains a chunk-size advisory. Design token and supplied
SVG comparisons passed unchanged. Migrated message values matched the prior
catalog snapshot exactly, with new WhatsApp entries and the requested number key.
683 existing English fallbacks in the Lao file remain marked for wording review.

Browser checks: English/Lao on WhatsApp and sampled overview/transactions/login;
connection waiting/authorization/success, demo expiry/refresh, cancel, saved group
selection with duplicate names, automation enable/pause, deliberate test success,
reconnect/disconnect, unsupported QR/groups, list failure/unavailable/empty,
missing/lost destinations; 390px mobile layout with no horizontal overflow;
reduced-motion preference; keyboard tab navigation, Escape and focus restoration.
Production preview shows backend unavailable with no interactive demo choice.
Final browser console check had no errors.

## Remaining backend work

All production endpoints and provider support remain to be implemented. See
[the proposed API contract](./whatsapp-api-contract.md). Confirm provider QR/group
capabilities; implement authenticated sessions, scope/RBAC/CSRF, QR TTL and
cancellation, persistent destination configuration/revisions, channel automation,
idempotent deliberate test requests and provider receipt reconciliation. Browser
simulation is not a real account connection or production alert integration.
