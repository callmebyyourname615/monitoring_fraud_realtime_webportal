import type { Case } from "./demo-data";

export type CaseEvent = { time: string; title: string; text: string; actor: string };
export type CaseFixture = Case & {
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  summary: string;
  nextStep: string;
  history: CaseEvent[];
  evidence: { id: string; title: string; source: string; access: string }[];
};

// Illustrative investigation scenarios over the existing six-request snapshot.
// These are not live operational records or verified fraud outcomes.
export const caseFixtures: CaseFixture[] = [
  {
    id: "CS-01",
    title: "Review blocked payment to a shared recipient",
    category: "Risk review",
    severity: "High",
    member: "TEST_A",
    status: "Investigating",
    owner: "AN-01",
    source: "AL-01",
    links: ["Q-01", "Q-02"],
    createdAt: "10:02",
    updatedAt: "10:13",
    dueAt: "10:10",
    summary:
      "Review the blocked request and a separate shadow-mode request to recipient R-17. The two requests have different effective actions and must be assessed independently.",
    nextStep:
      "Review decision-time evidence and request member context before recording a disposition.",
    notes: [
      {
        actor: "AN-01",
        visibility: "Internal",
        text: "Q-01 was blocked before dispatch. Q-02 was allowed in shadow mode and completed successfully. A shared recipient does not establish fraud.",
      },
      {
        actor: "SUP-02",
        visibility: "Member-visible",
        text: "The payment review is in progress. Please provide any supporting business context through your normal LAPNET contact.",
      },
    ],
    history: [
      {
        time: "10:02",
        title: "Case opened",
        text: "Linked AL-01 and its original request Q-01.",
        actor: "AN-01",
      },
      {
        time: "10:04",
        title: "Assigned to Alex North",
        text: "Risk review accepted by the analyst.",
        actor: "SUP-02",
      },
      {
        time: "10:07",
        title: "Investigation started",
        text: "Q-02 added for shared-recipient context; its gateway outcome remains independent.",
        actor: "AN-01",
      },
      {
        time: "10:13",
        title: "Member update prepared",
        text: "A sample coordination note is available in Member preview.",
        actor: "SUP-02",
      },
    ],
    evidence: [
      {
        id: "EV-01",
        title: "Original gateway event · Q-01",
        source: "Decision-time record",
        access: "Internal",
      },
      {
        id: "EV-02",
        title: "Shadow evaluation · Q-02",
        source: "Decision-time record",
        access: "Internal",
      },
      {
        id: "EVD-CS-01",
        title: "Analyst comparison note",
        source: "Synthetic evidence reference",
        access: "Restricted",
      },
    ],
  },
  {
    id: "CS-03",
    title: "Confirm an unknown core payment outcome",
    category: "Operational exception",
    severity: "Medium",
    member: "TEST_A",
    status: "Open",
    owner: "Unassigned",
    source: "AL-03",
    links: ["Q-03"],
    createdAt: "10:04",
    updatedAt: "10:11",
    dueAt: "10:20",
    summary:
      "The request was forwarded with a MONITOR action, but the original core outcome is UNKNOWN. An authoritative status update is required to establish its financial outcome.",
    nextStep: "Assign an operations owner and follow authoritative updates in Reconciliation.",
    notes: [
      {
        actor: "AN-01",
        visibility: "Internal",
        text: "Unknown payment status is an operational exception. Do not infer fraud or resend the payment.",
      },
    ],
    history: [
      {
        time: "10:04",
        title: "Case opened",
        text: "Operational follow-up linked to AL-03 and Q-03.",
        actor: "AN-01",
      },
      {
        time: "10:11",
        title: "Status follow-up noted",
        text: "Awaiting an authoritative core outcome in the fixed snapshot.",
        actor: "AN-01",
      },
    ],
    evidence: [
      {
        id: "EV-03",
        title: "Original gateway event · Q-03",
        source: "Decision-time record",
        access: "Internal",
      },
    ],
  },
  {
    id: "CS-04",
    title: "Complete a member payment context review",
    category: "Member coordination",
    severity: "Low",
    member: "TEST_B",
    status: "Resolved",
    owner: "SUP-02",
    source: "",
    links: ["Q-04"],
    createdAt: "10:05",
    updatedAt: "10:14",
    dueAt: "10:25",
    disposition: "Context reviewed · no further case action",
    summary:
      "A sample member-coordination review of Q-04 is complete. This TEST_B request shares a reference string with a TEST_A request, but they are separate records.",
    nextStep: "No case follow-up is pending. Retain the evidence and resolution rationale.",
    notes: [
      {
        actor: "SUP-02",
        visibility: "Internal",
        text: "Reviewed the scoped request ID Q-04. Its stored core outcome is SUCCESS. Closing this case does not create a verified fraud label.",
      },
    ],
    history: [
      {
        time: "10:05",
        title: "Case opened",
        text: "Member context review for TEST_B request Q-04.",
        actor: "SUP-02",
      },
      {
        time: "10:06",
        title: "Assigned to Sam Upton",
        text: "Supervisor accepted the review.",
        actor: "SUP-02",
      },
      {
        time: "10:08",
        title: "Investigation started",
        text: "Reviewed the member and request ID independently of reference matches.",
        actor: "SUP-02",
      },
      {
        time: "10:14",
        title: "Case resolved",
        text: "Context reviewed; no further case action in this illustrative scenario.",
        actor: "SUP-02",
      },
    ],
    evidence: [
      {
        id: "EV-04",
        title: "Original gateway event · Q-04",
        source: "Decision-time record",
        access: "Internal",
      },
    ],
  },
  {
    id: "CS-06",
    title: "Revisit a shadow-mode monitoring review",
    category: "Risk review",
    severity: "Medium",
    member: "TEST_A",
    status: "Reopened",
    owner: "SUP-02",
    source: "",
    links: ["Q-06"],
    createdAt: "10:07",
    updatedAt: "10:12",
    dueAt: "10:30",
    summary:
      "Q-06 was allowed in SHADOW mode with a hypothetical MONITOR signal and a successful core outcome. This sample case was reopened to document an additional review question.",
    nextStep:
      "Review the additional context and explain the shadow signal separately from the effective action.",
    notes: [
      {
        actor: "SUP-02",
        visibility: "Internal",
        text: "The shadow signal did not block or change the payment. Reopening the investigation leaves the original request untouched.",
      },
    ],
    history: [
      {
        time: "10:07",
        title: "Case opened",
        text: "Shadow monitoring review for Q-06.",
        actor: "AN-01",
      },
      {
        time: "10:08",
        title: "Assigned to Sam Upton",
        text: "Supervisor accepted the follow-up.",
        actor: "AN-01",
      },
      {
        time: "10:09",
        title: "Investigation started",
        text: "Reviewed the stored shadow evaluation and core outcome.",
        actor: "SUP-02",
      },
      {
        time: "10:10",
        title: "Case resolved",
        text: "Initial sample review completed.",
        actor: "SUP-02",
      },
      {
        time: "10:12",
        title: "Case reopened",
        text: "Additional context requested; no payment or label changed.",
        actor: "SUP-02",
      },
    ],
    evidence: [
      {
        id: "EV-06",
        title: "Shadow evaluation · Q-06",
        source: "Decision-time record",
        access: "Internal",
      },
    ],
  },
];
