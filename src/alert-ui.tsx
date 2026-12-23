import { useId, type ReactNode } from "react";
import { alertStatusLabel } from "./alert-data";
import { Icon } from "./portal-ui";

export function AlertPill({
  children,
  tone = "neutral",
  icon,
}: {
  children: ReactNode;
  tone?: string;
  icon?: string;
}) {
  return (
    <span className={`al-pill al-tone-${tone}`}>
      {icon && <Icon name={icon} size={14} />} {children}
    </span>
  );
}
export function AlertStatus({ state, internal }: { state: string; internal: boolean }) {
  return (
    <AlertPill
      tone={state === "Closed" ? "success" : state === "Escalated" ? "warning" : "primary"}
      icon={
        state === "Closed" || state === "Acknowledged"
          ? "check"
          : state === "Escalated"
            ? "arrow"
            : "bell"
      }
    >
      {alertStatusLabel(state, internal)}
    </AlertPill>
  );
}
export function AlertCard({
  title,
  children,
  action,
  className = "",
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section data-portal-reveal className={`al-card ${className}`} aria-labelledby={id}>
      <div className="al-card-heading">
        <div>
          <h2 id={id}>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
