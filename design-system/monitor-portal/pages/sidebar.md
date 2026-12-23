# Sidebar

Use independent grouped disclosures in `src/sidebar.tsx`.
Keep the LAPNET logo, current menu labels, role filtering and Log out action.

The restrained treatment uses the portal's existing background, focus and text
tokens. Group headers have 44px targets, 18px Lucide icons, regular-weight labels
and quiet chevrons. Each header's own neutral tint and short blue accent fade in
place. The current page uses a subtle blue fill and dot. Indented subpages have
no tree rail. Keep focus rings inside the row to avoid clipping.

The shell gives the sidebar 240px above 1100px, 216px through 1100px, and retains
the existing compact 76px/60px rails at 800px/480px. These are component layout
choices; `src/tokens.css` remains identical to the reference. Keep labels readable
and allow wrapping. Submenu height follows natural layout as locale, fonts and
viewport change; no measurement or animated resizing is needed.

Opening one group leaves all other groups open, keeping the clicked header in
place. Only an explicit click on an open header closes that group. Do not restore
the single-open accordion, label staggering, sliding rows or traveling highlight.
Newly opened submenu labels fade in together using a short shared GSAP timing.
The reveal takes 280ms with a soft ease out; colors ease over 220ms and the
chevron rotates over 280ms. These timings are dedicated shared motion settings.
The chevron uses a subtle rotation. Initial groups and reduced motion are static.
Navigation and browser Back reveal the destination without closing other groups.

Only navigation scrolls. Branding and Log out stay visible on short screens.
Compact buttons retain accessible names, localized native titles and current-location
semantics. Closed groups are inert. Preserve header selection before route changes,
browser Back synchronization, keyboard focus restoration and reduced-motion states.
