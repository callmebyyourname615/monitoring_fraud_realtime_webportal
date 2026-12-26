import { canSee, type Person } from "./demo-data";
import { liveBanks } from "./bank-logo";
export const latencySnapshot = "17 Dec 2026 · 10:15 ICT";
export const latencySla = {
  p95: 1000,
  p99: 2000,
  timeoutMs: 5000,
  timeoutPercent: 1,
  warningRatio: 0.8,
};
export type LatencyState = "Within SLA" | "Near limit" | "Breached" | "No telemetry" | "No traffic";
export type LatencyBucket = { time: string; responses: number[] | null; timeouts: number | null };
export type LatencyPending = { id: string; received: number };
export type LatencyRoute = {
  id: string;
  from: string;
  to: string;
  observed: string;
  buckets: LatencyBucket[];
  pending: LatencyPending[] | null;
};
export type LatencyException = {
  id: string;
  kind: "Response timeout" | "Pending over SLA";
  received: number;
  elapsedMs: number;
  observed: number;
};
const snapshotSeconds = 10 * 3600 + 15 * 60;
const times = [
  "09:48",
  "09:51",
  "09:54",
  "09:57",
  "10:00",
  "10:03",
  "10:06",
  "10:09",
  "10:12",
  "10:15",
];
const shifts = [0, 30, 10, 45, 20, 40, 50, 70, 90, 110];
function makeRoute(
  from: string,
  to: string,
  base: number,
  factor: number,
  kind: "normal" | "watch" | "slow" | "missing" | "idle",
): LatencyRoute {
  const id = `ROUTE-${from.at(-1)}-${to.at(-1)}`;
  return {
    id,
    from,
    to,
    observed: kind === "missing" ? "10:09:00" : "10:15:00",
    buckets: times.map((time, index) => {
      if (kind === "missing" && index >= 8) return { time, responses: null, timeouts: null };
      const idle = kind === "idle" && index >= 5;
      return {
        time,
        responses: idle
          ? []
          : Array.from({ length: 40 }, (_, rank) =>
              Math.round(base + shifts[index] * factor + rank * 8),
            ),
        timeouts:
          kind === "watch" && index === 9
            ? 1
            : kind === "slow"
              ? [0, 0, 0, 0, 0, 1, 2, 2, 3, 4][index]
              : 0,
      };
    }),
    pending:
      kind === "missing"
        ? null
        : kind === "slow"
          ? [{ id: `${id}-P01`, received: snapshotSeconds - 30 }]
          : id === "ROUTE-A-B"
            ? [{ id: `${id}-P01`, received: snapshotSeconds - 2 }]
            : [],
  };
}
export const latencyRoutes: LatencyRoute[] = [
  makeRoute("TEST_A", "TEST_B", 240, 1, "normal"),
  makeRoute("TEST_B", "TEST_A", 480, 1, "watch"),
  makeRoute("TEST_A", "TEST_C", 880, 2, "slow"),
  makeRoute("TEST_C", "TEST_A", 130, 0.5, "normal"),
  makeRoute("TEST_B", "TEST_C", 330, 1, "missing"),
  makeRoute("TEST_C", "TEST_B", 200, 1, "idle"),
];
export function permittedLatencyRoutes(person: Person) {
  if (!canSee(person, "SLA & Latency Monitoring")) return [];
  return latencyRoutes.filter(
    (route) => person.id !== "MB-03" || route.from === "TEST_A" || route.to === "TEST_A",
  );
}
export const routeName = (route: LatencyRoute) =>
  `${liveBanks[route.from]?.name ?? route.from} → ${liveBanks[route.to]?.name ?? route.to}`;
export const latencyBuckets = (route: LatencyRoute, range: string) =>
  route.buckets.slice(range === "30 minutes" ? 0 : -5);
export const nearestRank = (values: number[], percentile: number): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(percentile * sorted.length) - 1];
};
export function latencyWindow(route: LatencyRoute, range: string) {
  const buckets = latencyBuckets(route, range);
  const complete = buckets.every((bucket) => bucket.responses !== null && bucket.timeouts !== null);
  const responses = complete ? buckets.flatMap((bucket) => bucket.responses!) : [];
  const timeouts = complete ? buckets.reduce((total, bucket) => total + bucket.timeouts!, 0) : null;
  const denominator = timeouts === null ? null : responses.length + timeouts;
  const pending =
    route.pending === null
      ? null
      : route.pending.filter(
          (row) => snapshotSeconds - row.received <= (range === "30 minutes" ? 30 : 15) * 60,
        );
  const overdue =
    pending === null
      ? null
      : pending.filter((row) => (snapshotSeconds - row.received) * 1000 > latencySla.timeoutMs)
          .length;
  const p50 = nearestRank(responses, 0.5),
    p95 = nearestRank(responses, 0.95),
    p99 = nearestRank(responses, 0.99);
  const timeoutRate = denominator ? (timeouts! / denominator) * 100 : null;
  let state: LatencyState;
  if (!complete || pending === null) state = "No telemetry";
  else if (!denominator && !pending.length) state = "No traffic";
  else if (
    (p95 !== null && p95 > latencySla.p95) ||
    (p99 !== null && p99 > latencySla.p99) ||
    (timeoutRate !== null && timeoutRate > latencySla.timeoutPercent) ||
    !!overdue
  )
    state = "Breached";
  else if (
    (p95 !== null && p95 >= latencySla.p95 * latencySla.warningRatio) ||
    (p99 !== null && p99 >= latencySla.p99 * latencySla.warningRatio) ||
    !!timeouts
  )
    state = "Near limit";
  else state = "Within SLA";
  return {
    complete,
    p50,
    p95,
    p99,
    timeouts,
    timeoutRate,
    denominator,
    completed: complete ? responses.length : null,
    pending: pending?.length ?? null,
    overdue,
    state,
  };
}
export function routeExceptions(route: LatencyRoute, range: string): LatencyException[] | null {
  if (!latencyWindow(route, range).complete || route.pending === null) return null;
  const rows: LatencyException[] = [];
  for (const bucket of latencyBuckets(route, range)) {
    const [hours, minutes] = bucket.time.split(":").map(Number),
      end = hours * 3600 + minutes * 60;
    for (let n = 0; n < (bucket.timeouts ?? 0); n++) {
      const received = end - 5 - n * 7;
      rows.push({
        id: `${route.id}-T${bucket.time.replace(":", "")}-${n + 1}`,
        kind: "Response timeout",
        received,
        elapsedMs: latencySla.timeoutMs,
        observed: received + 5,
      });
    }
  }
  for (const row of route.pending) {
    const age = snapshotSeconds - row.received;
    if (age * 1000 > latencySla.timeoutMs && age <= (range === "30 minutes" ? 30 : 15) * 60)
      rows.push({
        ...row,
        kind: "Pending over SLA",
        elapsedMs: age * 1000,
        observed: snapshotSeconds,
      });
  }
  return rows.sort((a, b) => b.observed - a.observed);
}
export const latencyValue = (value: number | null, suffix = "") =>
  value === null
    ? "Unavailable"
    : `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}${suffix}`;
export const latencyTone = (state: LatencyState) =>
  state === "Within SLA"
    ? "success"
    : state === "Near limit"
      ? "warning"
      : state === "Breached"
        ? "error"
        : "neutral";
export const latencyRank = (state: LatencyState) =>
  ["Breached", "No telemetry", "Near limit", "Within SLA", "No traffic"].indexOf(state);
export const latencyTime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
export const initialLatencyFilters = {
  bank: "All permitted members",
  direction: "All directions",
  state: "All states",
  range: "15 minutes",
  sort: "attention",
};
export type LatencyFilters = typeof initialLatencyFilters;
