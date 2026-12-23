import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { slug } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Dialog, Icon, field } from "./portal-ui";
import "./review-ui.css";
export function ReviewHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="rv-header" data-portal-reveal>
      <div>
        <h1>{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function ReviewSection({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rv-section" data-portal-reveal>
      <header>
        <div>
          <h2>{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
export function ReviewStats({
  items,
}: {
  items: { label: string; value: string | number; note?: string }[];
}) {
  return (
    <dl className="rv-stats" data-portal-reveal>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ReviewTabs({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <nav className="rv-tabs" aria-label={label}>
      {values.map((tab) => (
        <button
          key={tab}
          aria-current={tab === value ? "page" : undefined}
          onClick={() => onChange(tab)}
        >
          {tab}
        </button>
      ))}
    </nav>
  );
}

export function ReviewState({ value }: { value: string }) {
  const tone = ["Active", "Verified", "Recorded"].includes(value)
    ? "success"
    : ["Pending review", "Incomplete", "Insufficient evidence"].includes(value)
      ? "warning"
      : ["Revoked", "Denied", "Expired", "Blocked"].includes(value)
        ? "error"
        : "neutral";
  return (
    <span className={`rv-state rv-tone-${tone}`}>
      <Icon
        name={
          tone === "success"
            ? "check"
            : tone === "error"
              ? "ban"
              : tone === "warning"
                ? "clock"
                : "info"
        }
        size={14}
      />
      <span>{value}</span>
    </span>
  );
}
export function ReviewScope({ o }: { o: Ops }) {
  return (
    <label className="rv-field">
      <span>Member scope</span>
      <select
        aria-label="Member scope"
        className={field}
        value={o.scope}
        onChange={(e) => o.changeScope(e.target.value)}
      >
        {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  );
}
export function ReviewSearch({
  o,
  label,
  placeholder,
}: {
  o: Ops;
  label: string;
  placeholder: string;
}) {
  return (
    <label className="rv-field rv-search">
      <span>{label}</span>
      <div>
        <Icon name="search" size={16} />
        <input
          className={field}
          value={o.search}
          onChange={(e) => o.setSearch(e.target.value)}
          placeholder={placeholder}
        />
      </div>
    </label>
  );
}
export function ReviewEmpty({
  title = "No matching records",
  back,
}: {
  title?: string;
  back?: () => void;
}) {
  return (
    <div className="rv-empty">
      <Icon name="search" size={25} />
      <h1>{title}</h1>
      {back && <Button onClick={back}>Return to list</Button>}
    </div>
  );
}
export function ReviewTimeline({
  items,
}: {
  items: { at: string; title: string; text: string; actor?: string }[];
}) {
  return (
    <ol className="rv-timeline">
      {items.map((item, i) => (
        <li key={i}>
          <time>{item.at || "Not recorded"}</time>
          <article>
            <h3>{item.title}</h3>
            {item.actor && <small>{item.actor}</small>}
            <p>{item.text}</p>
          </article>
        </li>
      ))}
    </ol>
  );
}
export function ReviewPreview({
  title,
  children,
  close,
  complete,
  validate,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  complete: () => void;
  validate?: (data: FormData) => string;
  notice?: string;
}) {
  const [error, setError] = useState("");
  const reason = useRef<HTMLTextAreaElement>(null);
  return (
    <Dialog title={title} close={close}>
      <form
        className="rv-preview"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason.current?.value.trim()) {
            setError("Enter a review reason.");
            reason.current?.focus();
            return;
          }
          const issue = validate?.(new FormData(e.currentTarget));
          if (issue) {
            setError(issue);
            return;
          }
          complete();
        }}
      >
        {children}
        <label className="rv-field">
          <span>Review reason</span>
          <textarea
            className={field}
            ref={reason}
            name="reason"
            required
            rows={3}
            maxLength={1500}
          />
        </label>
        <label className="rv-confirm">
          <input required type="checkbox" />
          <span>I reviewed the member scope and exact record.</span>
        </label>
        {error && (
          <p role="alert" className="text-block">
            {error}
          </p>
        )}

        <div className="rv-actions">
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" primary>
            Complete preview
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
export function useReviewNavigation(o: Ops, fallbackSelector?: string) {
  const root = useRef<HTMLDivElement>(null),
    previous = useRef(o.id),
    returning = useRef<{ id: string; scroll: number } | null>(null);
  useLayoutEffect(() => {
    const saved =
      previous.current && !o.id
        ? (returning.current ?? (fallbackSelector ? { id: "", scroll: 0 } : null))
        : null;
    previous.current = o.id;
    if (!saved) return;
    let frame = 0,
      n = 0;
    const restore = () => {
      const target = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-review-link]") ?? []),
      ].find((el) => el.dataset.reviewLink === saved.id && el.getClientRects().length);
      if (
        (root.current?.closest('[aria-busy="true"]') ||
          (target && getComputedStyle(target).visibility === "hidden")) &&
        n++ < 180
      ) {
        frame = requestAnimationFrame(restore);
        return;
      }
      const main = root.current?.closest("main");
      if (main) main.scrollTop = !target && fallbackSelector ? 0 : saved.scroll;
      const focusTarget =
        target ??
        (fallbackSelector ? root.current?.querySelector<HTMLElement>(fallbackSelector) : null);
      focusTarget?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [o.id, fallbackSelector]);
  return {
    root,
    reference: (id: string, title: ReactNode = id) => (
      <a
        className="rv-reference"
        data-review-link={id}
        href={`#${slug(o.page)}/${encodeURIComponent(id)}`}
        onClick={(e) => {
          if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          returning.current = { id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
          o.go(o.page, id);
        }}
      >
        {title}
        <Icon name="arrow" size={13} />
      </a>
    ),
  };
}
