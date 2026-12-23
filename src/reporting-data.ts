export const reportingBounds = { from: "2026-11-18", to: "2026-12-17" };
export const reportingAllBanks = "All permitted members";
export type ReportingFilters = {
  from: string;
  to: string;
  bank: string;
  direction: string;
  tab: string;
  status: string;
  type: string;
  sort: string;
};
export const initialReportingFilters: ReportingFilters = {
  from: "2026-12-11",
  to: reportingBounds.to,
  bank: reportingAllBanks,
  direction: "All directions",
  tab: "Analytics",
  status: "All states",
  type: "All report types",
  sort: "newest",
};
export const reportingMeasures = [
  "requests",
  "requestedValue",
  "success",
  "successfulValue",
  "failed",
  "pending",
  "unknown",
  "allow",
  "monitor",
  "block",
  "reversalRequired",
  "reversalCompleted",
  "reversalFailed",
  "reversalPending",
  "reversedValue",
] as const;
export type ReportingMeasure = (typeof reportingMeasures)[number];
export type ReportingTotals = Record<ReportingMeasure, number>;
export type ReportingBucket = ReportingTotals & { day: string; from: string; to: string };
export type ReportingCriteria = Pick<ReportingFilters, "from" | "to" | "bank" | "direction">;
export type ReportingAccess = { allowed: boolean; bank: string };
export const emptyReportingTotals = (): ReportingTotals =>
  Object.fromEntries(reportingMeasures.map((key) => [key, 0])) as ReportingTotals;
export const reportingDays = Array.from({ length: 30 }, (_, index) =>
  new Date(Date.UTC(2026, 10, 18 + index)).toISOString().slice(0, 10),
);
const pairs = [
  ["TEST_A", "TEST_B"],
  ["TEST_B", "TEST_A"],
  ["TEST_A", "TEST_C"],
  ["TEST_C", "TEST_A"],
  ["TEST_B", "TEST_C"],
  ["TEST_C", "TEST_B"],
];
// Independent, deterministic aggregate fixture. This does not reuse the live-style feed.
export const reportingBuckets: ReportingBucket[] = reportingDays.flatMap((day, index) =>
  pairs.map(([from, to], route) => {
    const requests =
      route === 5 && index === 6
        ? 0
        : 540 + route * 83 + index * 17 + [0, 90, 45, 120, 70, -35, -65][index % 7];
    const averageValue = 260000 + route * 75000 + (index % 5) * 12000;
    const block = Math.floor(requests * (0.012 + (route % 3) * 0.006));
    const monitor = Math.floor(requests * (0.035 + (index % 4) * 0.004));
    const forwarded = requests - block;
    const failed = Math.floor(forwarded * (0.014 + (route % 3) * 0.009));
    const pending = Math.floor(forwarded * (index === 29 ? 0.008 : 0.001));
    const unknown = Math.floor(forwarded * (route === 2 ? 0.012 : 0.003));
    const success = forwarded - failed - pending - unknown;
    const reversalRequired = Math.floor(failed * 0.55);
    const reversalCompleted = Math.floor(reversalRequired * (index < 27 ? 0.9 : 0.65));
    const reversalFailed = Math.floor(reversalRequired * 0.1);
    return {
      day,
      from,
      to,
      requests,
      requestedValue: requests * averageValue,
      allow: requests - block - monitor,
      monitor,
      block,
      success,
      successfulValue: success * averageValue,
      failed,
      pending,
      unknown,
      reversalRequired,
      reversalCompleted,
      reversalFailed,
      reversalPending: reversalRequired - reversalCompleted - reversalFailed,
      reversedValue: reversalCompleted * averageValue,
    };
  }),
);
export function aggregateReporting(rows: readonly ReportingTotals[]): ReportingTotals {
  return rows.reduce((total, row) => {
    for (const key of reportingMeasures) total[key] += row[key];
    return total;
  }, emptyReportingTotals());
}
export const knownOutcomeRate = (totals: ReportingTotals) =>
  totals.success + totals.failed ? (totals.success / (totals.success + totals.failed)) * 100 : null;
export const outstandingReversals = (totals: ReportingTotals) =>
  totals.reversalPending + totals.reversalFailed;
export function validReportingRange(criteria: Pick<ReportingCriteria, "from" | "to">) {
  return (
    [criteria.from, criteria.to].every(
      (value) =>
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(value)) &&
        new Date(value).toISOString().slice(0, 10) === value,
    ) && criteria.from <= criteria.to
  );
}
export function selectReportingBuckets(access: ReportingAccess, criteria: ReportingCriteria) {
  if (!access.allowed || !validReportingRange(criteria)) return [];
  return reportingBuckets.filter((row) => {
    const permitted =
      access.bank === reportingAllBanks || row.from === access.bank || row.to === access.bank;
    const inBank =
      criteria.bank === reportingAllBanks || row.from === criteria.bank || row.to === criteria.bank;
    const direction =
      criteria.bank === reportingAllBanks ||
      criteria.direction === "All directions" ||
      (criteria.direction === "Incoming" ? row.to === criteria.bank : row.from === criteria.bank);
    return permitted && inBank && direction && row.day >= criteria.from && row.day <= criteria.to;
  });
}
export function reportingByDay(rows: ReportingBucket[]) {
  return [...new Set(rows.map((row) => row.day))].sort().map((day) => ({
    day,
    ...aggregateReporting(rows.filter((row) => row.day === day)),
  }));
}
export function reportingByRoute(rows: ReportingBucket[]) {
  return pairs
    .map(([from, to]) => ({
      from,
      to,
      ...aggregateReporting(rows.filter((row) => row.from === from && row.to === to)),
    }))
    .filter((row) => rows.some((bucket) => bucket.from === row.from && bucket.to === row.to));
}
export type ReportingSnapshot = {
  id: string;
  type: "Daily summary" | "Weekly summary" | "30-day summary";
  status: "Ready" | "Processing" | "Failed";
  bank: string;
  from: string;
  to: string;
  generated: string | null;
  failure?: string;
};
export const reportingSnapshots: ReportingSnapshot[] = [
  {
    id: "RPT-20261217-ALL-01",
    type: "Weekly summary",
    status: "Ready",
    bank: reportingAllBanks,
    from: "2026-12-11",
    to: "2026-12-17",
    generated: "18 Dec 2026 · 08:10 ICT",
  },
  {
    id: "RPT-20261217-A-01",
    type: "Weekly summary",
    status: "Ready",
    bank: "TEST_A",
    from: "2026-12-11",
    to: "2026-12-17",
    generated: "18 Dec 2026 · 08:08 ICT",
  },
  {
    id: "RPT-20261217-B-01",
    type: "Daily summary",
    status: "Ready",
    bank: "TEST_B",
    from: "2026-12-17",
    to: "2026-12-17",
    generated: "18 Dec 2026 · 08:06 ICT",
  },
  {
    id: "RPT-20261217-C-01",
    type: "30-day summary",
    status: "Ready",
    bank: "TEST_C",
    from: "2026-11-18",
    to: "2026-12-17",
    generated: "18 Dec 2026 · 08:04 ICT",
  },
  {
    id: "RPT-20261216-ALL-01",
    type: "Daily summary",
    status: "Ready",
    bank: reportingAllBanks,
    from: "2026-12-16",
    to: "2026-12-16",
    generated: "17 Dec 2026 · 08:10 ICT",
  },
  {
    id: "RPT-20261217-ALL-02",
    type: "Daily summary",
    status: "Processing",
    bank: reportingAllBanks,
    from: "2026-12-17",
    to: "2026-12-17",
    generated: null,
  },
  {
    id: "RPT-20261217-A-02",
    type: "Daily summary",
    status: "Failed",
    bank: "TEST_A",
    from: "2026-12-17",
    to: "2026-12-17",
    generated: null,
    failure: "Report worker unavailable.",
  },
  {
    id: "RPT-20261210-A-01",
    type: "Weekly summary",
    status: "Ready",
    bank: "TEST_A",
    from: "2026-12-04",
    to: "2026-12-10",
    generated: "11 Dec 2026 · 08:08 ICT",
  },
  {
    id: "RPT-20261210-ALL-01",
    type: "Weekly summary",
    status: "Ready",
    bank: reportingAllBanks,
    from: "2026-12-04",
    to: "2026-12-10",
    generated: "11 Dec 2026 · 08:10 ICT",
  },
];
export function canReadReportingSnapshot(report: ReportingSnapshot, access: ReportingAccess) {
  return access.allowed && (access.bank === reportingAllBanks || report.bank === access.bank);
}
export function reportingSnapshotCriteria(report: ReportingSnapshot): ReportingCriteria {
  return { from: report.from, to: report.to, bank: report.bank, direction: "All directions" };
}
export const reportingNumber = (value: number) => value.toLocaleString("en-US");
export const reportingPercent = (value: number | null) =>
  value === null ? "—" : `${value.toFixed(2)}%`;
export const reportingDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
