# Webportal animation baseline

This is the user's approved animation system. Reuse it for future Webportal work and keep its appearance and timing unless the user asks for a change.

## Entry point

```tsx
import { gsap, useGSAP, motion, animateIn, Skeleton, PortalLoader } from '@/animation'
```

- `motion.ts` is the source of truth for easing, durations, stagger, reveal presets, the water loader, dots, blur, and shimmer speed.
- `installMotionTokens()` runs once in `src/main.tsx`. CSS custom properties come from the same TypeScript values; do not maintain a second set of motion values in CSS.
- `Skeleton.tsx` owns the GSAP shimmer sweep and soft surface pulse. `motion.css` owns their appearance and reduced-motion rules; `motion.shimmer` and `motion.skeleton` hold the timing values.
- `PortalLoader.tsx` and `portal-loader.css` own the approved LAP Net water loader.
- Durations in `motion.ts` use seconds. The Swiper callers convert `motion.carousel` values to milliseconds.

## Existing presets

| Preset | Use |
| --- | --- |
| `content` | Search results, refreshed content, small groups |
| `rows` | Lists and collections revealed on entering the viewport |
| `cards` | Showcase card groups |
| `categories` | Category buttons and compact controls |
| `hero` | Staggered hero text and actions |
| `heroImage` | Photo-based hero artwork |
| `heroIllustration` | Illustrated software hero artwork |
| `dialog` | Dialog entrance |

Use `animateIn` inside a scoped `useGSAP` and a motion media query:

```tsx
const scope = useRef<HTMLDivElement>(null)

useGSAP(() => {
  const media = gsap.matchMedia()
  media.add(motion.media.motion, () => {
    animateIn('[data-reveal]', 'content')
  }, scope)
  return () => media.revert()
}, { scope })
```

For a timeline, copy the preset's vars so GSAP cannot mutate the shared definition:

```tsx
gsap.timeline().fromTo(
  '[data-hero-reveal]',
  { ...motion.presets.hero.from },
  { ...motion.presets.hero.to },
  motion.presets.hero.at,
)
```

## Loading rules

1. Use `<Skeleton>` for a loading image, card, or section. Give it the final content's dimensions to preserve layout.
2. Use the existing full-page loader on first entry, and for navigation that remains pending after `motion.loader.routeDelay` (450 ms).
3. Ready or cached views open immediately. Loading ends when the tracked work settles, including the existing image-error fallback.
4. Keep the gray logo, rising white water, looping dots, completion state, dimmed blur, focus restoration, and GSAP exit together in `PortalLoader`.
5. The current route integration lives in `App.tsx`. Reuse that integration when adding views. Current progress tracks page images and fonts, rather than downloaded bytes or backend API work.

```tsx
<Skeleton style={{ width: '75%', height: 16 }} />
<Skeleton className="art-skeleton" />
```

Skeletons are decorative and hidden from assistive technology. The containing section should expose its loading state with `aria-busy` where applicable.

The shared skeleton uses transform and opacity animation with slightly offset phases.
Intersection and document visibility pause its loops offscreen or in a hidden tab.
Reduced motion renders a static surface. Unmounting cleans up the GSAP context,
observer and visibility listener. Do not add an artificial loading delay to show it.

## Cleanup and accessibility

- Keep selectors scoped to the component and clean up observers and event listeners.
- Inside a `gsap.matchMedia` callback, use **that callback's** `contextSafe` for asynchronous work. This keeps its animations in the media context and avoids parent/child context cycles.
- Respect `motion.media.reduce`; it stops waves, dot loops, shimmer, and large transforms.
- Keep task-specific readiness, cancellation, and error handling in the feature. Shared animation code controls presentation.

## Validation

Run `npx tsc --noEmit` and `npm run build`. For behavioral changes, check initial entry, a ready view, a delayed image, a failed image, cancelled navigation, mobile layout, and reduced motion.
