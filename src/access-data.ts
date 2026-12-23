import type { Person, Store } from "./demo-data";
export type GrantRecord = {
  id: string;
  subject: string;
  member: string;
  permission: string;
  state: string;
  author: string;
  reviewer: string;
  expiry: string;
  reason: string;
  source: string;
  created: string;
};
export const grantFixtures: GrantRecord[] = [
  {
    id: "GR-MOCK-01",
    subject: "AN-01",
    member: "TEST_A",
    permission: "Case review",
    state: "Active",
    author: "AN-01",
    reviewer: "SUP-02",
    expiry: "2026-12-20",
    reason: "Illustrative time-limited investigation access after independent review.",
    source: "Seeded scenario",
    created: "2026-12-15 09:00 ICT",
  },
  {
    id: "GR-MOCK-02",
    subject: "ML-04",
    member: "TEST_B",
    permission: "Model metadata read",
    state: "Pending review",
    author: "AN-01",
    reviewer: "SUP-02",
    expiry: "2026-12-19",
    reason: "A fictional request to inspect scoped model metadata awaits independent review.",
    source: "Seeded scenario",
    created: "2026-12-17 10:02 ICT",
  },
  {
    id: "GR-MOCK-03",
    subject: "SR-05",
    member: "TEST_A",
    permission: "Service observation",
    state: "Expired",
    author: "AN-01",
    reviewer: "SUP-02",
    expiry: "2026-12-16",
    reason: "The illustrative grant expired and no longer represents effective access.",
    source: "Seeded scenario",
    created: "2026-12-14 09:00 ICT",
  },
  {
    id: "GR-MOCK-04",
    subject: "AN-01",
    member: "TEST_B",
    permission: "Case review",
    state: "Revoked",
    author: "AN-01",
    reviewer: "SUP-02",
    expiry: "2026-12-31",
    reason: "An illustrative revocation retains the original proposal and review context.",
    source: "Seeded scenario",
    created: "2026-12-14 10:00 ICT",
  },
  {
    id: "GR-MOCK-05",
    subject: "SUP-02",
    member: "TEST_A",
    permission: "Privileged review",
    state: "Pending review",
    author: "SUP-02",
    reviewer: "Unassigned",
    expiry: "2026-12-21",
    reason: "The proposer cannot independently review their own privileged-access request.",
    source: "Seeded scenario",
    created: "2026-12-17 10:10 ICT",
  },
];
export function grantRecords(store: Store): GrantRecord[] {
  return [
    ...grantFixtures,
    ...store.proposals
      .filter((p) => p.type === "Privileged access")
      .map((p) => ({
        id: `LEGACY-${p.id}`,
        subject: p.version,
        member: p.member,
        permission: "Legacy grant proposal",
        state: p.status,
        author: p.author,
        reviewer: p.reviewer ?? "Unassigned",
        expiry: p.expiry ?? "",
        reason: p.reason,
        source: "Legacy prototype state",
        created: "",
      })),
  ].map((r) =>
    r.state === "Active" && r.expiry && r.expiry <= "2026-12-17" ? { ...r, state: "Expired" } : r,
  );
}
export function grantReviewDenial(r: GrantRecord, p: Person) {
  if (r.state !== "Pending review") return "This grant is not awaiting review.";
  if (r.author === p.id || r.subject === p.id)
    return "You cannot review your own request or grant.";
  if (p.id !== "SUP-02" || p.role !== "Supervisor") return "An independent supervisor is required.";
  if (r.reviewer !== "Unassigned" && r.reviewer !== p.id)
    return "This request is assigned to another reviewer.";
  if (!r.expiry || r.expiry <= "2026-12-17") return "A future expiry is required.";
  return "";
}
export const canProposeGrant = (p: Person) =>
  p.id === "AN-01" || (p.id === "SUP-02" && p.role === "Supervisor");
export const initialAccessFilters = { tab: "Grants", state: "All states", sort: "expiry" };
