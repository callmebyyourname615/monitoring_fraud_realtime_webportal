import { useId, type ReactNode } from "react";
import { Icon } from "./portal-ui";

export const txNumber = (value: number) => value.toLocaleString("en-US");

export function TransactionStatus({
  value,
  kind = "action",
}: {
  value: string;
  kind?: "action" | "core" | "label" | "risk";
}) {
  const key = value.toUpperCase();
  const hypothetical = key.startsWith("WOULD");
  const success =
    kind === "risk"
      ? value === "Low"
      : ["ALLOW", "SUCCESS", "VERIFIED", "LEGITIMATE"].includes(key);
  const blocked =
    kind === "risk" ? value === "High" : ["BLOCK", "FAILED"].includes(key);
  const warning =
    kind === "risk"
      ? value === "Medium"
      : hypothetical || ["MONITOR", "PENDING"].includes(key) || (key === "UNKNOWN" && kind === "core");
  const tone = success ? "success" : blocked ? "error" : warning ? "warning" : "neutral";
  const icon = hypothetical
    ? "eye"
    : success
      ? "check"
      : blocked
        ? "ban"
        : warning
          ? "clock"
          : "info";
  const names: Record<string, string> = {
    ALLOW: "Allow",
    BLOCK: "Block",
    MONITOR: "Monitor",
    SUCCESS: "Success",
    FAILED: "Failed",
    UNKNOWN: kind === "label" ? "Unverified" : "Unknown",
    LEGITIMATE: "Legitimate",
    VERIFIED: "Verified",
    NOT_FORWARDED: "Not forwarded",
    "NOT APPLICABLE": "Not applicable",
    HIGH: "High",
    MEDIUM: "Medium",
    LOW: "Low",
  };
  return (
    <span className={`tx-status tx-status-${tone}${hypothetical ? " tx-status-hypothetical" : ""}`}>
      <Icon name={icon} size={14} />
      {names[key] ?? value}
    </span>
  );
}

export function TransactionMode({ value }: { value: string }) {
  return <span className={`tx-mode${value === "SHADOW" ? " tx-mode-shadow" : ""}`}>{value}</span>;
}

export function TransactionCard({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section data-portal-reveal aria-labelledby={id} className={`tx-card ${className}`}>
      <div className="tx-card-heading">
        <div>
          <h2 id={id}>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
