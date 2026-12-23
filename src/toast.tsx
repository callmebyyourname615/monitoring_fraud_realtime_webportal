import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { gsap, motion, useGSAP } from "./animation";
import { Icon } from "./portal-ui";
import "./toast.css";

export type ToastTone = "success" | "info" | "warning" | "error";
type ToastMessage = {
  id: number;
  message: string;
  tone: ToastTone;
  count: number;
  revision: number;
};
type ToastAPI = { notify: (message: string, tone?: ToastTone) => void; clear: () => void };
const ToastContext = createContext<ToastAPI | null>(null);
const titles: Record<ToastTone, string> = {
  success: "Update complete",
  info: "Information",
  warning: "Needs attention",
  error: "Unable to complete",
};
const icons: Record<ToastTone, string> = {
  success: "check",
  info: "info",
  warning: "info",
  error: "ban",
};

function Toast({ toast, remove }: { toast: ToastMessage; remove: (id: number) => void }) {
  const scope = useRef<HTMLElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const close = useRef(() => {});
  const pause = useRef(() => {});
  const resume = useRef((_focusLeaving = false) => {});
  const previousFocus = useRef(
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(
        { motion: motion.media.motion, reduce: motion.media.reduce },
        (context, contextSafe) => {
          const root = scope.current!;
          const reduced = !!context.conditions?.reduce;
          let closing = false;
          let timer: gsap.core.Tween;
          const dismiss = contextSafe!(() => {
            if (closing) return;
            closing = true;
            timer?.pause();
            gsap.to(root, {
              ...motion.toast.exit,
              ...(reduced
                ? { x: 0, y: 0, scale: 1, duration: motion.loader.reducedExitDuration }
                : {}),
              onComplete: () => {
                if (root.contains(document.activeElement) && previousFocus.current?.isConnected)
                  previousFocus.current.focus({ preventScroll: true });
                remove(toast.id);
              },
            });
          });
          close.current = () => dismiss();
          if (reduced) gsap.set(root, { autoAlpha: 1, x: 0, y: 0, scale: 1 });
          else
            gsap.fromTo(root, { ...motion.toast.entrance.from }, { ...motion.toast.entrance.to });
          timer = gsap.fromTo(
            progress.current,
            { scaleX: 1 },
            {
              scaleX: 0,
              duration: motion.toast.visibleDuration,
              ease: motion.ease.linear,
              onComplete: () => close.current(),
            },
          );
          pause.current = () => timer.pause();
          resume.current = (focusLeaving = false) => {
            if (
              !closing &&
              !root.matches(":hover") &&
              (focusLeaving || !root.contains(document.activeElement))
            )
              timer.play();
          };
          if (root.matches(":hover") || root.contains(document.activeElement)) timer.pause();
          return () => {
            close.current = () => {};
            pause.current = () => {};
            resume.current = () => {};
          };
        },
        scope,
      );
      return () => media.revert();
    },
    { scope, dependencies: [toast.revision], revertOnUpdate: true },
  );

  return (
    <li className="portal-toast-slot">
      <article
        ref={scope}
        className={`portal-toast portal-toast-${toast.tone}`}
        role={toast.tone === "error" ? "alert" : "status"}
        aria-atomic="true"
        onPointerEnter={() => pause.current()}
        onPointerLeave={() => resume.current()}
        onFocusCapture={() => pause.current()}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) resume.current(true);
        }}
      >
        <span className="portal-toast-icon">
          <Icon name={icons[toast.tone]} size={19} />
        </span>
        <div className="portal-toast-copy">
          <div>
            <strong>{titles[toast.tone]}</strong>
            {toast.count > 1 && (
              <span className="portal-toast-count" aria-label={`Repeated ${toast.count} times`}>
                {toast.count}
              </span>
            )}
          </div>
          <p>{toast.message}</p>
        </div>
        <button
          className="portal-toast-close"
          aria-label="Dismiss notification"
          onClick={() => close.current()}
        >
          <Icon name="close" size={16} />
        </button>
        <span className="portal-toast-track" aria-hidden="true">
          <span ref={progress} />
        </span>
      </article>
    </li>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const sequence = useRef(0);
  const remove = useCallback(
    (id: number) => setMessages((previous) => previous.filter((item) => item.id !== id)),
    [],
  );
  const clear = useCallback(() => setMessages([]), []);
  const notify = useCallback((message: string, tone: ToastTone = "success") => {
    if (!message.trim()) return;
    const id = ++sequence.current;
    setMessages((previous) => {
      const duplicate = previous.find((item) => item.message === message && item.tone === tone);
      if (duplicate)
        return previous.map((item) =>
          item.id === duplicate.id
            ? { ...item, count: item.count + 1, revision: item.revision + 1 }
            : item,
        );
      return [
        ...previous.slice(-(motion.toast.limit - 1)),
        { id, message, tone, count: 1, revision: 0 },
      ];
    });
  }, []);
  return (
    <ToastContext.Provider value={{ notify, clear }}>
      {children}
      {createPortal(
        <section className="portal-toast-viewport" aria-label="Notifications">
          <ol>
            {messages.map((toast) => (
              <Toast key={toast.id} toast={toast} remove={remove} />
            ))}
          </ol>
        </section>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
