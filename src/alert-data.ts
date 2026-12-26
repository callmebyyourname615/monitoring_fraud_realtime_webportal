import { people, requests, type Person, type Store } from "./demo-data";

export type AlertRecord = {
  id: string;
  requestId: string;
  member: string;
  eventId: string;
  title: string;
  memberTitle: string;
  category: "Risk review" | "Core outcome";
  severity: "High" | "Medium";
  committedAt: string;
  ackDueAt: string;
  summary: string;
  memberSummary: string;
};

export const alertRecords: AlertRecord[] = [
  {
    id: "AL-01",
    requestId: "Q-01",
    member: "TEST_A",
    eventId: "EV-01",
    title: "Blocked payment requires review",
    memberTitle: "Payment blocked for review",
    category: "Risk review",
    severity: "High",
    committedAt: "10:01:01",
    ackDueAt: "10:20:00",
    summary:
      "The gateway blocked an individual payment before core dispatch. Review the stored amount and new-recipient evidence.",
    memberSummary:
      "A payment submitted by your bank was blocked. You can review the payment record or report a possible false block.",
  },
  {
    id: "AL-03",
    requestId: "Q-03",
    member: "TEST_A",
    eventId: "EV-03",
    title: "Core payment outcome unresolved",
    memberTitle: "Payment status awaiting confirmation",
    category: "Core outcome",
    severity: "Medium",
    committedAt: "10:03:00",
    ackDueAt: "10:20:00",
    summary:
      "The request was forwarded, but its financial outcome was unknown. Follow reconciliation using authoritative status events.",
    memberSummary:
      "The latest financial outcome is awaiting confirmation. Monitor this record for an authoritative status update.",
  },
];
export const snapshotSeconds = 10 * 3600 + 15 * 60;
export const seconds = (time: string) =>
  time.split(":").reduce((sum, item, index) => sum + Number(item) * [3600, 60, 1][index], 0);
export const alertAge = (alert: AlertRecord) =>
  Math.max(0, Math.floor((snapshotSeconds - seconds(alert.committedAt)) / 60));
export const alertState = (alert: AlertRecord, store: Store) => store.alerts[alert.id] ?? "New";
export const alertOwner = (alert: AlertRecord, store: Store) =>
  store.alertOwners[alert.id] ?? "Unassigned";
export const scopedAlerts = (scope: string) =>
  alertRecords.filter((alert) => scope === "All permitted members" || alert.member === scope);
export const canManageAlerts = (person: Person) =>
  ["AN-01", "SUP-02"].includes(person.id) && ["Analyst", "Supervisor"].includes(person.role);
export const alertStatusLabel = (state: string, internal: boolean) =>
  !internal && state === "Acknowledged" ? "In review" : state;
export const ownerName = (id: string) => people.find((person) => person.id === id)?.name ?? id;
export function acknowledgment(alert: AlertRecord, store: Store) {
  const state = alertState(alert, store);
  if (state === "Closed")
    return { label: "Closed", note: "No acknowledgment pending", tone: "success", due: false };
  if (state !== "New")
    return { label: "Reviewed", note: "Acknowledgment recorded", tone: "primary", due: false };
  const remaining = Math.ceil((seconds(alert.ackDueAt) - snapshotSeconds) / 60);
  return {
    label: remaining < 0 ? `${Math.abs(remaining)}m overdue` : `${remaining}m left`,
    note: `Ack · ${alert.ackDueAt.slice(0, 5)} ICT`,
    tone: remaining < 0 ? "error" : "warning",
    due: remaining <= 5,
  };
}

export type AlertFilters = {
  status: string;
  severity: string;
  category: string;
  owner: string;
  sort: string;
  advanced: boolean;
};
export const initialAlertFilters: AlertFilters = {
  status: "All alerts",
  severity: "All severities",
  category: "All categories",
  owner: "All owners",
  sort: "priority",
  advanced: false,
};
export type AlertCommand = {
  kind:
    | "acknowledge"
    | "assign"
    | "escalate"
    | "close"
    | "reopen"
    | "create-case"
    | "link-case"
    | "retry"
    | "delivery-drill";
  reason?: string;
  owner?: string;
  target?: string;
  resolution?: string;
  memberMessage?: string;
  title?: string;
  caseId?: string;
};
export function alertRequest(alert: AlertRecord) {
  return (
    requests.find((row) => row.id === alert.requestId && row.member === alert.member) ?? {
      id: alert.requestId,
      ref: alert.requestId,
      time: alert.committedAt,
      member: alert.member,
      sender: alert.eventId,
      receiver: alert.member,
      amount: 0,
      mode: "SHADOW",
      action: "MONITOR",
      would: "—",
      dispatch: "NOT_FORWARDED",
      outcome: "UNKNOWN",
    }
  );
}
export function deliveryAttempts(alert: AlertRecord, store: Store) {
  return (
    (alert.id === "AL-01" ? 2 : 1) +
    store.audit.filter(
      (item) =>
        item.entity === alert.id &&
        ["Delivery failure previewed", "Notification retry recorded"].includes(item.event),
    ).length
  );
}
