# Shared UI components

The project already uses React 19, TypeScript and Tailwind CSS v4. The `@` alias
maps to `src`, so `@/components/ui` resolves to `src/components/ui`. Keeping reusable
components here lets shadcn-compatible imports and future generated components
share a predictable location. `components.json` configures those paths; no framework
migration or Tailwind/TypeScript installation is needed.

`auth-fuse.tsx` integrates the supplied AuthUI with its split layout, artwork,
password visibility toggle, sign-in/sign-up forms and typewriter quote. The local
Label, Input and Button use Radix, class-variance-authority and `@/lib/utils`.
Styles are in `auth-fuse.css`; Tailwind aliases and the requested theme extension
are in `src/index.css`. Theme values are scoped to the auth UI to preserve the portal.
The previous GSAP sidebar remains in `src/sidebar.tsx`.

Route: `#login`. The profile dialog also offers Open login, and the sidebar footer
offers Log out. Sign In enters the current demo identity's permitted landing page.
Sign Up and Google only show preview toasts. The forms use `noValidate`; validation,
real authentication, identity-provider integration and account creation are deferred
at the user's request. Typed credentials are not logged, stored or sent anywhere.

Both languages resolve display copy through `src/i18n/locales/translations.properties`. Typewriter output
uses translated grapheme clusters, cleans up its timers and shows the full quote
with reduced motion. Local artwork is documented in `public/auth/README.md`.

`demo.tsx` exports the supplied standalone demo with the same default UI.

Login uses one static local image (`blue-geometry.jpg`) in both form views. The
slideshow component, controls, timers and three other slideshow images were removed
at the user's request. The Sign In action uses portal primary blue, white text,
and distinct hover/pressed/keyboard-focus states. Quote attribution is LMPS Secure.
