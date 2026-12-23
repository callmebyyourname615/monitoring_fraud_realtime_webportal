import { useId, useRef, type CSSProperties } from "react";
import { gsap, motion, useGSAP } from "./motion";

export default function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  const scope = useRef<HTMLSpanElement>(null);
  const shimmer = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  const id = useId();

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(
        motion.media.motion,
        () => {
          const root = scope.current!;
          const phase =
            [...id].reduce((sum, character) => sum + character.charCodeAt(0), 0) %
            motion.skeleton.phaseCount;
          gsap.set(shimmer.current, { opacity: 1 });
          const sweep = gsap
            .fromTo(
              shimmer.current,
              { x: 0, xPercent: -100 },
              {
                xPercent: 100,
                duration: motion.shimmer.duration,
                repeat: -1,
                repeatDelay: motion.skeleton.repeatDelay,
                ease: motion.ease.linear,
              },
            )
            .progress(motion.skeleton.initialProgress + phase * motion.skeleton.phaseStep);
          const pulse = gsap.fromTo(
            surface.current,
            { opacity: motion.skeleton.pulseMin },
            {
              opacity: motion.skeleton.pulseMax,
              duration: motion.skeleton.pulseDuration,
              repeat: -1,
              yoyo: true,
              ease: motion.ease.soft,
            },
          );
          let visible = root.getClientRects().length > 0;
          const synchronize = () => {
            const running = visible && !document.hidden;
            sweep.paused(!running);
            pulse.paused(!running);
          };
          const observer = new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            synchronize();
          });
          observer.observe(root);
          document.addEventListener("visibilitychange", synchronize);
          synchronize();
          return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", synchronize);
          };
        },
        scope,
      );
      return () => media.revert();
    },
    { scope },
  );

  return (
    <span ref={scope} className={`motion-skeleton ${className}`} style={style} aria-hidden="true">
      <span ref={surface} className="motion-skeleton-surface" />
      <span ref={shimmer} className="motion-skeleton-shimmer" />
    </span>
  );
}
