import assert from "node:assert/strict";
import {
  candidateAlertEligible,
  canViewDelivery,
  canOperateDelivery,
  deliveryDecisions,
  nonAlertingDecisions,
  deliveryJobs,
  deliveryDecision,
  deliveryDestination,
  deliveryPreviewAllowed,
  deliverySnapshot,
  deliverySummary,
  deliveryInPeriod,
  scopedDeliveryJobs,
  deliveryAgeSeconds,
} from "../src/delivery-data.ts";
const admin = { actorId: "LA-07", bank: "All permitted members" };
const all = scopedDeliveryJobs(admin);
assert.equal(all.length, 9);
assert.equal(new Set(all.map((job) => job.id)).size, all.length);
assert.equal(new Set(all.map((job) => `${job.decisionId}:${job.destinationId}`)).size, all.length);
assert.equal(new Set(all.map((job) => job.deduplication)).size, all.length);
assert.equal(deliverySummary(all).alerts, 8); // Two destinations share one logical alert.
assert.deepEqual(deliverySummary(all), {
  jobs: 9,
  alerts: 8,
  outstanding: 3,
  retries: 1,
  unknown: 1,
  dead: 1,
  oldest: 300,
});
for (const decision of deliveryDecisions) {
  assert.equal(candidateAlertEligible(decision), true);
  assert.equal(
    decision.reasons.reduce((sum, reason) => sum + reason.points, 0),
    100,
  );
  assert.equal(decision.gateway, "ALLOW");
  assert.equal(decision.enforcement, "Disabled");
  assert.equal(decision.mode, "Alert Only");
}
for (const decision of nonAlertingDecisions) {
  assert.equal(candidateAlertEligible(decision), false);
  assert.equal(
    all.some((job) => job.decisionId === decision.id),
    false,
  );
  assert.equal(decision.alertId, null);
}
for (const candidate of [99, null, 100.01, 101, NaN, Infinity, "100"]) {
  assert.equal(candidateAlertEligible({ ...deliveryDecisions[0], candidate }), false);
}
assert.equal(candidateAlertEligible({ ...deliveryDecisions[0], complete: false }), false);
assert.equal(candidateAlertEligible({ ...deliveryDecisions[0], source: "Request input" }), false);
assert.equal(candidateAlertEligible({ ...deliveryDecisions[0], recordedAt: "" }), false);
for (const job of all) {
  const decision = deliveryDecision(job);
  assert.ok(deliveryDestination(job));
  assert.equal(job.commit, decision.commit);
  assert.ok(Date.parse(job.created) >= Date.parse(decision.recordedAt));
  assert.ok(Date.parse(job.updated) <= Date.parse(deliverySnapshot));
  assert.ok(job.attempts.length <= job.maxAttempts);
  for (const [index, attempt] of job.attempts.entries()) {
    assert.equal(attempt.number, index + 1);
    assert.ok(Date.parse(attempt.started) >= Date.parse(job.created));
    if (attempt.finished) assert.ok(Date.parse(attempt.finished) >= Date.parse(attempt.started));
    if (attempt.providerId) assert.equal(attempt.providerId, job.providerId);
  }
  if (job.nextAttempt) {
    assert.equal(job.status, "Retry scheduled");
    assert.ok(Date.parse(job.nextAttempt) > Date.parse(deliverySnapshot));
  }
  if (job.status === "Provider accepted") assert.equal(job.receipt, null);
  if (job.status === "Delivery confirmed") {
    assert.ok(job.providerId);
    assert.equal(job.receipt.delivered, job.receipt.expected);
  }
  if (job.status === "Partial delivery") assert.ok(job.receipt.delivered < job.receipt.expected);
  if (job.status === "Processing")
    assert.ok(Date.parse(job.leaseUntil) > Date.parse(deliverySnapshot));
  if (job.status === "Unknown") {
    assert.equal(job.nextAttempt, null);
    assert.equal(job.attempts.at(-1).result, "Response lost");
    assert.equal(deliveryPreviewAllowed(job, admin, "retry"), false);
    assert.equal(deliveryPreviewAllowed(job, admin, "check"), true);
    assert.equal(
      deliveryPreviewAllowed({ ...job, status: "Retry scheduled" }, admin, "retry"),
      false,
    );
  }
}
for (const [bank, count] of [
  ["TEST_A", 5],
  ["TEST_B", 2],
  ["TEST_C", 2],
]) {
  const rows = scopedDeliveryJobs({ ...admin, bank });
  assert.equal(rows.length, count);
  assert.ok(rows.every((job) => deliveryDecision(job).bank === bank));
}
assert.equal(scopedDeliveryJobs({ ...admin, bank: "unknown" }).length, 0);
for (const actorId of ["AN-01", "SUP-02", "SR-05", "AU-06", "LA-07"]) {
  assert.equal(canViewDelivery(actorId), true);
  assert.equal(scopedDeliveryJobs({ ...admin, actorId }).length, 9);
}
for (const actorId of ["MB-03", "BA-08", "ML-04", "unknown"]) {
  assert.equal(canViewDelivery(actorId), false);
  assert.equal(scopedDeliveryJobs({ ...admin, actorId }).length, 0);
}
const retry = all.find((job) => job.status === "Retry scheduled");
const dead = all.find((job) => job.status === "Dead letter");
for (const actorId of ["SUP-02", "SR-05", "LA-07"]) {
  assert.equal(canOperateDelivery(actorId), true);
  assert.equal(deliveryPreviewAllowed(retry, { ...admin, actorId }, "retry"), true);
  assert.equal(deliveryPreviewAllowed(dead, { ...admin, actorId }, "retry"), true);
}
for (const actorId of ["AN-01", "AU-06", "MB-03", "BA-08", "ML-04"]) {
  assert.equal(deliveryPreviewAllowed(retry, { ...admin, actorId }, "retry"), false);
}
assert.equal(deliveryPreviewAllowed(retry, { ...admin, bank: "TEST_A" }, "retry"), false);
assert.equal(deliveryPreviewAllowed({ ...retry, id: "missing" }, admin, "retry"), false);
const recent = all.filter((job) => deliveryInPeriod(job, "Last 15 minutes"));
assert.equal(recent.length, 8);
assert.equal(deliverySummary(recent).dead, 0);
assert.equal(deliveryAgeSeconds(dead), 1800);
assert.equal(deliverySummary([]).oldest, null); // Missing oldest age is not fabricated as zero.
const before = JSON.stringify({ deliveryJobs, deliveryDecisions, nonAlertingDecisions });
for (const job of all)
  for (const command of ["retry", "check"]) deliveryPreviewAllowed(job, admin, command);
assert.equal(JSON.stringify({ deliveryJobs, deliveryDecisions, nonAlertingDecisions }), before);
console.log(
  "Delivery checks passed: exact stored-score eligibility, incomplete/client-score exclusion, correlation/deduplication, source-bank scope, roles, receipt certainty, retry guards, snapshot metrics and immutable financial evidence.",
);
