import { Icon } from "./portal-ui";
import { translateText, useLocale } from "./i18n/core";
const labels: Record<string, string> = {
  connected: "Connected",
  disconnected: "Disconnected",
  "reconnect-required": "Reconnect required",
  failed: "Failed",
  unavailable: "Unavailable",
  "waiting-qr": "Waiting for provider QR",
  "waiting-scan": "Waiting for scan",
  authorizing: "Authorizing",
  expired: "QR expired",
  cancelled: "Cancelled",
  enabled: "Enabled",
  paused: "Paused",
  pending: "Sending test message",
  accepted: "Provider accepted",
  delivered: "Test delivery confirmed",
  unknown: "Test outcome unknown",
};
export function WhatsAppState({ value }: { value: string }) {
  const tone = ["connected", "enabled", "delivered"].includes(value)
    ? "success"
    : ["failed"].includes(value)
      ? "error"
      : ["unknown", "expired", "reconnect-required", "Review required"].includes(value)
        ? "warning"
        : "neutral";
  return (
    <span className={`wa-state wa-tone-${tone}`}>
      <Icon
        name={
          tone === "success"
            ? "check"
            : tone === "error"
              ? "ban"
              : tone === "warning"
                ? "info"
                : "clock"
        }
        size={15}
      />
      <span>{labels[value] ?? value}</span>
    </span>
  );
}
export function WhatsAppTime({ value }: { value: string }) {
  const locale = useLocale();
  return (
    <time dateTime={value}>
      {translateText(
        new Intl.DateTimeFormat("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          calendar: "gregory",
          timeZone: "Asia/Vientiane",
        }).format(new Date(value)),
        locale,
      )}
      <span className="wa-secondary">
        {new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Vientiane",
        }).format(new Date(value))}{" "}
        · ICT
      </span>
    </time>
  );
}
export default function WhatsAppMessage() {
  return (
    <div className="wa-message">
      <Icon name="whatsapp" size={25} />
      <div>
        <strong>LMPS Secure</strong>
        <p>Connection test from LMPS Secure. No transaction data is included.</p>
      </div>
    </div>
  );
}
