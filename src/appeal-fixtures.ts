export type AppealStatus = "Received" | "Under review" | "Awaiting evidence" | "Resolved";
export type AppealRecord = {
  id: string;
  member: string;
  requestId: string;
  ref: string;
  amount: number;
  requestAt: string;
  source: "Operations snapshot" | "Archived demo sample";
  status: AppealStatus;
  priority: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  caseId: string;
  reason: string;
  memberReply: string;
  internalNote: string;
  disposition: string;
  requestedEvidence: string;
  evidence: {
    id: string;
    title: string;
    source: string;
    visibility: "Member-provided" | "Internal";
  }[];
  activity: {
    at: string;
    title: string;
    text: string;
    actor: string;
    visibility: "Shared" | "Internal";
  }[];
};

// One appeal over the current blocked request, plus three independent archived
// demo scenarios. Archived snapshots never enter the Operations transaction totals.
export const appealFixtures: AppealRecord[] = [
  {
    id: "AP-01",
    member: "TEST_A",
    requestId: "Q-01",
    ref: "DEMO-201",
    amount: 2430000,
    requestAt: "2026-12-17T10:01:00",
    source: "Operations snapshot",
    status: "Received",
    priority: "High",
    owner: "Unassigned",
    createdAt: "2026-12-17T10:08:00",
    updatedAt: "2026-12-17T10:09:00",
    dueAt: "2026-12-17T10:30:00",
    caseId: "CS-01",
    reason:
      "Our bank requests a review of the blocked payment. The submitting team reports that it relates to an expected supplier payment and can provide supporting business context.",
    memberReply:
      "Your review request has been received. LAPNET will assess the supporting context and provide an update.",
    internalNote:
      "The member's statement is a claim to assess, not a verified outcome. Review Q-01 decision-time evidence and keep the separate Q-02 shadow outcome distinct.",
    disposition: "Pending review",
    requestedEvidence: "No additional evidence request yet.",
    evidence: [
      {
        id: "EVD-AP-01",
        title: "Member explanation reference",
        source: "Synthetic member submission",
        visibility: "Member-provided",
      },
    ],
    activity: [
      {
        at: "2026-12-17T10:08:00",
        title: "Appeal received",
        text: "The bank requested a review of Q-01 and supplied a fictional evidence reference.",
        actor: "TEST_A staff",
        visibility: "Shared",
      },
      {
        at: "2026-12-17T10:09:00",
        title: "Receipt confirmed",
        text: "The member-facing receipt update is available.",
        actor: "LAPNET operations",
        visibility: "Shared",
      },
      {
        at: "2026-12-17T10:09:00",
        title: "Investigation context linked",
        text: "CS-01 supplies internal review context. No verified label has been recorded.",
        actor: "Alex North",
        visibility: "Internal",
      },
    ],
  },
  {
    id: "AP-02",
    member: "TEST_A",
    requestId: "ARC-Q-02",
    ref: "DEMO-ARC-302",
    amount: 650000,
    requestAt: "2026-12-16T14:20:00",
    source: "Archived demo sample",
    status: "Under review",
    priority: "Medium",
    owner: "AN-01",
    createdAt: "2026-12-16T14:28:00",
    updatedAt: "2026-12-17T09:50:00",
    dueAt: "2026-12-17T12:00:00",
    caseId: "",
    reason:
      "The bank requests a review of an archived blocked payment and has supplied a fictional invoice reference for the assessment.",
    memberReply:
      "The review is in progress. We are assessing the supplied explanation and supporting reference.",
    internalNote:
      "Compare the submitted business explanation with the archived decision snapshot. Do not treat a supplied invoice reference as proof of legitimate intent.",
    disposition: "Pending review",
    requestedEvidence: "The supplied context is being reviewed.",
    evidence: [
      {
        id: "EVD-AP-02",
        title: "Invoice context reference",
        source: "Synthetic member submission",
        visibility: "Member-provided",
      },
      {
        id: "EVD-AP-02-INT",
        title: "Reviewer assessment reference",
        source: "Synthetic LAPNET review",
        visibility: "Internal",
      },
    ],
    activity: [
      {
        at: "2026-12-16T14:28:00",
        title: "Appeal received",
        text: "An archived demo payment was submitted for review.",
        actor: "TEST_A staff",
        visibility: "Shared",
      },
      {
        at: "2026-12-17T09:45:00",
        title: "Review started",
        text: "LAPNET is reviewing the supplied explanation and evidence reference.",
        actor: "LAPNET operations",
        visibility: "Shared",
      },
      {
        at: "2026-12-17T09:50:00",
        title: "Assessment reference added",
        text: "An internal synthetic review reference was attached to this example.",
        actor: "Alex North",
        visibility: "Internal",
      },
    ],
  },
  {
    id: "AP-03",
    member: "TEST_A",
    requestId: "ARC-Q-03",
    ref: "DEMO-ARC-303",
    amount: 980000,
    requestAt: "2026-12-16T10:40:00",
    source: "Archived demo sample",
    status: "Awaiting evidence",
    priority: "Medium",
    owner: "SUP-02",
    createdAt: "2026-12-16T11:00:00",
    updatedAt: "2026-12-16T15:00:00",
    dueAt: "2026-12-17T10:00:00",
    caseId: "",
    reason:
      "The member reports that the archived blocked payment had an expected business purpose. Additional context is needed before completing the review.",
    memberReply:
      "Please provide a supporting reference describing the business purpose and your relationship with the recipient.",
    internalNote:
      "Evidence request is outstanding. Keep the disposition pending until the independent review has enough context.",
    disposition: "Pending supporting context",
    requestedEvidence:
      "A fictional reference describing the business purpose and recipient relationship.",
    evidence: [
      {
        id: "EVD-AP-03",
        title: "Initial explanation reference",
        source: "Synthetic member submission",
        visibility: "Member-provided",
      },
    ],
    activity: [
      {
        at: "2026-12-16T11:00:00",
        title: "Appeal received",
        text: "The member requested a review of the archived blocked payment.",
        actor: "TEST_A staff",
        visibility: "Shared",
      },
      {
        at: "2026-12-16T13:30:00",
        title: "Review started",
        text: "The available explanation was reviewed.",
        actor: "LAPNET operations",
        visibility: "Shared",
      },
      {
        at: "2026-12-16T15:00:00",
        title: "Supporting context requested",
        text: "A business-purpose and recipient-relationship reference is required. Illustrative target: 17 Dec, 10:00 ICT.",
        actor: "LAPNET operations",
        visibility: "Shared",
      },
    ],
  },
  {
    id: "AP-04",
    member: "TEST_B",
    requestId: "ARC-Q-04",
    ref: "DEMO-ARC-304",
    amount: 420000,
    requestAt: "2026-12-15T09:20:00",
    source: "Archived demo sample",
    status: "Resolved",
    priority: "Low",
    owner: "SUP-02",
    createdAt: "2026-12-15T09:40:00",
    updatedAt: "2026-12-16T16:00:00",
    dueAt: "2026-12-16T17:00:00",
    caseId: "",
    reason:
      "The bank requested a review of an archived block. The sample review has concluded with insufficient independent evidence to establish a verified outcome.",
    memberReply:
      "The review is complete. The available supporting context did not establish a verified outcome. The original payment record is preserved.",
    internalNote:
      "Resolved with insufficient evidence. This appeal disposition does not establish fraud or legitimacy and does not create a verified label.",
    disposition: "Review complete · Insufficient evidence",
    requestedEvidence: "No request pending.",
    evidence: [
      {
        id: "EVD-AP-04",
        title: "Member review context reference",
        source: "Synthetic member submission",
        visibility: "Member-provided",
      },
    ],
    activity: [
      {
        at: "2026-12-15T09:40:00",
        title: "Appeal received",
        text: "The member requested an archived payment review.",
        actor: "TEST_B staff",
        visibility: "Shared",
      },
      {
        at: "2026-12-16T10:00:00",
        title: "Review started",
        text: "LAPNET assessed the supplied explanation.",
        actor: "LAPNET operations",
        visibility: "Shared",
      },
      {
        at: "2026-12-16T16:00:00",
        title: "Review completed",
        text: "Insufficient independent evidence to establish a verified outcome. The member-facing response is available.",
        actor: "LAPNET operations",
        visibility: "Shared",
      },
    ],
  },
];
