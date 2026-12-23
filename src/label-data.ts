import type { Person, Store } from "./demo-data";
export type LabelAction = "propose" | "verify" | "correct" | "withdraw";
export type LabelRecord = {
  id: string;
  title: string;
  member: string;
  archived: boolean;
  requestId?: string;
  batchId?: string;
  reportRow?: string;
  status: string;
  current: string;
  candidate: string;
  revision: number;
  author: string;
  reviewer: string;
  updated: string;
  reason: string;
  evidenceReady: boolean;
  evidence: { id: string; title: string; note: string }[];
  history: {
    revision: number;
    outcome: string;
    state: string;
    at: string;
    actor: string;
    text: string;
  }[];
};
export const labelFixtures: LabelRecord[] = [
  {
    id: "LBL-01",
    title: "Member-reported legitimate activity",
    member: "TEST_A",
    archived: false,
    requestId: "Q-01",
    batchId: "REP-BATCH-01",
    reportRow: "ROW-A01",
    status: "Pending review",
    current: "Not verified",
    candidate: "LEGITIMATE",
    revision: 1,
    author: "AN-01",
    reviewer: "Unassigned",
    updated: "2026-12-17T10:12:00",
    reason:
      "The member claims legitimate activity. Request matching and a block do not establish a verified outcome.",
    evidenceReady: false,
    evidence: [
      {
        id: "ROW-A01",
        title: "Member statement",
        note: "Reported legitimate activity in REP-BATCH-01. This is supporting context, not independent verification.",
      },
    ],
    history: [
      {
        revision: 1,
        outcome: "LEGITIMATE",
        state: "Pending review",
        at: "2026-12-17T10:12:00",
        actor: "AN-01",
        text: "Illustrative review proposal prepared from the member statement. Independent evidence is still missing.",
      },
    ],
  },
  {
    id: "LBL-02",
    title: "Archived corrected outcome",
    member: "TEST_A",
    archived: true,
    status: "Verified",
    current: "LEGITIMATE",
    candidate: "—",
    revision: 2,
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-16T14:00:00",
    reason: "A separate historical example demonstrates a correction with both revisions retained.",
    evidenceReady: true,
    evidence: [
      {
        id: "EVD-LBL-02",
        title: "Independent review bundle",
        note: "Illustrative archived evidence metadata. No live payment or external document is attached.",
      },
    ],
    history: [
      {
        revision: 1,
        outcome: "FRAUD",
        state: "Superseded",
        at: "2026-12-15T11:00:00",
        actor: "SUP-02",
        text: "Earlier illustrative disposition. Previously frozen dataset references remain pinned to this revision.",
      },
      {
        revision: 2,
        outcome: "LEGITIMATE",
        state: "Verified",
        at: "2026-12-16T14:00:00",
        actor: "SUP-02",
        text: "Independent correction recorded in the archived scenario. Historical gateway evidence remains unchanged.",
      },
    ],
  },
  {
    id: "LBL-03",
    title: "Archived correction under review",
    member: "TEST_B",
    archived: true,
    status: "Correction pending",
    current: "FRAUD",
    candidate: "UNKNOWN",
    revision: 2,
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-17T10:08:00",
    reason: "A proposed correction is reviewed separately from the previous effective revision.",
    evidenceReady: true,
    evidence: [
      {
        id: "EVD-LBL-03",
        title: "Independent review bundle",
        note: "Illustrative correction context requests an UNKNOWN disposition. It is not a member payment report.",
      },
    ],
    history: [
      {
        revision: 1,
        outcome: "FRAUD",
        state: "Verified",
        at: "2026-12-16T09:00:00",
        actor: "SUP-02",
        text: "The original archived review remains visible.",
      },
      {
        revision: 2,
        outcome: "UNKNOWN",
        state: "Correction pending",
        at: "2026-12-17T10:08:00",
        actor: "AN-01",
        text: "Candidate revision awaits independent review. Revision 1 remains the effective archived outcome.",
      },
    ],
  },
  {
    id: "LBL-04",
    title: "Archived withdrawn outcome",
    member: "TEST_A",
    archived: true,
    status: "Withdrawn",
    current: "Not effective",
    candidate: "—",
    revision: 1,
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-16T10:00:00",
    reason:
      "The withdrawn revision remains visible for provenance and is excluded from new dataset selection.",
    evidenceReady: true,
    evidence: [
      {
        id: "EVD-LBL-04",
        title: "Withdrawal rationale",
        note: "Illustrative archived withdrawal. No current transaction or dataset was modified.",
      },
    ],
    history: [
      {
        revision: 1,
        outcome: "LEGITIMATE",
        state: "Withdrawn",
        at: "2026-12-16T10:00:00",
        actor: "SUP-02",
        text: "The revision is retained in history and is no longer effective. Previously frozen datasets are not rewritten.",
      },
    ],
  },
  {
    id: "LBL-05",
    title: "Archived independent review candidate",
    member: "TEST_B",
    archived: true,
    status: "Pending review",
    current: "Not verified",
    candidate: "FRAUD",
    revision: 1,
    author: "AN-01",
    reviewer: "SUP-02",
    updated: "2026-12-17T10:09:00",
    reason:
      "A separate archived scenario demonstrates an evidence-ready candidate and an independent reviewer.",
    evidenceReady: true,
    evidence: [
      {
        id: "EVD-LBL-05",
        title: "Independent review bundle",
        note: "A complete illustrative review bundle for previewing the decision flow. No real case or member account is represented.",
      },
    ],
    history: [
      {
        revision: 1,
        outcome: "FRAUD",
        state: "Pending review",
        at: "2026-12-17T10:09:00",
        actor: "AN-01",
        text: "The candidate and supporting metadata are ready for an independent mock review.",
      },
    ],
  },
];
export function labelRecords(store: Store): LabelRecord[] {
  if (store.label === "UNKNOWN") return labelFixtures;
  // Preserve earlier prototype state without inventing evidence, actors or timestamps.
  return labelFixtures.map((record) =>
    record.id !== "LBL-01"
      ? record
      : {
          ...record,
          status: store.label === "Proposed" ? "Pending review" : store.label,
          current:
            store.label === "Verified"
              ? "LEGITIMATE"
              : store.label === "Withdrawn"
                ? "Not effective"
                : "Not verified",
          candidate: store.label === "Proposed" ? "LEGITIMATE" : "—",
          revision: store.labelRevision || 1,
          reason:
            store.labelReason ||
            "Imported legacy prototype state. Original review metadata is unavailable.",
          updated: "",
          author: "Not recorded",
          reviewer: "Not recorded",
          evidenceReady: false,
          evidence: [
            {
              id: "LEGACY",
              title: "Legacy prototype snapshot",
              note: "The prior local state is retained for consistency. Independent review metadata is unavailable.",
            },
          ],
          history: [
            {
              revision: store.labelRevision || 1,
              outcome: "LEGITIMATE",
              state: store.label === "Proposed" ? "Pending review" : store.label,
              at: "",
              actor: "Not recorded",
              text: "Imported legacy prototype state. Original review metadata is unavailable.",
            },
          ],
        },
  );
}
export const labelTone = (value: string) =>
  value === "Verified" || value === "LEGITIMATE"
    ? "success"
    : value === "FRAUD"
      ? "error"
      : ["Pending review", "Correction pending"].includes(value)
        ? "warning"
        : "neutral";
export const canProposeLabel = (p: Person) =>
  (p.id === "AN-01" && ["Analyst", "Supervisor"].includes(p.role)) ||
  (p.id === "SUP-02" && p.role === "Supervisor");
export function labelReviewDenial(record: LabelRecord, p: Person) {
  if (!["Pending review", "Correction pending"].includes(record.status))
    return "This revision is closed for verification.";
  if (p.id === record.author) return "The proposer cannot verify their own revision.";
  if (p.id !== "SUP-02" || p.role !== "Supervisor") return "An independent supervisor is required.";
  if (record.reviewer !== "Unassigned" && record.reviewer !== p.id)
    return "This revision is assigned to another reviewer.";
  if (!record.evidenceReady) return "Independent supporting evidence is missing.";
  return "";
}
export const labelActionTitles: Record<LabelAction, string> = {
  propose: "Preview label proposal",
  verify: "Preview verification",
  correct: "Preview correction",
  withdraw: "Preview withdrawal",
};
export const initialLabelFilters = { status: "All states", source: "All sources", sort: "updated" };
export type LabelFilters = typeof initialLabelFilters;
