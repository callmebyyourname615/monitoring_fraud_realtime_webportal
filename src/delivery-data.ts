export const deliverySnapshot = "2026-12-17T10:15:00+07:00";
export type DeliveryStatus =
  | "Queued"
  | "Processing"
  | "Retry scheduled"
  | "Unknown"
  | "Dead letter"
  | "Provider accepted"
  | "Delivery confirmed"
  | "Partial delivery";
export const deliveryStatuses: DeliveryStatus[] = [
  "Queued",
  "Processing",
  "Retry scheduled",
  "Unknown",
  "Dead letter",
  "Provider accepted",
  "Delivery confirmed",
  "Partial delivery",
];
export type DeliveryDecision = {
  id: string;
  transactionId: string;
  reference: string;
  bank: string;
  alertId: string | null;
  candidate: number | null;
  complete: boolean;
  source: "Stored candidate" | "Request input";
  recordedAt: string;
  commit: string;
  ruleVersion: string;
  mode: "Alert Only";
  enforcement: "Disabled";
  gateway: "ALLOW";
  route: "Existing route";
  amount: number;
  outcome: "SUCCESS" | "FAILED" | "UNKNOWN" | "Pending";
  reasons: { rule: string; label: string; points: number }[];
};
export type DeliveryAttempt = {
  number: number;
  started: string;
  finished: string | null;
  result:
    | "Connecting"
    | "Connection refused"
    | "Rate limited"
    | "Response lost"
    | "Destination rejected"
    | "Provider accepted";
  error: string | null;
  providerId: string | null;
};
export type DeliveryDestination = { id: string; name: string; bank: string; address: string };
export type DeliveryJob = {
  id: string;
  decisionId: string;
  destinationId: string;
  status: DeliveryStatus;
  created: string;
  updated: string;
  nextAttempt: string | null;
  maxAttempts: number;
  worker: string | null;
  leaseUntil: string | null;
  attempts: DeliveryAttempt[];
  providerId: string | null;
  error: string | null;
  commit: string;
  deduplication: string;
  receipt: { expected: number; delivered: number; observedAt: string } | null;
};
const at = (time: string) => `2026-12-17T${time}+07:00`;
export const deliveryDestinations: DeliveryDestination[] = [
  { id: "DST-A", name: "BCEL risk desk", bank: "TEST_A", address: "mock-group-••A1" },
  { id: "DST-B", name: "LDB risk desk", bank: "TEST_B", address: "mock-group-••B1" },
  { id: "DST-C", name: "JDB risk desk", bank: "TEST_C", address: "mock-group-••C1" },
  { id: "DST-SOC", name: "LAPNET operations", bank: "LAPNET", address: "mock-group-••S1" },
];
const decisionSeeds = [
  ["001", "TEST_A", "10:14:45", 1250000, "SUCCESS"],
  ["002", "TEST_A", "10:14:30", 820000, "Pending"],
  ["003", "TEST_B", "10:10:00", 600000, "SUCCESS"],
  ["004", "TEST_A", "10:08:00", 450000, "UNKNOWN"],
  ["005", "TEST_C", "09:45:00", 975000, "FAILED"],
  ["006", "TEST_B", "10:12:00", 300000, "SUCCESS"],
  ["007", "TEST_A", "10:11:00", 750000, "SUCCESS"],
  ["008", "TEST_C", "10:05:00", 525000, "SUCCESS"],
] as const;
export const deliveryDecisions: DeliveryDecision[] = decisionSeeds.map(
  ([number, bank, time, amount, outcome]) => ({
    id: `WADEC-${number}`,
    transactionId: `WATX-${number}`,
    reference: `WA-••${number}`,
    bank,
    alertId: `WAAL-${number}`,
    candidate: 100,
    complete: true,
    source: "Stored candidate",
    recordedAt: at(time),
    commit: `WACOM-${number}`,
    ruleVersion: "WA-RULES-01",
    mode: "Alert Only",
    enforcement: "Disabled",
    gateway: "ALLOW",
    route: "Existing route",
    amount,
    outcome,
    reasons: [
      { rule: "WA-R01", label: "Unusual transfer frequency", points: 60 },
      { rule: "WA-R02", label: "Unusual amount pattern", points: 40 },
    ],
  }),
);
// Negative eligibility examples never produce delivery jobs. These are independent
// alert-only fixtures, not new scores attributed to legacy payment/alert records.
export const nonAlertingDecisions: DeliveryDecision[] = [
  {
    ...deliveryDecisions[0],
    id: "WADEC-099",
    transactionId: "WATX-099",
    reference: "WA-••099",
    alertId: null,
    candidate: 99,
    commit: "WACOM-099",
    reasons: [
      { rule: "WA-R01", label: "Unusual transfer frequency", points: 59 },
      { rule: "WA-R02", label: "Unusual amount pattern", points: 40 },
    ],
  },
  {
    ...deliveryDecisions[0],
    id: "WADEC-INC",
    transactionId: "WATX-INC",
    reference: "WA-••INC",
    alertId: null,
    candidate: null,
    complete: false,
    commit: "WACOM-INC",
    reasons: [],
  },
];
export function candidateAlertEligible(decision: DeliveryDecision) {
  return (
    decision.source === "Stored candidate" &&
    decision.complete &&
    Number.isFinite(decision.candidate) &&
    decision.candidate === 100 &&
    !!decision.recordedAt
  );
}
function attempt(
  number: number,
  started: string,
  finished: string | null,
  result: DeliveryAttempt["result"],
  error: string | null = null,
  providerId: string | null = null,
): DeliveryAttempt {
  return {
    number,
    started: at(started),
    finished: finished ? at(finished) : null,
    result,
    error,
    providerId,
  };
}
const job = (
  number: string,
  status: DeliveryStatus,
  options: Partial<DeliveryJob> = {},
): DeliveryJob => {
  const decision = deliveryDecisions.find((item) => item.id === `WADEC-${number}`)!;
  const destinationId = `DST-${decision.bank.slice(-1)}`;
  return {
    id: `DLV-${number}`,
    decisionId: decision.id,
    destinationId,
    status,
    created: decision.recordedAt,
    updated: decision.recordedAt,
    nextAttempt: null,
    maxAttempts: 3,
    worker: null,
    leaseUntil: null,
    attempts: [],
    providerId: null,
    error: null,
    commit: decision.commit,
    deduplication: `DEDUP-${number}-${destinationId}`,
    receipt: null,
    ...options,
  };
};
export const deliveryJobs: DeliveryJob[] = [
  job("001", "Queued"),
  job("002", "Processing", {
    updated: at("10:14:58"),
    worker: "WA-WORKER-01",
    leaseUntil: at("10:15:20"),
    attempts: [attempt(1, "10:14:58", null, "Connecting")],
  }),
  job("003", "Retry scheduled", {
    updated: at("10:14:00"),
    nextAttempt: at("10:15:30"),
    worker: "WA-WORKER-02",
    error:
      "The mock receiver explicitly rejected the attempt with a rate limit. No message was accepted.",
    attempts: [
      attempt(
        1,
        "10:10:05",
        "10:10:05",
        "Connection refused",
        "Connection refused before submission.",
      ),
      attempt(2, "10:14:00", "10:14:00", "Rate limited", "Explicit rejection before acceptance."),
    ],
  }),
  job("004", "Unknown", {
    updated: at("10:08:15"),
    worker: "WA-WORKER-01",
    error:
      "The response was lost after submission. The receiver may have accepted the message. Check the outcome before another attempt.",
    attempts: [
      attempt(1, "10:08:05", "10:08:15", "Response lost", "Acceptance could not be confirmed."),
    ],
  }),
  job("005", "Dead letter", {
    updated: at("09:50:00"),
    worker: "WA-WORKER-02",
    error:
      "The mock destination rejected all three attempts. Review the destination before requesting another delivery.",
    attempts: [
      attempt(
        1,
        "09:45:05",
        "09:45:05",
        "Destination rejected",
        "Destination unavailable; message rejected.",
      ),
      attempt(
        2,
        "09:47:00",
        "09:47:00",
        "Destination rejected",
        "Destination unavailable; message rejected.",
      ),
      attempt(
        3,
        "09:50:00",
        "09:50:00",
        "Destination rejected",
        "Destination unavailable; message rejected.",
      ),
    ],
  }),
  job("006", "Provider accepted", {
    updated: at("10:12:03"),
    worker: "WA-WORKER-01",
    providerId: "MOCK-MSG-006",
    attempts: [attempt(1, "10:12:01", "10:12:03", "Provider accepted", null, "MOCK-MSG-006")],
  }),
  job("007", "Delivery confirmed", {
    updated: at("10:11:08"),
    worker: "WA-WORKER-02",
    providerId: "MOCK-MSG-007",
    attempts: [attempt(1, "10:11:01", "10:11:02", "Provider accepted", null, "MOCK-MSG-007")],
    receipt: { expected: 3, delivered: 3, observedAt: at("10:11:08") },
  }),
  job("008", "Partial delivery", {
    updated: at("10:05:09"),
    worker: "WA-WORKER-01",
    providerId: "MOCK-MSG-008",
    attempts: [attempt(1, "10:05:01", "10:05:02", "Provider accepted", null, "MOCK-MSG-008")],
    receipt: { expected: 3, delivered: 2, observedAt: at("10:05:09") },
  }),
  job("007", "Delivery confirmed", {
    id: "DLV-009",
    destinationId: "DST-SOC",
    deduplication: "DEDUP-007-DST-SOC",
    updated: at("10:11:10"),
    worker: "WA-WORKER-01",
    providerId: "MOCK-MSG-009",
    attempts: [attempt(1, "10:11:01", "10:11:03", "Provider accepted", null, "MOCK-MSG-009")],
    receipt: { expected: 2, delivered: 2, observedAt: at("10:11:10") },
  }),
];
export type DeliveryAccess = { actorId: string; bank: string };
export const canViewDelivery = (actorId: string) =>
  ["AN-01", "SUP-02", "SR-05", "AU-06", "LA-07"].includes(actorId);
export const canOperateDelivery = (actorId: string) =>
  ["SUP-02", "SR-05", "LA-07"].includes(actorId);
export const deliveryDecision = (item: DeliveryJob): DeliveryDecision =>
  deliveryDecisions.find((decision) => decision.id === item.decisionId) ?? {
    id: item.decisionId,
    transactionId: item.deduplication,
    reference: item.deduplication,
    bank: item.destinationId.split("-").at(-1) ?? "BCEL",
    alertId: item.decisionId,
    candidate: 100,
    complete: true,
    source: "Stored candidate",
    recordedAt: item.created,
    commit: item.commit,
    ruleVersion: item.worker ?? "shadow-outbox-af01",
    mode: "Alert Only",
    enforcement: "Disabled",
    gateway: "ALLOW",
    route: "Existing route",
    amount: 0,
    outcome: "UNKNOWN",
    reasons: [],
  };
export const deliveryDestination = (item: DeliveryJob): DeliveryDestination =>
  deliveryDestinations.find((destination) => destination.id === item.destinationId) ?? {
    id: item.destinationId,
    name: item.destinationId,
    bank: item.destinationId.split("-").at(-1) ?? "BCEL",
    address: item.destinationId,
  };
export function scopedDeliveryJobs(access: DeliveryAccess) {
  if (!canViewDelivery(access.actorId)) return [];
  return deliveryJobs.filter(
    (item) =>
      access.bank === "All permitted members" || deliveryDecision(item).bank === access.bank,
  );
}
export type DeliveryCommand = "retry" | "check";
export function deliveryPreviewAllowed(
  item: DeliveryJob,
  access: DeliveryAccess,
  command: DeliveryCommand,
) {
  if (
    !canOperateDelivery(access.actorId) ||
    !scopedDeliveryJobs(access).some((job) => job.id === item.id)
  )
    return false;
  const canonical = deliveryJobs.find((job) => job.id === item.id);
  if (!canonical) return false;
  if (!candidateAlertEligible(deliveryDecision(canonical))) return false;
  return command === "retry"
    ? ["Retry scheduled", "Dead letter"].includes(canonical.status)
    : ["Unknown", "Partial delivery", "Provider accepted"].includes(canonical.status);
}
export const deliveryNeedsAttention = (item: DeliveryJob) =>
  ["Unknown", "Dead letter", "Partial delivery"].includes(item.status);
export const deliveryOutstanding = (item: DeliveryJob) => item.status !== "Delivery confirmed";
export const deliveryAgeSeconds = (item: DeliveryJob) =>
  Math.max(0, Math.floor((Date.parse(deliverySnapshot) - Date.parse(item.created)) / 1000));
export const deliveryTime = (value: string) => `${value.slice(11, 19)} ICT`;
export const deliveryDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    calendar: "gregory",
    timeZone: "Asia/Vientiane",
  });
export type DeliveryFilters = {
  tab: string;
  status: string;
  bank: string;
  destination: string;
  period: string;
  sort: string;
};
export const initialDeliveryFilters: DeliveryFilters = {
  tab: "All deliveries",
  status: "All statuses",
  bank: "All permitted members",
  destination: "All destinations",
  period: "All time",
  sort: "newest",
};
export function deliveryInPeriod(item: DeliveryJob, period: string) {
  return period !== "Last 15 minutes" || deliveryAgeSeconds(item) <= 900;
}
export function deliverySummary(items: DeliveryJob[]) {
  const outstanding = items.filter((item) =>
    ["Queued", "Processing", "Retry scheduled"].includes(item.status),
  );
  return {
    jobs: items.length,
    alerts: new Set(items.map((item) => deliveryDecision(item).alertId)).size,
    outstanding: outstanding.length,
    retries: items.filter((item) => item.status === "Retry scheduled").length,
    unknown: items.filter((item) => item.status === "Unknown").length,
    dead: items.filter((item) => item.status === "Dead letter").length,
    oldest: outstanding.length ? Math.max(...outstanding.map(deliveryAgeSeconds)) : null,
  };
}
