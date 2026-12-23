import type { Store } from "./demo-data";
export type AuditRecord = {
  id: string;
  original: string;
  at: string;
  actor: string;
  role: string;
  member: string;
  event: string;
  result: string;
  entity: string;
  page?: string;
  target?: string;
  reason: string;
  source: string;
  trace: string;
  before: [string, string][];
  after: [string, string][];
};
const seed = (
  id: string,
  at: string,
  actor: string,
  role: string,
  member: string,
  event: string,
  result: string,
  entity: string,
  page: string,
  target: string,
  reason: string,
  before: [string, string][],
  after: [string, string][],
): AuditRecord => ({
  id,
  original: id,
  at,
  actor,
  role,
  member,
  event,
  result,
  entity,
  page,
  target,
  reason,
  source: "Seeded scenario",
  trace: `TRACE-DEMO-${id.slice(-2)}`,
  before,
  after,
});
export const auditFixtures: AuditRecord[] = [
  seed(
    "MOCK-AUD-01",
    "2026-12-17 10:02 ICT",
    "AN-01",
    "Analyst",
    "TEST_B",
    "Grant proposal prepared",
    "Recorded",
    "GR-MOCK-02",
    "Access",
    "GR-MOCK-02",
    "Illustrative proposal awaiting independent review.",
    [["Review state", "Draft"]],
    [["Review state", "Pending review"]],
  ),
  seed(
    "MOCK-AUD-02",
    "2026-12-17 10:08 ICT",
    "AN-01",
    "Analyst",
    "TEST_B",
    "Label correction proposed",
    "Recorded",
    "LBL-03",
    "Labels",
    "LBL-03",
    "Candidate correction is separate from the effective reviewed outcome.",
    [
      ["Current outcome", "FRAUD"],
      ["Candidate", "—"],
    ],
    [
      ["Current outcome", "FRAUD"],
      ["Candidate", "UNKNOWN"],
    ],
  ),
  seed(
    "MOCK-AUD-03",
    "2026-12-17 10:09 ICT",
    "MB-03",
    "Member bank staff",
    "TEST_A",
    "Restricted workspace request",
    "Denied",
    "Restricted workspace",
    "",
    "",
    "The requested workspace is outside the fictional member role.",
    [["Access decision", "Not evaluated"]],
    [["Access decision", "Denied"]],
  ),
  seed(
    "MOCK-AUD-04",
    "2026-12-17 10:09 ICT",
    "SYSTEM-DEMO",
    "Synthetic observer",
    "TEST_B",
    "Worker observation recorded",
    "Observed",
    "SVC-WORKER",
    "Health & rollout",
    "SVC-WORKER",
    "Stored health observation, not an operator service change.",
    [["Observed state", "Healthy"]],
    [["Observed state", "Service unavailable"]],
  ),
  seed(
    "MOCK-AUD-05",
    "2026-12-17 10:12 ICT",
    "ML-04",
    "ML specialist",
    "TEST_A",
    "Model metadata inspected",
    "Observed",
    "MOD-DEMO-01",
    "Models",
    "MOD-DEMO-01",
    "Read-only model-card inspection with no promotion.",
    [["Production activation", "Not approved"]],
    [["Production activation", "Not approved"]],
  ),
  seed(
    "MOCK-AUD-06",
    "2026-12-16 00:00 ICT",
    "SYSTEM-DEMO",
    "Synthetic observer",
    "TEST_A",
    "Illustrative grant expired",
    "Recorded",
    "GR-MOCK-03",
    "Access",
    "GR-MOCK-03",
    "Expiry in this archived scenario disables the illustrative grant.",
    [["Grant state", "Active"]],
    [["Grant state", "Expired"]],
  ),
];
export function auditRecords(store: Store): AuditRecord[] {
  return [
    ...auditFixtures,
    ...store.audit.map((a) => ({
      id: `LOCAL-${a.id}`,
      original: a.id,
      at: "",
      actor: a.actor,
      role: a.role,
      member: a.member,
      event: a.event,
      result: a.result,
      entity: a.entity,
      reason: a.reason,
      source: "Local session",
      trace: "Not recorded",
      before: [],
      after: [],
    })),
  ];
}
export const initialAuditFilters = { source: "All sources", result: "All results", sort: "newest" };
