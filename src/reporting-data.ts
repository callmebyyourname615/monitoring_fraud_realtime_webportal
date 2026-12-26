import type { Request } from "./demo-data";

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
export function filterReportingBuckets(
  source: readonly ReportingBucket[],
  access: ReportingAccess,
  criteria: ReportingCriteria,
) {
  if (!access.allowed || !validReportingRange(criteria)) return [];
  return source.filter((row) => {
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
export function selectReportingBuckets(access: ReportingAccess, criteria: ReportingCriteria) {
  return filterReportingBuckets(reportingBuckets, access, criteria);
}
export function reportingByDay(rows: ReportingBucket[]) {
  return [...new Set(rows.map((row) => row.day))].sort().map((day) => ({
    day,
    ...aggregateReporting(rows.filter((row) => row.day === day)),
  }));
}
export function reportingByRoute(rows: ReportingBucket[]) {
  const seen = new Set<string>();
  const ordered: [string, string][] = [];
  for (const [from, to] of pairs) {
    if (rows.some((bucket) => bucket.from === from && bucket.to === to)) {
      const k = `${from}->${to}`;
      seen.add(k);
      ordered.push([from, to]);
    }
  }
  const extra: [string, string][] = [];
  for (const row of rows) {
    const k = `${row.from}->${row.to}`;
    if (!seen.has(k)) {
      seen.add(k);
      extra.push([row.from, row.to]);
    }
  }
  const combined = [...ordered, ...extra].map(([from, to]) => ({
    from,
    to,
    ...aggregateReporting(rows.filter((row) => row.from === from && row.to === to)),
  }));
  return extra.length > 0 ? combined.sort((a, b) => b.requests - a.requests) : combined;
}
export function todayIctDate(): string {
  return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
}
export function shiftIsoDate(day: string, deltaDays: number): string {
  const dt = new Date(`${day}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}
export function buildLiveReportingBuckets(transactions: readonly Request[]): ReportingBucket[] {
  const today = todayIctDate();
  const byKey = new Map<string, ReportingBucket>();
  for (const tx of transactions) {
    const from = (tx.member || "").trim();
    const to = (tx.toMember || "").trim();
    if (!from || !to || from.toUpperCase() === to.toUpperCase()) continue;
    const rawDay = (tx.recordedDate || "").slice(0, 10);
    const day = /^\d{4}-\d{2}-\d{2}$/.test(rawDay) ? rawDay : today;
    const key = `${day}|${from}|${to}`;
    let bucket = byKey.get(key);
    if (!bucket) {
      bucket = { day, from, to, ...emptyReportingTotals() };
      byKey.set(key, bucket);
    }
    const amt = Math.max(0, Math.round(Number(tx.amount || 0)));
    bucket.requests += 1;
    bucket.requestedValue += amt;
    if (tx.riskLevel === "High" || tx.action === "MONITOR") {
      bucket.monitor += 1;
    } else {
      bucket.allow += 1;
    }
    const outcome = (tx.outcome || "").toUpperCase();
    const rawRes = (tx.sourceResultRaw || "").toUpperCase();
    const isReversal = rawRes.includes("REVERS") || rawRes.includes("REVERT");
    if (outcome === "SUCCESS") {
      bucket.success += 1;
      bucket.successfulValue += amt;
    } else if (outcome === "FAILED") {
      bucket.failed += 1;
      if (isReversal) {
        bucket.reversalRequired += 1;
        bucket.reversalPending += 1;
      }
    } else if (outcome === "PENDING") {
      bucket.pending += 1;
    } else {
      bucket.unknown += 1;
    }
  }
  return [...byKey.values()].sort(
    (a, b) => a.day.localeCompare(b.day) || b.requests - a.requests,
  );
}
export function buildLiveReportingSnapshots(
  liveBuckets: readonly ReportingBucket[],
  maxDate: string,
): ReportingSnapshot[] {
  if (!liveBuckets.length) return [];
  const days = [...new Set(liveBuckets.map((b) => b.day))].sort();
  const latestDay = days[days.length - 1] ?? maxDate;
  const minDay = days[0] ?? latestDay;
  const weekFrom = shiftIsoDate(latestDay, -6) < minDay ? minDay : shiftIsoDate(latestDay, -6);
  const stamp = latestDay.replaceAll("-", "");
  const nowTime = new Date(Date.now() + 7 * 3600_000).toISOString().slice(11, 16);
  const generatedLabel = `${reportingDate(latestDay)} · ${nowTime} ICT`;
  const out: ReportingSnapshot[] = [
    {
      id: ["RPT", stamp, "ALL", "LIVE"].join("-"),
      type: "Daily summary",
      status: "Ready",
      bank: reportingAllBanks,
      from: latestDay,
      to: latestDay,
      generated: generatedLabel,
    },
    {
      id: ["RPT", stamp, "7D", "ALL"].join("-"),
      type: "Weekly summary",
      status: "Ready",
      bank: reportingAllBanks,
      from: weekFrom,
      to: latestDay,
      generated: generatedLabel,
    },
  ];
  const bankCounts = new Map<string, number>();
  for (const b of liveBuckets) {
    bankCounts.set(b.from, (bankCounts.get(b.from) ?? 0) + b.requests);
    bankCounts.set(b.to, (bankCounts.get(b.to) ?? 0) + b.requests);
  }
  const topBanks = [...bankCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([code]) => code);
  for (const code of topBanks) {
    out.push({
      id: ["RPT", stamp, code.replace(/[^A-Za-z0-9]/g, "").toUpperCase()].join("-"),
      type: "Daily summary",
      status: "Ready",
      bank: code,
      from: minDay,
      to: latestDay,
      generated: generatedLabel,
    });
  }
  return out;
}
function csvCell(v: string | number): string {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
export function buildReportingCsv(
  criteria: ReportingCriteria,
  rows: ReportingBucket[],
): string {
  const total = aggregateReporting(rows);
  const routes = reportingByRoute(rows);
  const days = reportingByDay(rows);
  const lines: string[] = [
    ["LAPNet LMPS Secure - Reports & Analytics Export"].map(csvCell).join(","),
    ["Period", `${criteria.from} to ${criteria.to}`, "Member Scope", criteria.bank, "Direction", criteria.direction]
      .map(csvCell)
      .join(","),
    [
      "Total Requests",
      total.requests,
      "Total Value (LAK)",
      total.requestedValue,
      "Successful",
      total.success,
      "Failed",
      total.failed,
      "High-Risk Monitored",
      total.monitor,
      "Success Rate (%)",
      knownOutcomeRate(total) === null ? "N/A" : knownOutcomeRate(total)!.toFixed(2),
    ]
      .map(csvCell)
      .join(","),
    "",
    [
      "Section",
      "From Bank",
      "To Bank",
      "Requests",
      "Requested Value (LAK)",
      "Successful",
      "Successful Value (LAK)",
      "Failed",
      "Pending",
      "Unknown",
      "High-Risk Monitored",
      "Outstanding Reversals",
      "Success Rate (%)",
    ]
      .map(csvCell)
      .join(","),
  ];
  for (const r of routes) {
    const rate = knownOutcomeRate(r);
    lines.push(
      [
        "Bank Route",
        r.from,
        r.to,
        r.requests,
        r.requestedValue,
        r.success,
        r.successfulValue,
        r.failed,
        r.pending,
        r.unknown,
        r.monitor,
        outstandingReversals(r),
        rate === null ? "N/A" : rate.toFixed(2),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  lines.push(
    "",
    [
      "Section",
      "Date",
      "Requests",
      "Requested Value (LAK)",
      "Successful",
      "Successful Value (LAK)",
      "Failed",
      "Pending",
      "Unknown",
      "High-Risk Monitored",
      "Outstanding Reversals",
    ]
      .map(csvCell)
      .join(","),
  );
  for (const d of days) {
    lines.push(
      [
        "Daily",
        d.day,
        d.requests,
        d.requestedValue,
        d.success,
        d.successfulValue,
        d.failed,
        d.pending,
        d.unknown,
        d.monitor,
        outstandingReversals(d),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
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
