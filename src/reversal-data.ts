import { canSee, type Person } from "./demo-data";
import { liveBanks } from "./bank-logo";
export type ReversalState =
  | "Not required"
  | "Pending"
  | "Processing"
  | "Completed"
  | "Failed"
  | "Unknown";
export type ReversalRecord = {
  id: string;
  requestId: string;
  reference: string;
  from: string;
  to: string;
  amount: number;
  originalAt: string;
  core: string;
  gateway: string;
  dispatch: string;
  shouldRevert: 0 | 1;
  state: ReversalState;
  since: string;
  updated: string;
  reversalReference: string | null;
  confirmedAmount: number | null;
  confirmedAt: string | null;
  debitAmount: number | null;
  owner: string;
  reason: string;
  internalNote: string;
  events: { at: string; title: string; text: string; actor: string }[];
};
const at = (time: string) => `2026-12-17T${time}+07:00`;
export const reversalSnapshot = at("10:15:00");
function fixture(
  id: string,
  from: string,
  to: string,
  amount: number,
  state: ReversalState,
  flag: 0 | 1,
  core: string,
  since: string,
  updated: string,
  reason: string,
): ReversalRecord {
  const index = id.slice(-3),
    confirmed = state === "Completed";
  return {
    id,
    requestId: `RV-REQ-${index}`,
    reference: `RV-DEMO-${id === "REV-006" ? "001" : index}`,
    from,
    to,
    amount,
    originalAt: at("09:40:00"),
    core,
    gateway: core === "Not applicable" ? "BLOCK" : "ALLOW",
    dispatch: core === "Not applicable" ? "NOT_FORWARDED" : "Sent",
    shouldRevert: flag,
    state,
    since: at(since),
    updated: at(updated),
    reversalReference: flag === 1 ? `RVR-DEMO-${index}` : null,
    confirmedAmount: confirmed ? amount : null,
    confirmedAt: confirmed ? at(updated) : null,
    debitAmount: core === "UNKNOWN" ? null : core === "Not applicable" ? 0 : amount,
    owner: from === "TEST_A" ? "LAPNET Operations" : "Member Coordination",
    reason,
    internalNote:
      "Internal coordination example. Verify source evidence and follow the agreed Switch procedure; do not infer a return from a gateway block or timeout.",
    events: [
      {
        at: at("09:40:00"),
        title: "Original request recorded",
        text: "Original cross-bank request metadata retained in this independent synthetic fixture.",
        actor: "Original payment fixture",
      },
      {
        at: at(since),
        title: flag === 1 ? "Reversal request observed" : "Source flag observed",
        text:
          flag === 1
            ? "The source mock records a reversal request. This event does not confirm returned funds."
            : "The source mock records no reversal request.",
        actor: "Synthetic source",
      },
      {
        at: at(updated),
        title: `Reversal ${state.toLowerCase()}`,
        text: reason,
        actor: "Synthetic reversal source",
      },
    ],
  };
}
export const reversalFixtures: ReversalRecord[] = [
  fixture(
    "REV-001",
    "TEST_A",
    "TEST_B",
    525000,
    "Pending",
    1,
    "FAILED",
    "10:02:00",
    "10:08:00",
    "A reversal request is present; the source has not confirmed processing or returned funds.",
  ),
  fixture(
    "REV-002",
    "TEST_B",
    "TEST_A",
    300000,
    "Processing",
    1,
    "FAILED",
    "10:06:00",
    "10:12:00",
    "The source reports processing. Financial completion remains unconfirmed.",
  ),
  fixture(
    "REV-003",
    "TEST_A",
    "TEST_C",
    975000,
    "Completed",
    1,
    "FAILED",
    "09:45:00",
    "10:09:00",
    "Separate synthetic source evidence confirms the full returned amount. The original FAILED outcome remains unchanged.",
  ),
  fixture(
    "REV-004",
    "TEST_C",
    "TEST_A",
    150000,
    "Failed",
    1,
    "FAILED",
    "10:05:00",
    "10:05:00",
    "The reversal operation failed in the source example. No confirmed returned amount is available.",
  ),
  fixture(
    "REV-005",
    "TEST_A",
    "TEST_B",
    450000,
    "Not required",
    0,
    "SUCCESS",
    "10:13:00",
    "10:14:00",
    "The synthetic source records no reversal request. The original payment outcome remains SUCCESS.",
  ),
  fixture(
    "REV-006",
    "TEST_B",
    "TEST_C",
    225000,
    "Unknown",
    1,
    "UNKNOWN",
    "09:50:00",
    "10:00:00",
    "Both the original financial outcome and the reversal completion are unknown. Await authoritative source confirmation.",
  ),
  fixture(
    "REV-007",
    "TEST_C",
    "TEST_B",
    75000,
    "Not required",
    0,
    "Not applicable",
    "10:10:00",
    "10:11:00",
    "An explicit originating-bank fixture confirms zero debit. No reversal request is represented; this is not inferred from BLOCK.",
  ),
  fixture(
    "REV-008",
    "TEST_C",
    "TEST_A",
    600000,
    "Completed",
    1,
    "FAILED",
    "09:55:00",
    "10:10:00",
    "The separate synthetic completion record confirms the full returned amount and retains the original failure evidence.",
  ),
];
export const reversalStates: ReversalState[] = [
  "Pending",
  "Processing",
  "Completed",
  "Failed",
  "Unknown",
  "Not required",
];
export const reversalOpen = (r: ReversalRecord) => !["Completed", "Not required"].includes(r.state);
export const reversalAge = (r: ReversalRecord) =>
  reversalOpen(r)
    ? Math.max(0, Math.floor((Date.parse(reversalSnapshot) - Date.parse(r.since)) / 60000))
    : null;
export const reversalTime = (time: string | null) =>
  time ? `${time.slice(11, 19)} ICT` : "Not supplied";
export const reversalTone = (state: string) =>
  ["Completed", "SUCCESS"].includes(state)
    ? "success"
    : ["Failed", "FAILED", "BLOCK"].includes(state)
      ? "error"
      : ["Pending", "Processing", "Unknown", "UNKNOWN"].includes(state)
        ? "warning"
        : "neutral";
export const reversalIcon = (state: string) =>
  ["Completed", "SUCCESS"].includes(state)
    ? "check"
    : ["Failed", "FAILED", "BLOCK"].includes(state)
      ? "ban"
      : ["Pending", "Processing"].includes(state)
        ? "clock"
        : "info";
export function permittedReversals(person: Person, bank: string) {
  if (!canSee(person, "Reversal Monitoring")) return [];
  return reversalFixtures.filter(
    (r) =>
      r.from !== r.to &&
      (person.id !== "MB-03" || r.from === "TEST_A" || r.to === "TEST_A") &&
      (bank === "All permitted members" || r.from === bank || r.to === bank),
  );
}
export const reversalDirection = (r: ReversalRecord, bank: string) =>
  bank === "All permitted members" ? "Interbank" : r.from === bank ? "Outgoing" : "Incoming";
export const reversalRank = (r: ReversalRecord) =>
  ["Unknown", "Failed", "Pending", "Processing", "Completed", "Not required"].indexOf(r.state);
export const reversalMatch = (r: ReversalRecord, q: string) =>
  [
    r.id,
    r.requestId,
    r.reference,
    r.reversalReference ?? "",
    liveBanks[r.from]?.name ?? "",
    liveBanks[r.to]?.name ?? "",
  ].some((s) => s.toLowerCase().includes(q));
export const initialReversalFilters = {
  bank: "All permitted members",
  state: "All states",
  flag: "All flags",
  direction: "All directions",
  sort: "attention",
};
export type ReversalFilters = typeof initialReversalFilters;
