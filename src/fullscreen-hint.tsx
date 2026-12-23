import { useEffect, useRef } from "react";
import { gsap, motion, useGSAP } from "./animation";
import { Button, Icon } from "./portal-ui";
export default function FullscreenHint({
  dismiss,
  exit,
}: {
  dismiss: () => void;
  exit: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    closing = useRef(false);
  const { contextSafe } = useGSAP(
    () => {
      if (matchMedia(motion.media.reduce).matches) return;
      gsap.fromTo(
        dialog.current?.querySelector(".rt-hint-card")!,
        { opacity: 0, y: 20, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: motion.presets.dialog.to.duration,
          ease: motion.ease.entrance,
        },
      );
    },
    { scope: dialog },
  );
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const close = contextSafe(() => {
    if (closing.current) return;
    closing.current = true;
    if (matchMedia(motion.media.reduce).matches) {
      dismiss();
      return;
    }
    gsap.to(dialog.current?.querySelector(".rt-hint-card")!, {
      opacity: 0,
      y: 8,
      scale: 0.98,
      duration: motion.interaction.duration,
      ease: motion.ease.exit,
      onComplete: dismiss,
    });
  });
  return (
    <dialog
      ref={dialog}
      aria-labelledby="rt-hint-title"

      className="rt-hint-dialog"
      onCancel={(event) => {
        event.preventDefault();
        exit();
      }}
    >
      <div className="rt-hint-card">
        <div className="rt-hint-symbol">
          <Icon name="expand" size={24} />
          <kbd>Esc</kbd>
        </div>

        <h2 id="rt-hint-title">Press Esc to exit fullscreen</h2>

        <Button primary onClick={close}>
          Got it
        </Button>
      </div>
    </dialog>
  );
}
