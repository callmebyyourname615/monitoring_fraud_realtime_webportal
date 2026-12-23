import type { Person, Store } from "./demo-data";
export const modelRecords = [
  {
    id: "MOD-DEMO-01",
    name: "Behavioral baseline",
    algorithm: "Statistical baseline",
    member: "TEST_A",
    state: "Metadata only",
    version: "baseline-demo-v1",
    owner: "ML-04",
    updated: "2026-12-17 10:05 ICT",
    purpose: "Compare behavioral deviations with the rules-only baseline.",
    limit:
      "Baseline metadata is illustrative. No evaluated artifact or approved deployment is attached.",
  },
  {
    id: "MOD-DEMO-02",
    name: "Isolation Forest candidate",
    algorithm: "Isolation Forest",
    member: "TEST_B",
    state: "Shadow plan",
    version: "iforest-demo-v1",
    owner: "ML-04",
    updated: "2026-12-17 10:08 ICT",
    purpose: "Plan an anomaly comparison within the approved shadow boundary.",
    limit:
      "An anomaly score does not establish fraud or a calibrated probability. No executed shadow run is represented.",
  },
  {
    id: "MOD-DEMO-03",
    name: "Supervised candidate",
    algorithm: "LightGBM",
    member: "TEST_A",
    state: "Blocked",
    version: "lgbm-demo-v1",
    owner: "ML-04",
    updated: "2026-12-17 10:11 ICT",
    purpose: "Prepare supervised evaluation after usable verified outcomes become available.",
    limit:
      "Training and promotion remain blocked by insufficient verified outcomes, maturity evidence and independent validation.",
  },
];
export type ModelRecord = (typeof modelRecords)[number];
export const modelVerified = (scope: string, store: Store) =>
  scope !== "TEST_B" && store.label === "Verified" ? 1 : 0;
export const canReviewModel = (p: Person) =>
  p.id === "ML-04" || (p.id === "SUP-02" && p.role === "Supervisor");
export const modelChecks = [
  [
    "Verified outcome coverage",
    "Independent reviewed outcomes, class balance and member coverage are insufficient.",
  ],
  [
    "Chronological split",
    "Train → feedback delay → validation → delay → locked test requires a frozen manifest.",
  ],
  [
    "Independent validation",
    "No completed member/segment evaluation or confidence intervals are attached.",
  ],
  [
    "Signed artifact and parity",
    "Artifact digest, runtime parity and feature ordering remain unavailable.",
  ],
  [
    "Scoped activation approval",
    "Member scope, expiry, fallback and independent production approval remain unapproved.",
  ],
];
export const modelMetrics = [
  "Precision / recall",
  "PR-AUC",
  "False blocks per day",
  "Calibration",
  "Confidence intervals",
  "Unseen member coverage",
];
export const initialModelFilters = { tab: "Readiness", state: "All states", sort: "updated" };
