import { canSee, type Person } from "./demo-data";
import { liveBanks } from "./bank-logo";
import { permittedReversals, reversalOpen } from "./reversal-data";
export type BankConnection = "Online" | "Degraded" | "Offline" | "No telemetry";
export type BankSample = {
  time: string;
  tps: number | null;
  success: number | null;
  failed: number | null;
  pending: number | null;
  unknown: number | null;
};
export type MonitoredBank = {
  id: string;
  connection: BankConnection;
  observed: string;
  lastProbe: string;
  lastKnown: BankConnection;
  note: string;
  samples: BankSample[];
  history: { at: string; title: string; text: string }[];
};
const sample = (
  time: string,
  tps: number | null,
  success: number | null,
  failed: number | null,
  pending: number | null,
  unknown: number | null,
): BankSample => ({ time, tps, success, failed, pending, unknown });
export const monitoredBanks: MonitoredBank[] = [
  {
    id: "TEST_A",
    connection: "Online",
    observed: "10:14:58",
    lastProbe: "10:14:58",
    lastKnown: "Online",
    note: "The latest synthetic connection probe received a response. Connection availability does not confirm financial outcomes.",
    samples: [
      sample("10:00", 68, null, null, null, null),
      sample("10:03", 70, 12000, 100, 10, 1),
      sample("10:06", 75, 12850, 110, 12, 2),
      sample("10:09", 78, 13400, 120, 14, 2),
      sample("10:12", 82, 14100, 130, 16, 3),
      sample("10:15", 84, 14400, 140, 18, 5),
    ],
    history: [
      {
        at: "10:14:58 ICT",
        title: "Connection responding",
        text: "The latest synthetic connection observation is available.",
      },
      {
        at: "10:06:00 ICT",
        title: "Observation recovered",
        text: "An earlier illustrative response delay cleared. Financial outcomes remain separate.",
      },
      {
        at: "10:03:00 ICT",
        title: "Degraded observation",
        text: "An earlier synthetic probe reported a delayed response.",
      },
    ],
  },
  {
    id: "TEST_B",
    connection: "Offline",
    observed: "10:14:59",
    lastProbe: "10:14:59",
    lastKnown: "Offline",
    note: "An explicit synthetic probe reports an offline connection. Earlier successful payments remain successful in their recorded evidence.",
    samples: [
      sample("10:00", 49, null, null, null, null),
      sample("10:03", 48, 8000, 80, 10, 1),
      sample("10:06", 45, 7600, 100, 15, 2),
      sample("10:09", 33, 5100, 180, 20, 3),
      sample("10:12", 12, 1600, 200, 30, 5),
      sample("10:15", 0, 0, 0, 35, 7),
    ],
    history: [
      {
        at: "10:14:59 ICT",
        title: "Offline probe observed",
        text: "An explicit synthetic connection failure is represented. No payment is automatically marked failed.",
      },
      {
        at: "10:12:00 ICT",
        title: "Degraded observation",
        text: "Synthetic connection responses slowed before the offline probe.",
      },
      {
        at: "10:03:00 ICT",
        title: "Connection responding",
        text: "Earlier synthetic probes received a response.",
      },
    ],
  },
  {
    id: "TEST_C",
    connection: "No telemetry",
    observed: "10:10:00",
    lastProbe: "10:09:00",
    lastKnown: "Offline",
    note: "No current connection observation is available. An earlier offline probe is historical evidence, not the current connection state.",
    samples: [
      sample("10:00", 25, null, null, null, null),
      sample("10:03", 22, 3900, 40, 5, 1),
      sample("10:06", 19, 3400, 60, 8, 2),
      sample("10:09", 0, 1200, 100, 12, 3),
      sample("10:12", null, null, null, null, null),
      sample("10:15", null, null, null, null, null),
    ],
    history: [
      {
        at: "10:15:00 ICT",
        title: "Current observation missing",
        text: "No fresh sample establishes the current connection state. Missing counters are not zero.",
      },
      {
        at: "10:10:00 ICT",
        title: "Last telemetry received",
        text: "The last known synthetic telemetry packet remains available as historical evidence.",
      },
      {
        at: "10:09:00 ICT",
        title: "Historical offline probe",
        text: "This earlier failed probe is retained separately from the current missing-observation state.",
      },
    ],
  },
];
export function permittedBanks(person: Person, bank: string) {
  if (!canSee(person, "Member Bank Monitoring")) return [];
  return monitoredBanks.filter(
    (r) =>
      (person.id !== "MB-03" || r.id === "TEST_A") &&
      (bank === "All permitted members" || r.id === bank),
  );
}
export const bankName = (bank: MonitoredBank) => liveBanks[bank.id]?.name ?? bank.id;
export const bankTone = (state: BankConnection) =>
  state === "Online"
    ? "success"
    : state === "Degraded"
      ? "warning"
      : state === "Offline"
        ? "error"
        : "neutral";
export const bankIcon = (state: BankConnection) =>
  state === "Online"
    ? "check"
    : state === "Degraded"
      ? "clock"
      : state === "Offline"
        ? "ban"
        : "info";
export const bankRank = (bank: MonitoredBank) =>
  ["Offline", "Degraded", "No telemetry", "Online"].indexOf(bank.connection);
export const bankSampleAge = (time: string) => {
  const [h, m, s] = time.split(":").map(Number),
    seconds = 10 * 3600 + 15 * 60 - (h * 3600 + m * 60 + s);
  return seconds >= 60 ? `${Math.floor(seconds / 60)} min` : `${seconds} s`;
};
export const bankSamples = (bank: MonitoredBank, range: string) =>
  bank.samples.slice(range === "6 minutes" ? -3 : 0);
export const sampleSuccessRate = (s: BankSample) =>
  s.success === null || s.failed === null || s.success + s.failed === 0
    ? null
    : (s.success / (s.success + s.failed)) * 100;
export function bankWindow(bank: MonitoredBank, range: string) {
  const buckets =
    bank.samples.length <= 1 ? bank.samples : bank.samples.slice(range === "6 minutes" ? -2 : 1);
  const complete =
    buckets.length > 0 &&
    buckets.every((s) =>
      ["success", "failed", "pending", "unknown"].every((key) => s[key as keyof BankSample] !== null),
    );
  if (!complete)
    return {
      success: null,
      failed: null,
      pending: null,
      unknown: null,
      known: null,
      total: null,
      rate: null,
    };
  const sum = (key: "success" | "failed" | "pending" | "unknown") =>
    buckets.reduce((value, s) => value + (s[key] ?? 0), 0);
  const success = sum("success"),
    failed = sum("failed"),
    pending = sum("pending"),
    unknown = sum("unknown"),
    known = success + failed,
    total = known + pending + unknown;
  return {
    success,
    failed,
    pending,
    unknown,
    known,
    total,
    rate: known ? (success / known) * 100 : null,
  };
}
export const currentBankTps = (bank: MonitoredBank) =>
  bank.samples[bank.samples.length - 1]?.tps ?? null;
export const bankValue = (value: number | null, suffix = "") =>
  value === null
    ? "Unavailable"
    : `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}${suffix}`;
export const bankReversals = (person: Person, bank: MonitoredBank) =>
  permittedReversals(person, bank.id).filter(reversalOpen);
export const initialBankFilters = {
  bank: "All permitted members",
  connection: "All states",
  sort: "attention",
  range: "15 minutes",
};
export type BankFilters = typeof initialBankFilters;
