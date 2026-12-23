import type { Person, Proposal } from "./demo-data";
export type ApprovalAction = "approve" | "reject" | "return";
export type ApprovalRecord = {
  id: string;
  title: string;
  type: string;
  status: string;
  member: string;
  version: string;
  author: string;
  reviewer: string;
  updated: string;
  expiry: string;
  reason: string;
  changes: [string, string, string][];
  checks: { label: string; value: string; blocking: boolean }[];
  evidence: { id: string; title: string; page?: string; target?: string; note: string }[];
  history: { at: string; actor: string; title: string; text: string }[];
};
const check = (label: string, value: string, blocking = false) => ({ label, value, blocking });
export const approvalFixtures: ApprovalRecord[] = [
  {
    id: "APR-P09",
    title: "Amount-context candidate",
    type: "Policy",
    status: "Pending review",
    member: "TEST_B",
    version: "P-09 r2",
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-17T10:13:00",
    expiry: "2026-12-18T10:10:00",
    reason:
      "Require eligible history and an approved baseline before considering the candidate for activation.",
    changes: [
      ["Policy revision", "Earlier definition not supplied", "P-09 r2"],
      ["Amount ratio", "Not supplied", "≥ 8 ×"],
      ["Window in minutes", "Not supplied", "15"],
      ["Minimum eligible observations", "Not supplied", "20"],
      ["Missing-data behavior", "Not supplied", "Hold candidate from evaluation"],
    ],
    checks: [
      check("Member scope", "TEST_B"),
      check("Frozen revision", "P-09 r2"),
      check("Approved baseline", "Missing", true),
      check("Simulation evidence", "Needs data", true),
    ],
    evidence: [
      {
        id: "P-09",
        title: "Candidate revision",
        page: "Rules & policies",
        target: "P-09",
        note: "Current TEST_B review candidate.",
      },
      {
        id: "SIM-P09",
        title: "Readiness comparison",
        page: "Simulations",
        target: "SIM-P09",
        note: "No approved baseline or completed comparison is supplied.",
      },
    ],
    history: [
      {
        at: "2026-12-17T10:10:00",
        actor: "AN-01",
        title: "Independent review requested",
        text: "Candidate P-09 r2 submitted for separate review.",
      },
      {
        at: "2026-12-17T10:13:00",
        actor: "AN-01",
        title: "Evidence gap recorded",
        text: "The readiness fixture has no completed comparison.",
      },
    ],
  },
  {
    id: "APR-LI03",
    title: "Proposed monitoring entry",
    type: "Watchlist",
    status: "Pending review",
    member: "TEST_A",
    version: "LI-03 r1",
    author: "AN-01",
    reviewer: "Unassigned",
    updated: "2026-12-17T09:45:00",
    expiry: "2026-12-17T18:00:00",
    reason:
      "Review the proposed monitoring period and supporting reference. A watchlist entry grants no blocking authority.",
    changes: [
      ["Account token", "No entry", "X-92"],
      ["Direction scope", "No entry", "Incoming requests"],
      ["Valid from", "Not applicable", "2026-12-18 09:00 ICT"],
      ["Valid until", "Not applicable", "2026-12-31 18:00 ICT"],
      ["Authority", "No blocking authority", "Monitoring only"],
    ],
    checks: [
      check("Member scope", "TEST_A"),
      check("Frozen revision", "LI-03 r1"),
      check("Evidence reference", "EVD-LI-03"),
      check("Proposed validity", "Recorded"),
    ],
    evidence: [
      {
        id: "LI-03",
        title: "Proposed monitoring entry",
        page: "Lists",
        target: "LI-03",
        note: "Pending entry. Its proposer and reviewer remain separate.",
      },
      {
        id: "EVD-LI-03",
        title: "Monitoring rationale",
        note: "Fictional supporting reference only; no external document is attached.",
      },
    ],
    history: [
      {
        at: "2026-12-17T09:45:00",
        actor: "AN-01",
        title: "Monitoring entry proposed",
        text: "The proposed scope, dates and supporting reference were recorded.",
      },
    ],
  },
  {
    id: "APV-P07-DEMO",
    title: "Stored gateway baseline",
    type: "Policy",
    status: "Approved",
    member: "TEST_A",
    version: "P-07 r1",
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-17T09:00:00",
    expiry: "",
    reason: "Preserve the stored baseline and its independent review provenance.",
    changes: [
      ["Baseline reference", "No recorded baseline", "P-07 r1"],
      ["Rule references", "Not supplied", "R003"],
    ],
    checks: [
      check("Member scope", "TEST_A"),
      check("Independent reviewer", "SUP-02"),
      check("Historical approval", "Recorded"),
    ],
    evidence: [
      {
        id: "P-07",
        title: "Approved baseline",
        page: "Rules & policies",
        target: "P-07",
        note: "Historical mock approval. Full executable baseline settings are not supplied.",
      },
    ],
    history: [
      {
        at: "2026-12-16T14:00:00",
        actor: "AN-01",
        title: "Baseline snapshot prepared",
        text: "The stored baseline reference was prepared for independent review.",
      },
      {
        at: "2026-12-17T09:00:00",
        actor: "SUP-02",
        title: "Independent review completed",
        text: "Historical mock approval recorded. No production deployment is represented.",
      },
    ],
  },
  {
    id: "APR-RET-02",
    title: "Archived velocity candidate",
    type: "Policy",
    status: "Returned for revision",
    member: "TEST_A",
    version: "POL-ARCH-02 r2",
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-16T14:00:00",
    expiry: "",
    reason:
      "Return the archived example for missing feature coverage. It is separate from current policy revisions.",
    changes: [
      ["Attempt threshold", "12", "10"],
      ["Window in minutes", "2", "2"],
    ],
    checks: [check("Feature coverage", "Missing", true)],
    evidence: [
      {
        id: "POL-ARCH-02",
        title: "Archived review snapshot",
        note: "Separate fictional scenario. No current policy-library record is linked.",
      },
    ],
    history: [
      {
        at: "2026-12-16T14:00:00",
        actor: "SUP-02",
        title: "Returned for revision",
        text: "The reviewer requested additional feature coverage.",
      },
    ],
  },
  {
    id: "APR-REJ-01",
    title: "Archived restriction request",
    type: "Authorized restriction",
    status: "Rejected",
    member: "TEST_B",
    version: "RESTR-ARCH-01 r1",
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-16T11:00:00",
    expiry: "",
    reason:
      "The archived restriction request lacked an authority reference. No restriction entry was activated.",
    changes: [
      ["Account token", "No entry", "X-95"],
      ["Authority reference", "Not supplied", "Not supplied"],
    ],
    checks: [check("Authority reference", "Missing", true)],
    evidence: [
      {
        id: "RESTR-ARCH-01",
        title: "Archived review snapshot",
        note: "Separate fictional scenario. No active list entry was created.",
      },
    ],
    history: [
      {
        at: "2026-12-16T11:00:00",
        actor: "SUP-02",
        title: "Rejected",
        text: "The authority reference was missing; no enforcement change was made.",
      },
    ],
  },
];
export function approvalRecords(proposals: Proposal[]): ApprovalRecord[] {
  return [
    ...approvalFixtures,
    ...proposals.map((p) => ({
      id: p.id,
      title: p.type,
      type: p.type,
      status:
        p.status === "Submitted"
          ? p.expiry && p.expiry < "2026-12-17"
            ? "Expired"
            : "Pending review"
          : p.status,
      member: p.member,
      version: p.version,
      author: p.author,
      reviewer: p.reviewer ?? "Unassigned",
      updated: "",
      expiry: p.expiry ? `${p.expiry}T23:59:59` : "",
      reason: p.reason,
      changes: [["Submitted version", "Not supplied", p.version]] as [string, string, string][],
      checks: [check("Frozen review evidence", "Not verified", true)],
      evidence: [
        { id: p.id, title: "Supplied evidence reference", note: p.evidence || "Not supplied" },
      ],
      history: [],
    })),
  ];
}
export const approvalReady = (r: ApprovalRecord) => !r.checks.some((c) => c.blocking);
export function reviewEligibility(r: ApprovalRecord, p: Person) {
  if (r.status !== "Pending review") return "This request is closed for review.";
  if (p.id === r.author) return "The proposer cannot review their own request.";
  if (p.id !== "SUP-02" || p.role !== "Supervisor")
    return "An independent supervisor is required. This view is read-only.";
  if (r.expiry && r.expiry <= "2026-12-17T10:15:00") return "The review period has expired.";
  if (r.reviewer !== "Unassigned" && r.reviewer !== p.id)
    return "This request is assigned to another reviewer.";
  return "";
}
export const approvalTone = (status: string) =>
  status === "Approved"
    ? "success"
    : status === "Rejected"
      ? "error"
      : ["Pending review", "Returned for revision", "Expired"].includes(status)
        ? "warning"
        : "neutral";
export const approvalLabels: Record<ApprovalAction, string> = {
  approve: "Preview approval",
  reject: "Preview rejection",
  return: "Preview return",
};
export const initialApprovalFilters = { status: "All states", type: "All types", sort: "updated" };
export type ApprovalFilters = typeof initialApprovalFilters;
