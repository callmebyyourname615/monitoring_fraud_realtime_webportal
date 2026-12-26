import { caseFixtures } from "./case-fixtures";
import { appealFixtures } from "./appeal-fixtures";
import { canAccessUsers } from "./user-data";
import { canViewDelivery } from "./delivery-data";
import { canReadWhatsApp } from "./whatsapp-service";

export const groups = [
  { label: "Replay", icon: "activity", pages: ["Transaction monitor"] },
  {
    label: "Operations",
    icon: "overview",
    pages: [
      "Overview",
      "Realtime Monitor",
      "Transactions",
      "Reconciliation",
      "Reversal Monitoring",
      "Member Bank Monitoring",
      "SLA & Latency Monitoring",
      "Reports & Analytics",
      "Notifications",
      "Alert Delivery Monitoring",
    ],
  },
  { label: "Investigations", icon: "briefcase", pages: ["Alerts", "Cases", "Appeals"] },
  { label: "Intelligence", icon: "graph", pages: ["Accounts", "Relationships", "Lists"] },
  { label: "Governance", icon: "shield", pages: ["Rules & policies", "Simulations", "Approvals"] },
  { label: "Learning", icon: "layers", pages: ["Member reports", "Labels", "Models"] },
  {
    label: "Administration",
    icon: "settings",
    pages: ["User Management", "Health & rollout", "Access", "Audit"],
  },
  { label: "WhatsApp", icon: "whatsapp", pages: ["WhatsApp"], direct: true },
];
export const slug = (x: string) =>
  x === "Alert Delivery Monitoring"
    ? "alert-delivery"
    : x.toLowerCase().replaceAll(" & ", "-").replaceAll(" ", "-");
export const people = [
  { id: "AN-01", initials: "AN", role: "Analyst", name: "Alex North" },
  { id: "SUP-02", initials: "SU", role: "Supervisor", name: "Sam Upton" },
  { id: "MB-03", initials: "MB", role: "Member bank staff", name: "Morgan Brook" },
  { id: "ML-04", initials: "ML", role: "ML specialist", name: "Micah Lane" },
  { id: "SR-05", initials: "SR", role: "SRE", name: "Sky Reed" },
  { id: "AU-06", initials: "AU", role: "Auditor", name: "Avery Urban" },
  { id: "LA-07", initials: "JV", role: "LAPNET Admin", name: "Jamie Vale" },
  { id: "BA-08", initials: "TB", role: "Bank Admin", name: "Taylor Brook" },
];
export type Person = (typeof people)[number];
// Keep the implementations available while closing all navigation and direct routes.
export const disabledPages = new Set(["Models", "Access", "Audit"]);
export function canSee(person: Person, page: string) {
  if (disabledPages.has(page)) return false;
  if (page === "User Management") return canAccessUsers(person.id);
  if (page === "Notifications") return true;
  if (page === "Alert Delivery Monitoring") return canViewDelivery(person.id);
  if (page === "WhatsApp") return canReadWhatsApp(person.id);
  if (person.id === "BA-08") return false;
  if (person.id === "MB-03")
    return [
      "Realtime Monitor",
      "Transactions",
      "Reconciliation",
      "Reversal Monitoring",
      "Member Bank Monitoring",
      "SLA & Latency Monitoring",
      "Reports & Analytics",
      "Alerts",
      "Appeals",
      "Member reports",
    ].includes(page);
  if (person.id === "ML-04") return ["Models", "Member reports", "Approvals"].includes(page);
  if (person.id === "SR-05") return ["Health & rollout", "Audit"].includes(page);
  if (person.id === "AU-06") return ["Audit", "Approvals"].includes(page);
  return groups.some((g) => g.pages.includes(page));
}
export const requests = [
  {
    id: "Q-01",
    ref: "DEMO-201",
    time: "10:01:00",
    member: "TEST_A",
    sender: "A-01",
    receiver: "R-17",
    amount: 2430000,
    mode: "ENFORCE",
    action: "BLOCK",
    would: "—",
    dispatch: "NOT_FORWARDED",
    outcome: "Not applicable",
  },
  {
    id: "Q-02",
    ref: "DEMO-202",
    time: "10:02:00",
    member: "TEST_A",
    sender: "A-02",
    receiver: "R-17",
    amount: 820000,
    mode: "SHADOW",
    action: "ALLOW",
    would: "BLOCK",
    dispatch: "Sent",
    outcome: "SUCCESS",
  },
  {
    id: "Q-03",
    ref: "DEMO-203",
    time: "10:03:00",
    member: "TEST_A",
    sender: "A-03",
    receiver: "R-09",
    amount: 210000,
    mode: "ENFORCE",
    action: "MONITOR",
    would: "—",
    dispatch: "Sent",
    outcome: "UNKNOWN",
  },
  {
    id: "Q-04",
    ref: "DEMO-201",
    time: "10:04:00",
    member: "TEST_B",
    sender: "B-01",
    receiver: "R-20",
    amount: 500000,
    mode: "ENFORCE",
    action: "ALLOW",
    would: "—",
    dispatch: "Sent",
    outcome: "SUCCESS",
  },
  {
    id: "Q-05",
    ref: "DEMO-205",
    time: "10:05:00",
    member: "TEST_A",
    sender: "A-04",
    receiver: "R-09",
    amount: 200000,
    mode: "ENFORCE",
    action: "ALLOW",
    would: "—",
    dispatch: "Sent",
    outcome: "FAILED",
  },
  {
    id: "Q-06",
    ref: "DEMO-206",
    time: "10:06:00",
    member: "TEST_A",
    sender: "A-01",
    receiver: "R-21",
    amount: 300000,
    mode: "SHADOW",
    action: "ALLOW",
    would: "MONITOR",
    dispatch: "Sent",
    outcome: "SUCCESS",
  },
];
export type Request = (typeof requests)[number] & {
  toMember?: string;
  recordedDate?: string;
  currency?: string;
  sourceResultRaw?: string;
  latencyMs?: number | null;
  riskLevel?: "High" | "Medium" | "Low";
  riskScore?: number;
  matchedRules?: string[];
  reasonCodes?: string[];
};
export type Note = { text: string; actor: string; visibility: string };
export type Case = {
  id: string;
  title: string;
  category: string;
  severity: string;
  member: string;
  status: string;
  owner: string;
  links: string[];
  notes: Note[];
  source: string;
  disposition?: string;
};
export type Proposal = {
  id: string;
  type: string;
  version: string;
  member: string;
  author: string;
  status: string;
  reason: string;
  evidence: string;
  reviewer?: string;
  expiry?: string;
};
export type Audit = {
  id: string;
  actor: string;
  role: string;
  event: string;
  entity: string;
  member: string;
  result: string;
  reason: string;
};
export type Store = {
  reconciled: boolean;
  alerts: Record<string, string>;
  read: string[];
  alertOwners: Record<string, string>;
  deliveryFailed: boolean;
  cases: Case[];
  appeal: null | { status: string; reply: string; caseId: string; reason: string };
  label: "UNKNOWN" | "Proposed" | "Verified" | "Withdrawn";
  labelRevision: number;
  labelReason: string;
  draft: null | {
    feature: string;
    op: string;
    threshold: string;
    window: string;
    history: string;
    missing: string;
    logic: string;
    reason: string;
    revision: number;
  };
  simulation: string;
  proposals: Proposal[];
  report: boolean;
  audit: Audit[];
  drill: string;
};
export const initial = (): Store => ({
  reconciled: false,
  alerts: { "AL-01": "New", "AL-03": "New" },
  read: [],
  alertOwners: {},
  deliveryFailed: false,
  cases: caseFixtures.map((c) => ({
    ...c,
    links: [...c.links],
    notes: c.notes.map((n) => ({ ...n })),
  })),
  appeal: {
    status: appealFixtures[0].status,
    caseId: appealFixtures[0].caseId,
    reply: appealFixtures[0].memberReply,
    reason: `EVD-AP-01 · ${appealFixtures[0].reason}`,
  },
  label: "UNKNOWN",
  labelRevision: 0,
  labelReason: "",
  draft: null,
  simulation: "Not started",
  proposals: [],
  report: false,
  audit: [],
  drill: "Baseline",
});
export const outcome = (r: Request, s: Store) =>
  r.id === "Q-03" && s.reconciled ? "SUCCESS" : r.outcome;
export const labelFor = (r: Request, s: Store) =>
  r.id === "Q-01" && s.label === "Verified" ? "LEGITIMATE" : "UNKNOWN";
export const rules = [
  ["R001", "Destination on a confirmed restriction list", "Awaiting member data"],
  [
    "R002",
    "More than five transfer attempts in one minute",
    "Distinct eligible attempts; retries excluded",
  ],
  ["R003", "High amount to a new recipient", "Directed pair history and amount baseline"],
  [
    "R004",
    "Twenty distinct senders to one account in ten minutes",
    "Successful receipts, coverage and merchant context",
  ],
  ["R005", "Amount around ten times the usual amount", "Currency, baseline method and sample size"],
  [
    "R006",
    "Rapid outgoing request after receipts",
    "Known successful flows and projected request separated",
  ],
  ["R007", "Unusual frequency relative to history", "Segment and time window"],
  [
    "R008",
    "Connection to a confirmed fraud account",
    "Awaiting member data; direction and possible victim role",
  ],
  ["R014", "Five-minute attempt count", "Deduplicated attempts and feature version"],
  ["R049", "New device", "Disabled · Member data unavailable"],
  ["R050", "Authentication change", "Disabled · Member data unavailable"],
];
