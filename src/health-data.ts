export type HealthState = "Healthy" | "Degraded" | "Unavailable" | "No telemetry";
export type HealthSample = {
  time: string;
  tps: number | null;
  p95: number | null;
  p99: number | null;
  error: number | null;
  lag: number | null;
  pending: number | null;
};
export type HealthService = {
  id: string;
  name: string;
  purpose: string;
  member: string;
  owner: string;
  state: HealthState;
  observed: string;
  version: string;
  mode: string;
  note: string;
  next: string;
  latest: Omit<HealthSample, "time">;
  dependencies: string[];
  history: { time: string; state: HealthState; text: string }[];
};
export const healthTimes = ["10:00", "10:03", "10:06", "10:09", "10:12", "10:15"];
const metric = (
  tps: number | null,
  p95: number | null,
  p99: number | null,
  error: number | null,
  lag: number | null,
  pending: number | null,
): Omit<HealthSample, "time"> => ({ tps, p95, p99, error, lag, pending });
export const healthServices: HealthService[] = [
  {
    id: "SVC-GATEWAY",
    name: "Decision gateway",
    purpose: "Request validation and scoped decision processing",
    member: "Shared infrastructure",
    owner: "Gateway Operations",
    state: "Healthy",
    observed: "10:14:58",
    version: "gw-demo-0.8.3",
    mode: "SHADOW",
    latest: metric(184, 68, 148, 0.08, null, null),
    note: "The latest synthetic probe completed within the illustrative decision budget.",
    next: "Continue observing decision latency and error coverage.",
    dependencies: ["SVC-FEATURES", "SVC-DATABASE"],
    history: [
      { time: "10:14:58", state: "Healthy", text: "Latest mock decision probe completed." },
      {
        time: "10:09:00",
        state: "Healthy",
        text: "The stored sample remained within the illustrative threshold.",
      },
    ],
  },
  {
    id: "SVC-CORE",
    name: "Core connection",
    purpose: "Forwarded-request response monitoring",
    member: "TEST_A",
    owner: "Switch Operations",
    state: "Degraded",
    observed: "10:14:56",
    version: "core-link-demo-1.2",
    mode: "Read-only observation",
    latest: metric(null, 420, 870, 1.2, null, null),
    note: "Synthetic response times increased. A timed-out response is not a confirmed financial failure.",
    next: "Inspect the approved reconciliation procedure before concluding an outcome.",
    dependencies: ["SVC-GATEWAY", "SVC-RECON"],
    history: [
      {
        time: "10:14:56",
        state: "Degraded",
        text: "The latest mock response remained above the illustrative latency threshold.",
      },
      {
        time: "10:09:00",
        state: "Degraded",
        text: "A synthetic timeout was observed; the financial outcome remains a separate record.",
      },
      {
        time: "10:03:00",
        state: "Healthy",
        text: "Earlier response probes completed within the illustrative threshold.",
      },
    ],
  },
  {
    id: "SVC-FEATURES",
    name: "Feature state",
    purpose: "Freshness and coverage of decision-time features",
    member: "Shared infrastructure",
    owner: "Data Operations",
    state: "Degraded",
    observed: "10:14:42",
    version: "features-demo-3",
    mode: "Read-only observation",
    latest: metric(null, 9, 17, 0.2, null, null),
    note: "The mock feature sample is 18 seconds old at the fixed snapshot. Coverage requires follow-up.",
    next: "Review freshness evidence and the approved missing-feature policy.",
    dependencies: ["SVC-DATABASE"],
    history: [
      {
        time: "10:14:42",
        state: "Degraded",
        text: "The feature freshness check reported a delayed sample.",
      },
      {
        time: "10:09:00",
        state: "Healthy",
        text: "Earlier synthetic freshness checks were complete.",
      },
    ],
  },
  {
    id: "SVC-DATABASE",
    name: "Database",
    purpose: "Decision evidence and outbox persistence",
    member: "Shared infrastructure",
    owner: "Platform Operations",
    state: "Healthy",
    observed: "10:14:59",
    version: "db-demo-2",
    mode: "Read-only observation",
    latest: metric(null, 12, 21, 0, null, null),
    note: "The synthetic persistence probe is healthy. This does not establish the health of downstream consumers.",
    next: "Continue observing persistence latency and error coverage.",
    dependencies: [],
    history: [
      {
        time: "10:14:59",
        state: "Healthy",
        text: "The latest synthetic persistence check completed.",
      },
      {
        time: "10:03:00",
        state: "Healthy",
        text: "No persistence errors were represented in the stored sample.",
      },
    ],
  },
  {
    id: "SVC-OUTBOX",
    name: "Outbox publisher",
    purpose: "Publication of committed decision events",
    member: "TEST_B",
    owner: "Messaging Operations",
    state: "Degraded",
    observed: "10:14:57",
    version: "outbox-demo-0.6",
    mode: "Read-only observation",
    latest: metric(null, null, null, 0.4, 24, 36),
    note: "Committed mock events are waiting to be published. Queue lag and payment outcomes are separate signals.",
    next: "Review the publisher and consumer observations without resending any payment.",
    dependencies: ["SVC-DATABASE", "SVC-WORKER"],
    history: [
      {
        time: "10:14:57",
        state: "Degraded",
        text: "The mock queue contains 36 pending events with 24 seconds of lag.",
      },
      {
        time: "10:09:00",
        state: "Degraded",
        text: "A synthetic backlog accumulated while the worker was unavailable.",
      },
      {
        time: "10:03:00",
        state: "Healthy",
        text: "Earlier mock event publication was within the illustrative lag threshold.",
      },
    ],
  },
  {
    id: "SVC-WORKER",
    name: "Event worker",
    purpose: "Deduplicated processing of published events",
    member: "TEST_B",
    owner: "Messaging Operations",
    state: "Unavailable",
    observed: "10:14:55",
    version: "worker-demo-0.6",
    mode: "Read-only observation",
    latest: metric(null, null, null, null, 32, 48),
    note: "The latest synthetic probe explicitly reports an unavailable worker. This is distinct from missing telemetry.",
    next: "Inspect worker recovery evidence and bounded event processing. Payment replay is unavailable.",
    dependencies: ["SVC-DATABASE"],
    history: [
      {
        time: "10:14:55",
        state: "Unavailable",
        text: "The stored mock probe reports an unavailable worker.",
      },
      {
        time: "10:09:00",
        state: "Unavailable",
        text: "Synthetic worker processing stopped; the event backlog remained visible.",
      },
      { time: "10:03:00", state: "Healthy", text: "Earlier worker probes completed." },
    ],
  },
  {
    id: "SVC-ALERTS",
    name: "Alert delivery",
    purpose: "Delivery and acknowledgement coverage for committed alerts",
    member: "Shared infrastructure",
    owner: "Fraud Operations",
    state: "No telemetry",
    observed: "10:10:00",
    version: "Not supplied",
    mode: "Read-only observation",
    latest: metric(null, null, null, null, null, null),
    note: "No current delivery observation is available. The last known sample is five minutes old; service failure cannot be inferred.",
    next: "Restore observation coverage before assigning a service-health conclusion.",
    dependencies: ["SVC-OUTBOX"],
    history: [
      {
        time: "10:10:00",
        state: "No telemetry",
        text: "The mock observation stream has no newer sample. Delivery success and failure are unknown.",
      },
    ],
  },
  {
    id: "SVC-RECON",
    name: "Reconciliation worker",
    purpose: "Follow-up of unresolved forwarded outcomes",
    member: "TEST_A",
    owner: "Switch Operations",
    state: "Healthy",
    observed: "10:14:50",
    version: "recon-demo-0.4",
    mode: "Read-only observation",
    latest: metric(null, null, null, 0, 10, 1),
    note: "The mock worker is responding while one illustrative follow-up item remains pending.",
    next: "Review unresolved financial outcomes through the separate reconciliation workspace.",
    dependencies: ["SVC-CORE", "SVC-DATABASE"],
    history: [
      {
        time: "10:14:50",
        state: "Healthy",
        text: "The worker probe completed. One illustrative follow-up item remains pending.",
      },
      {
        time: "10:06:00",
        state: "Healthy",
        text: "Synthetic reconciliation observation remained available.",
      },
    ],
  },
];
export const healthDrills = [
  { name: "Core timeout", service: "SVC-CORE" },
  { name: "Stale features", service: "SVC-FEATURES" },
  { name: "Unavailable worker", service: "SVC-WORKER" },
  { name: "Missing telemetry", service: "SVC-ALERTS" },
];
export const healthTone = (state: string) =>
  state === "Healthy"
    ? "success"
    : state === "Degraded"
      ? "warning"
      : state === "Unavailable"
        ? "error"
        : "neutral";
export const healthIcon = (state: string) =>
  state === "Healthy"
    ? "check"
    : state === "Degraded"
      ? "clock"
      : state === "Unavailable"
        ? "ban"
        : "minus";
export const healthValue = (value: number | null, unit = "") =>
  value === null
    ? "Unavailable"
    : `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`;
export function healthAge(time: string) {
  const [h, m, s] = time.split(":").map(Number);
  const age = 10 * 3600 + 15 * 60 - (h * 3600 + m * 60 + s);
  return age >= 60 ? `${Math.floor(age / 60)} min` : `${age} s`;
}
export const inHealthScope = (service: HealthService, scope: string) =>
  scope === "All permitted members" ||
  service.member === "Shared infrastructure" ||
  service.member === scope;
const rank: Record<HealthState, number> = {
  Unavailable: 0,
  Degraded: 1,
  "No telemetry": 2,
  Healthy: 3,
};
export const healthRank = (service: HealthService) => rank[service.state];
// Independent illustrative telemetry: these are not aggregates of the six Transactions fixtures.
const rates: Record<string, number[]> = {
  TEST_A: [82, 89, 95, 104, 119, 112],
  TEST_B: [48, 53, 61, 69, 78, 72],
};
const latencies: Record<string, number[]> = {
  "All permitted members": [45, 48, 53, 58, 74, 68],
  TEST_A: [48, 52, 58, 64, 80, 72],
  TEST_B: [32, 35, 37, 40, 47, 43],
};
const tails: Record<string, number[]> = {
  "All permitted members": [99, 105, 116, 132, 161, 148],
  TEST_A: [109, 120, 128, 141, 179, 165],
  TEST_B: [70, 75, 80, 91, 109, 98],
};
export function healthTrend(scope: string, range: string): HealthSample[] {
  return healthTimes
    .map((time, i) => ({
      time,
      tps:
        scope === "All permitted members"
          ? rates.TEST_A[i] + rates.TEST_B[i]
          : (rates[scope]?.[i] ?? null),
      p95: latencies[scope]?.[i] ?? null,
      p99: tails[scope]?.[i] ?? null,
      error:
        scope === "TEST_A"
          ? [0.12, 0.16, 0.22, 0.31, 0.68, 0.6][i]
          : scope === "TEST_B"
            ? [0.04, 0.05, 0.08, 0.12, 0.18, 0.14][i]
            : [0.09, 0.12, 0.17, 0.24, 0.48, 0.42][i],
      lag: scope === "TEST_A" ? [3, 4, 5, 6, 12, 10][i] : [2, 3, 5, 13, 28, 32][i],
      pending: null,
    }))
    .slice(range === "6 minutes" ? -3 : 0);
}
export function serviceTrend(service: HealthService, range: string): HealthSample[] {
  const scale = [0.72, 0.8, 0.87, 1.05, 1.12, 1];
  return healthTimes
    .map((time, i) => {
      const sample = { time } as HealthSample;
      for (const key of ["tps", "p95", "p99", "error", "lag", "pending"] as const) {
        const value = service.latest[key];
        sample[key] =
          value === null ? null : Number((value * scale[i]).toFixed(key === "error" ? 2 : 0));
      }
      return sample;
    })
    .slice(range === "6 minutes" ? -3 : 0);
}
export const initialHealthFilters = {
  tab: "Service health",
  state: "All states",
  sort: "attention",
  range: "15 minutes",
};
export type HealthFilters = typeof initialHealthFilters;
export const rolloutChecks = [
  {
    title: "Member scope and expiry",
    state: "Missing",
    text: "No production member scope or expiry has been approved.",
  },
  {
    title: "Independent approval",
    state: "Missing",
    text: "No independent activation approval is attached to this mock candidate.",
  },
  {
    title: "Shadow validation",
    state: "Incomplete",
    text: "The illustrative shadow sample is insufficient for production readiness.",
  },
  {
    title: "Rollback rehearsal",
    state: "Incomplete",
    text: "The stop criteria and recovery rehearsal require separate evidence.",
  },
  {
    title: "Runtime observation",
    state: "Mock only",
    text: "Synthetic service probes cannot establish production health.",
  },
];
