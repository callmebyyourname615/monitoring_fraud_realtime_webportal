import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

const ease = {
  standard: 'power2.out',
  entrance: 'power3.out',
  exit: 'power2.in',
  soft: 'sine.inOut',
  progress: 'power1.out',
  progressComplete: 'power2.inOut',
  linear: 'none',
} as const

const revealTo = { autoAlpha: 1, y: 0, ease: ease.standard, clearProps: 'transform,opacity,visibility' }

export const motion = {
  ease,
  media: {
    motion: '(prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
    desktop: '(min-width: 801px) and (prefers-reduced-motion: no-preference)',
  },
  realtime: { intervalMs: 4000, settleMs: 1600, shiftDuration: .48, enterDuration: .38, enterY: -14, highlightDuration: .9 },
  interaction: { duration: .16, cssEase: 'cubic-bezier(.2,.8,.2,1)' },
  image: { duration: .3, cssEase: 'ease' },
  shimmer: { duration: 1.6, cssEase: 'ease-in-out' },
  skeleton: {
    pulseDuration: 1.8,
    pulseMin: .015,
    pulseMax: .055,
    repeatDelay: .2,
    initialProgress: .28,
    phaseStep: .035,
    phaseCount: 4,
  },
  carousel: { duration: .6, interval: 3 },
  selectedShimmer: { duration: 1, repeat: -1, repeatDelay: 1, ease: ease.linear },
  toast: {
    visibleDuration: 5,
    limit: 3,
    entrance: { from: { autoAlpha: 0, x: 24, y: 12, scale: .97 }, to: { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: .4, ease: ease.entrance } },
    exit: { autoAlpha: 0, x: 24, y: 0, scale: .98, duration: .22, ease: ease.exit },
  },
  skeletonExit: { autoAlpha: 0, duration: .4, ease: ease.soft },
  navigation: { duration: .5, ease: ease.standard },
  sidebar: {
    revealDuration: .28,
    revealOpacity: .12,
    colorDuration: .22,
    chevronDuration: .28,
    cssEase: 'cubic-bezier(.22,1,.36,1)',
  },
  presets: {
    content: {
      from: { autoAlpha: 0, y: 12 },
      to: { ...revealTo, duration: .35, stagger: .04 },
    },
    rows: {
      from: { autoAlpha: 0, y: 16 },
      to: { ...revealTo, duration: .45, stagger: .06 },
    },
    cards: {
      from: { autoAlpha: 0, y: 24 },
      to: { ...revealTo, duration: .6, stagger: .09 },
      at: .1,
    },
    categories: {
      from: { autoAlpha: 0, y: 10 },
      to: { ...revealTo, duration: .4, stagger: .035 },
      at: .25,
    },
    hero: {
      from: { autoAlpha: 0, y: 18 },
      to: { autoAlpha: 1, y: 0, duration: .5, stagger: .065, ease: ease.standard },
      at: .12,
    },
    heroImage: {
      from: { scale: 1.04, opacity: .65 },
      to: { scale: 1, opacity: 1, duration: .8, ease: ease.standard },
    },
    heroIllustration: {
      from: { autoAlpha: 0, x: 24, y: 14, scale: .94 },
      to: { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: .8, ease: ease.standard },
    },
    dialog: {
      from: { opacity: 0, y: 16, scale: .98 },
      to: { opacity: 1, y: 0, scale: 1, duration: .3, ease: ease.standard, clearProps: 'transform,opacity' },
    },
  },
  loader: {
    routeDelay: .45,
    minimumVisible: 1.1,
    progressDuration: .35,
    successHold: .22,
    reducedExitDuration: .1,
    waveFrontDuration: 2.7,
    waveBackDuration: 3.6,
    dots: { duration: .01, stagger: .2, hold: .3, repeatDelay: .2 },
    contentEnter: {
      from: { autoAlpha: 0, y: 16, scale: .96 },
      to: { autoAlpha: 1, y: 0, scale: 1, duration: .55, ease: ease.entrance },
      at: .08,
    },
    contentExit: { autoAlpha: 0, y: -10, scale: 1.025, duration: .32, ease: ease.exit },
    backdrop: { color: 'rgb(3 7 16 / 48%)', blur: 12, saturation: .8, enterDuration: .32, exitDuration: .5, exitOffset: .06 },
    trackColor: '#727b8d',
    fillColor: '#fff',
  },
} as const

export type MotionPreset = keyof typeof motion.presets

export function animateIn(targets: gsap.TweenTarget, preset: MotionPreset = 'content', overrides: gsap.TweenVars = {}) {
  const { from, to } = motion.presets[preset]
  return gsap.fromTo(targets, { ...from }, { ...to, ...overrides })
}

export function installMotionTokens() {
  const tokens = {
    '--motion-duration': `${motion.interaction.duration}s`,
    '--motion-easing': motion.interaction.cssEase,
    '--motion-sidebar-color-duration': `${motion.sidebar.colorDuration}s`,
    '--motion-sidebar-chevron-duration': `${motion.sidebar.chevronDuration}s`,
    '--motion-sidebar-easing': motion.sidebar.cssEase,
    '--motion-image-duration': `${motion.image.duration}s`,
    '--motion-image-easing': motion.image.cssEase,
    '--motion-shimmer-duration': `${motion.shimmer.duration}s`,
    '--motion-shimmer-easing': motion.shimmer.cssEase,
    '--motion-loader-backdrop': motion.loader.backdrop.color,
    '--motion-loader-blur': `${motion.loader.backdrop.blur}px`,
    '--motion-loader-saturation': String(motion.loader.backdrop.saturation),
    '--motion-loader-track': motion.loader.trackColor,
    '--motion-loader-fill': motion.loader.fillColor,
  }
  Object.entries(tokens).forEach(([name, value]) => document.documentElement.style.setProperty(name, value))
}

export { gsap, useGSAP }
