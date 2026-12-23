import { useId, useRef } from 'react'
import type { RefObject } from 'react'
import { gsap, useGSAP, motion } from './motion'
import './portal-loader.css'

const logoSource = `${import.meta.env.BASE_URL}branding/lapnet-loading-source.png`

export default function PortalLoader({ content, initial, onBlock, onComplete }: {
  content: RefObject<HTMLDivElement | null>
  initial: boolean
  onBlock: () => void
  onComplete: () => void
}) {
  const scope = useRef<HTMLDivElement>(null)
  const id = useId()

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add({ motion: motion.media.motion, reduce: motion.media.reduce }, (context, contextSafe) => {
      const root = scope.current!
      const bar = root.querySelector<HTMLElement>('[role="progressbar"]')!
      const fill = root.querySelector<SVGGElement>('.portal-loader-water')!
      const value = root.querySelector<HTMLElement>('.portal-loader-value')!
      const label = root.querySelector<HTMLElement>('.portal-loader-label')!
      const dots = root.querySelector<HTMLElement>('.portal-loader-dots')!
      const reduced = !!context.conditions?.reduce
      let shownAt = performance.now()
      const meter = { value: 0 }
      const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      let cancelled = false
      let finishing = false
      let shown = false
      let settled = 0
      let displayed = -1
      let progressTween: gsap.core.Tween | undefined
      const removeListeners: (() => void)[] = []
      const loops: gsap.core.Animation[] = []

      const renderProgress = () => {
        fill.setAttribute('transform', `translate(0 ${660 * (1 - meter.value / 100)})`)
        const percent = Math.floor(meter.value)
        if (percent === displayed) return
        displayed = percent
        value.textContent = String(percent)
        bar.setAttribute('aria-valuenow', String(percent))
      }

      renderProgress()

      if (!reduced) {
        loops.push(
          gsap.fromTo('.portal-loader-wave-front', { x: 0 }, { x: 475, duration: motion.loader.waveFrontDuration, repeat: -1, ease: motion.ease.linear, paused: true }),
          gsap.fromTo('.portal-loader-wave-back', { x: 0, y: -7 }, { x: -475, duration: motion.loader.waveBackDuration, repeat: -1, ease: motion.ease.linear, paused: true }),
          gsap.timeline({ repeat: -1, repeatDelay: motion.loader.dots.repeatDelay, paused: true })
            .set('.portal-loader-dot', { autoAlpha: 0 })
            .to('.portal-loader-dot', { autoAlpha: 1, duration: motion.loader.dots.duration, stagger: motion.loader.dots.stagger, ease: motion.ease.linear })
            .set('.portal-loader-dot', { autoAlpha: 0 }, `+=${motion.loader.dots.hold}`),
        )
      }

      const show = contextSafe!(() => {
        if (cancelled || finishing || shown) return
        shown = true
        shownAt = performance.now()
        onBlock()
        bar.focus({ preventScroll: true })
        loops.forEach(animation => animation.play())
        gsap.set(root, { autoAlpha: 1, pointerEvents: 'auto' })
        gsap.timeline()
          .fromTo('.portal-loader-backdrop', { autoAlpha: 0 }, { autoAlpha: 1, duration: reduced ? 0 : motion.loader.backdrop.enterDuration })
          .fromTo('.portal-loader-content', { ...motion.loader.contentEnter.from, ...(reduced ? { y: 0, scale: 1 } : {}) }, { ...motion.loader.contentEnter.to, duration: reduced ? 0 : motion.loader.contentEnter.to.duration }, reduced ? 0 : motion.loader.contentEnter.at)
      })
      const delay = initial ? undefined : gsap.delayedCall(motion.loader.routeDelay, show)
      if (initial) show()

      const finish = contextSafe!(() => {
        if (cancelled || finishing) return
        finishing = true
        delay?.kill()
        progressTween?.kill()
        if (!shown) { onComplete(); return }
        gsap.timeline({
          onComplete: () => {
            if (cancelled) return
            onComplete()
            requestAnimationFrame(() => {
              if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
            })
          },
        })
          .to(meter, { value: 100, duration: reduced ? 0 : Math.max(motion.loader.progressDuration, motion.loader.minimumVisible - (performance.now() - shownAt) / 1000), ease: motion.ease.progressComplete, onUpdate: renderProgress })
          .call(() => {
            label.textContent = 'success'
            dots.hidden = true
            loops.forEach(animation => animation.pause())
            bar.setAttribute('aria-valuetext', 'Loading complete')
          })
          .addLabel('reveal', `+=${reduced ? 0 : motion.loader.successHold}`)
          .to('.portal-loader-content', { ...motion.loader.contentExit, ...(reduced ? { y: 0, scale: 1, duration: motion.loader.reducedExitDuration } : {}) }, 'reveal')
          .to('.portal-loader-backdrop', { autoAlpha: 0, duration: reduced ? motion.loader.reducedExitDuration : motion.loader.backdrop.exitDuration, ease: motion.ease.progressComplete }, reduced ? 'reveal' : `reveal+=${motion.loader.backdrop.exitOffset}`)
      })

      const logo = new Image()
      logo.src = logoSource
      const images = [...(content.current?.querySelectorAll<HTMLImageElement>('img:not([loading="lazy"])') ?? []), logo]
      const total = images.length + 1
      const assetSettled = contextSafe!(() => {
        if (cancelled || finishing) return
        settled += 1
        if (settled === total) { finish(); return }
        progressTween?.kill()
        progressTween = gsap.to(meter, { value: settled / total * 100, duration: reduced ? 0 : motion.loader.progressDuration, ease: motion.ease.progress, onUpdate: renderProgress })
      })

      images.forEach(image => {
        if (image.complete) { queueMicrotask(() => assetSettled()); return }
        const ready = () => { remove(); assetSettled() }
        const remove = () => {
          image.removeEventListener('load', ready)
          image.removeEventListener('error', ready)
        }
        image.addEventListener('load', ready, { once: true })
        image.addEventListener('error', ready, { once: true })
        removeListeners.push(remove)
      })
      document.fonts.ready.then(() => assetSettled(), () => assetSettled())

      return () => {
        cancelled = true
        removeListeners.forEach(remove => remove())
      }
    }, scope)
    return () => media.revert()
  }, { scope })

  return <div ref={scope} className="portal-loader">
    <div className="portal-loader-backdrop" aria-hidden="true" />
    <div className="portal-loader-content" role="progressbar" aria-label={'Loading LAP Net'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} tabIndex={-1}>
      <svg className="portal-loader-logo" viewBox="20 35 950 590" aria-hidden="true" focusable="false">
        <defs>
          <path id={`${id}-wave`} d="M-950 0 Q-831.25 -32 -712.5 0 T-475 0 T-237.5 0 T0 0 T237.5 0 T475 0 T712.5 0 T950 0 T1187.5 0 T1425 0 T1662.5 0 T1900 0 V700 H-950Z" />
          <filter id={`${id}-ink`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="-0.2126 -0.7152 -0.0722 0 1  -0.2126 -0.7152 -0.0722 0 1  -0.2126 -0.7152 -0.0722 0 1  0 0 0 1 0" />
            <feComponentTransfer>
              <feFuncR type="linear" slope="1.25" intercept="-0.12" />
              <feFuncG type="linear" slope="1.25" intercept="-0.12" />
              <feFuncB type="linear" slope="1.25" intercept="-0.12" />
            </feComponentTransfer>
          </filter>
          <mask id={`${id}-shape`} maskUnits="userSpaceOnUse" x="20" y="35" width="950" height="590" style={{ maskType: 'luminance' }}>
            <image width="984" height="664" href={logoSource} filter={`url(#${id}-ink)`} />
          </mask>
        </defs>
        <g mask={`url(#${id}-shape)`}>
          <path fill="var(--motion-loader-track)" d="M20 35h950v590H20z" />
          <g className="portal-loader-water" transform="translate(0 660)" fill="var(--motion-loader-fill)">
            <use className="portal-loader-wave-back" href={`#${id}-wave`} opacity=".28" />
            <use className="portal-loader-wave-front" href={`#${id}-wave`} />
          </g>
        </g>
      </svg>
      <div className="portal-loader-caption" aria-hidden="true">
        <span className="portal-loader-status"><span className="portal-loader-label">{'loading'}</span><span className="portal-loader-dots">{[0, 1, 2, 3].map(dot => <span className="portal-loader-dot" key={dot}>.</span>)}</span></span>
        <span className="portal-loader-percent"><span className="portal-loader-value">0</span>%</span>
      </div>
    </div>
  </div>
}
