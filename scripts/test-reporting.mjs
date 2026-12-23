import assert from "node:assert/strict";
import {
  aggregateReporting,
  canReadReportingSnapshot,
  knownOutcomeRate,
  outstandingReversals,
  reportingAllBanks,
  reportingBounds,
  reportingBuckets,
  reportingByDay,
  reportingByRoute,
  reportingDays,
  reportingMeasures,
  reportingSnapshots,
  reportingSnapshotCriteria,
  selectReportingBuckets,
  validReportingRange,
} from "../src/reporting-data.ts";
const admin = { allowed: true, bank: reportingAllBanks };
const own = { allowed: true, bank: "TEST_A" };
const criteria = {
  from: "2026-12-11",
  to: "2026-12-17",
  bank: reportingAllBanks,
  direction: "All directions",
};
assert.equal(reportingBuckets.length, 180);
assert.equal(new Set(reportingBuckets.map((row) => `${row.day}:${row.from}:${row.to}`)).size, 180);
for (const row of reportingBuckets) {
  assert.notEqual(row.from, row.to);
  for (const key of reportingMeasures)
    assert.ok(Number.isSafeInteger(row[key]) && row[key] >= 0, key);
  assert.equal(row.allow + row.monitor + row.block, row.requests);
  assert.equal(row.success + row.failed + row.pending + row.unknown + row.block, row.requests);
  assert.equal(
    row.reversalCompleted + row.reversalPending + row.reversalFailed,
    row.reversalRequired,
  );
  assert.ok(row.reversalRequired <= row.failed);
  assert.ok(row.successfulValue <= row.requestedValue);
}
const rows = selectReportingBuckets(admin, criteria);
assert.equal(rows.length, 42);
const totals = aggregateReporting(rows);
assert.deepEqual(aggregateReporting(reportingByDay(rows)), totals);
assert.deepEqual(aggregateReporting(reportingByRoute(rows)), totals);
assert.equal(knownOutcomeRate(totals), (totals.success / (totals.success + totals.failed)) * 100);
assert.equal(outstandingReversals(totals) + totals.reversalCompleted, totals.reversalRequired);
const ownRows = selectReportingBuckets(own, { ...criteria, bank: "TEST_A" });
assert.equal(ownRows.length, 28);
assert.ok(ownRows.every((row) => row.from === "TEST_A" || row.to === "TEST_A"));
const incoming = selectReportingBuckets(own, {
  ...criteria,
  bank: "TEST_A",
  direction: "Incoming",
});
const outgoing = selectReportingBuckets(own, {
  ...criteria,
  bank: "TEST_A",
  direction: "Outgoing",
});
assert.equal(incoming.length, 14);
assert.equal(outgoing.length, 14);
assert.deepEqual(aggregateReporting([...incoming, ...outgoing]), aggregateReporting(ownRows));
assert.ok(incoming.every((row) => row.to === "TEST_A"));
assert.ok(outgoing.every((row) => row.from === "TEST_A"));
// Selecting another bank can never bypass the hard member/global scope.
assert.ok(
  selectReportingBuckets(own, { ...criteria, bank: "TEST_B" }).every(
    (row) => row.from === "TEST_A" || row.to === "TEST_A",
  ),
);
assert.equal(selectReportingBuckets({ ...admin, allowed: false }, criteria).length, 0);
assert.equal(selectReportingBuckets(admin, { ...criteria, from: "2026-12-18" }).length, 0);
assert.equal(validReportingRange({ from: "2026-02-30", to: "2026-12-17" }), false);
assert.equal(validReportingRange({ from: "", to: "2026-12-17" }), false);
assert.equal(
  selectReportingBuckets(admin, {
    ...reportingBounds,
    bank: reportingAllBanks,
    direction: "All directions",
  }).length,
  180,
);
const zero = reportingBuckets.find(
  (row) => row.from === "TEST_C" && row.to === "TEST_B" && row.day === reportingDays[6],
);
assert.equal(zero.requests, 0);
assert.equal(knownOutcomeRate(zero), null);
for (const report of reportingSnapshots) {
  assert.equal(canReadReportingSnapshot(report, admin), true);
  assert.equal(canReadReportingSnapshot(report, own), report.bank === "TEST_A");
  assert.equal(canReadReportingSnapshot(report, { ...own, allowed: false }), false);
  if (report.status === "Ready")
    assert.ok(selectReportingBuckets(admin, reportingSnapshotCriteria(report)).length > 0);
}
console.log(
  "Reporting checks passed: totals, money, outcome denominators, cross-bank counting, member scope, archived snapshots and empty periods.",
);
