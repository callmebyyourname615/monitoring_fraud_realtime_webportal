import type { Person } from "./demo-data";

export type ListKind = "Watchlist" | "Authorized restriction";
export type ListStatus = "Pending" | "Active" | "Expired" | "Revoked";
export type ListEntry = {
  id: string;
  kind: ListKind;
  token: string;
  member: string;
  status: ListStatus;
  issuer: string;
  direction: string;
  reason: string;
  authority: string;
  proposer: string;
  reviewer: string;
  approvalRef: string;
  createdAt: string;
  updatedAt: string;
  validFrom: string;
  validUntil: string;
  revokedAt?: string;
  revision?: number;
  evidence: { id: string; title: string; source: string }[];
  history: { at: string; title: string; text: string; actor: string }[];
};
export const listEntries: ListEntry[] = [
  {
    id: "LI-01",
    kind: "Watchlist",
    token: "X-90",
    member: "TEST_A",
    status: "Active",
    issuer: "TEST_A demo review team",
    direction: "Any observed direction",
    reason:
      "Illustrates a time-limited request to monitor a fictional token while supporting context is reviewed. A watch entry does not authorize a gateway block.",
    authority: "",
    proposer: "AN-01",
    reviewer: "SUP-02",
    approvalRef: "APV-DEMO-01",
    createdAt: "2026-12-16T09:00:00",
    updatedAt: "2026-12-16T10:00:00",
    validFrom: "2026-12-16T10:00:00",
    validUntil: "2026-12-24T18:00:00",
    evidence: [
      {
        id: "EVD-LI-01",
        title: "Fictional issuer monitoring request",
        source: "Synthetic TEST_A reference",
      },
    ],
    history: [
      {
        at: "2026-12-16T09:00:00",
        title: "Watch entry proposed",
        text: "Alex North recorded the issuer, scope and fictional supporting reference.",
        actor: "AN-01",
      },
      {
        at: "2026-12-16T10:00:00",
        title: "Independent review completed",
        text: "Sam Upton approved the illustrative monitoring period. No blocking authority was granted.",
        actor: "SUP-02",
      },
      {
        at: "2026-12-16T10:00:00",
        title: "Active period began",
        text: "The sample watch entry is active until 24 Dec 2026, 18:00 ICT.",
        actor: "Demo snapshot",
      },
    ],
  },
  {
    id: "LI-02",
    kind: "Authorized restriction",
    token: "X-91",
    member: "TEST_B",
    status: "Active",
    issuer: "TEST_B demo compliance team",
    direction: "Outgoing requests",
    reason:
      "Demonstrates the metadata required for a scoped restriction: a fictional authority reference, supporting evidence and independent approval. This example is not connected to enforcement.",
    authority: "AUTH-DEMO-02",
    proposer: "AN-01",
    reviewer: "SUP-02",
    approvalRef: "APV-DEMO-02",
    createdAt: "2026-12-15T13:00:00",
    updatedAt: "2026-12-15T16:00:00",
    validFrom: "2026-12-16T08:00:00",
    validUntil: "2026-12-31T18:00:00",
    evidence: [
      {
        id: "EVD-LI-02",
        title: "Fictional restriction authority record",
        source: "Synthetic TEST_B issuer reference",
      },
      {
        id: "EVD-LI-02-SCOPE",
        title: "Illustrative scope assessment",
        source: "LAPNET demo review reference",
      },
    ],
    history: [
      {
        at: "2026-12-15T13:00:00",
        title: "Restriction proposed",
        text: "A scoped request for fictional token X-91 was recorded with an example authority reference.",
        actor: "AN-01",
      },
      {
        at: "2026-12-15T16:00:00",
        title: "Independent review completed",
        text: "A different reviewer assessed the example authority and the outgoing-request scope.",
        actor: "SUP-02",
      },
      {
        at: "2026-12-16T08:00:00",
        title: "Illustrative active period began",
        text: "The UI shows an active example. No gateway configuration or payment was changed.",
        actor: "Demo snapshot",
      },
    ],
  },
  {
    id: "LI-03",
    kind: "Watchlist",
    token: "X-92",
    member: "TEST_A",
    status: "Pending",
    issuer: "TEST_A demo review team",
    direction: "Incoming requests",
    reason:
      "A proposed monitoring entry awaiting independent review. The proposed dates do not make an unapproved entry active.",
    authority: "",
    proposer: "AN-01",
    reviewer: "Unassigned",
    approvalRef: "",
    createdAt: "2026-12-17T09:45:00",
    updatedAt: "2026-12-17T09:45:00",
    validFrom: "2026-12-18T09:00:00",
    validUntil: "2026-12-31T18:00:00",
    evidence: [
      {
        id: "EVD-LI-03",
        title: "Proposed monitoring rationale",
        source: "Synthetic TEST_A issuer reference",
      },
    ],
    history: [
      {
        at: "2026-12-17T09:45:00",
        title: "Proposal awaiting review",
        text: "The proposer supplied a fictional reference. An independent reviewer has not approved this entry.",
        actor: "AN-01",
      },
    ],
  },
  {
    id: "LI-04",
    kind: "Authorized restriction",
    token: "X-93",
    member: "TEST_A",
    status: "Expired",
    issuer: "TEST_A demo compliance team",
    direction: "Outgoing requests",
    reason:
      "An archived, time-limited restriction example whose validity period has ended. Historical approval is preserved without implying a current restriction.",
    authority: "AUTH-DEMO-04",
    proposer: "AN-01",
    reviewer: "SUP-02",
    approvalRef: "APV-DEMO-04",
    createdAt: "2026-11-29T14:00:00",
    updatedAt: "2026-12-16T08:00:00",
    validFrom: "2026-12-01T08:00:00",
    validUntil: "2026-12-16T08:00:00",
    evidence: [
      {
        id: "EVD-LI-04",
        title: "Archived fictional authority reference",
        source: "Synthetic TEST_A issuer reference",
      },
    ],
    history: [
      {
        at: "2026-11-29T14:00:00",
        title: "Restriction proposed",
        text: "A fictional restriction was submitted for a bounded period.",
        actor: "AN-01",
      },
      {
        at: "2026-11-30T10:00:00",
        title: "Independent review completed",
        text: "The historical example was approved before its proposed start time.",
        actor: "SUP-02",
      },
      {
        at: "2026-12-01T08:00:00",
        title: "Illustrative active period began",
        text: "The sample entered its fixed validity period.",
        actor: "Demo snapshot",
      },
      {
        at: "2026-12-16T08:00:00",
        title: "Validity period expired",
        text: "The entry is no longer active. A renewal would require a new independent review.",
        actor: "Demo snapshot",
      },
    ],
  },
  {
    id: "LI-05",
    kind: "Watchlist",
    token: "X-94",
    member: "TEST_B",
    status: "Revoked",
    issuer: "TEST_B demo review team",
    direction: "Any observed direction",
    reason:
      "The fictional issuer withdrew its monitoring request. Revocation ends this example before its original expiry and preserves the review history.",
    authority: "",
    proposer: "AN-01",
    reviewer: "SUP-02",
    approvalRef: "APV-DEMO-05",
    createdAt: "2026-12-09T14:00:00",
    updatedAt: "2026-12-16T15:00:00",
    validFrom: "2026-12-10T08:00:00",
    validUntil: "2026-12-30T18:00:00",
    revokedAt: "2026-12-16T15:00:00",
    evidence: [
      {
        id: "EVD-LI-05",
        title: "Fictional monitoring request",
        source: "Synthetic TEST_B issuer reference",
      },
      {
        id: "EVD-LI-05-WITHDRAW",
        title: "Fictional issuer withdrawal reference",
        source: "Synthetic TEST_B issuer reference",
      },
    ],
    history: [
      {
        at: "2026-12-09T14:00:00",
        title: "Watch entry proposed",
        text: "The fictional monitoring request was submitted.",
        actor: "AN-01",
      },
      {
        at: "2026-12-09T16:00:00",
        title: "Independent review completed",
        text: "The illustrative monitoring scope and period were approved.",
        actor: "SUP-02",
      },
      {
        at: "2026-12-10T08:00:00",
        title: "Active period began",
        text: "The watch example entered its approved period.",
        actor: "Demo snapshot",
      },
      {
        at: "2026-12-16T15:00:00",
        title: "Entry revoked",
        text: "The issuer withdrew its fictional request. The original expiry remains visible in the history.",
        actor: "SUP-02",
      },
    ],
  },
];
export const initialListFilters = {
  kind: "All entries",
  status: "All states",
  issuer: "All issuers",
  sort: "updated",
};
export type ListFilters = typeof initialListFilters;
export type ListAction = "propose" | "renew" | "revoke";
export const listActionLabels: Record<ListAction, string> = {
  propose: "Propose list entry",
  renew: "Propose renewal",
  revoke: "Propose revocation",
};
export const scopedListEntries = (scope: string) =>
  listEntries.filter((entry) => scope === "All permitted members" || entry.member === scope);
export const canManageLists = (person: Person) =>
  ["AN-01", "SUP-02"].includes(person.id) && ["Analyst", "Supervisor"].includes(person.role);
export const listStateTone = (status: ListStatus) =>
  status === "Active"
    ? "success"
    : status === "Pending"
      ? "warning"
      : status === "Revoked"
        ? "error"
        : "neutral";
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Vientiane",
});
export const listDate = (value: string, time = false) =>
  `${dateFormat.format(new Date(`${value}+07:00`))}${time ? ` · ${value.slice(11, 16)} ICT` : ""}`;
