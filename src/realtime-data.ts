export const RT_LIMIT = 80;
export type LiveRequest = {
  id: string;
  ref: string;
  senderBank: string;
  receiverBank: string;
  sender: string;
  receiver: string;
  amount: number;
  time: string;
  updated: string;
  sequence: number;
  revision: number;
  shouldRevert: 0 | 1;
  mode: "ENFORCE" | "SHADOW";
  action: "ALLOW" | "MONITOR" | "BLOCK";
  would: string;
  dispatch: "Waiting" | "Sent" | "NOT_FORWARDED";
  outcome: "Pending" | "SUCCESS" | "FAILED" | "Not applicable";
};
const routes = [
  ["TEST_A", "TEST_B"],
  ["TEST_B", "TEST_A"],
  ["TEST_B", "TEST_C"],
  ["TEST_C", "TEST_A"],
  ["TEST_C", "TEST_B"],
];
const time = (seconds: number) =>
  new Date(Date.UTC(2026, 11, 17, 10, 15, seconds)).toISOString().slice(11, 19);
export function makeLiveRequest(sequence: number, settled = false): LiveRequest {
  const [senderBank, receiverBank] = routes[(sequence - 1) % routes.length];
  const shadow = sequence % 5 === 0,
    blocked = !shadow && sequence % 7 === 0;
  return {
    id: `RT-${String(sequence).padStart(5, "0")}`,
    ref: `LIVE-${String(3000 + sequence)}`,
    senderBank,
    receiverBank,
    sender: `SYN-${senderBank.slice(-1)}-••${String(sequence % 100).padStart(2, "0")}`,
    receiver: `SYN-${receiverBank.slice(-1)}-••${String((sequence + 17) % 100).padStart(2, "0")}`,
    amount: ((sequence % 13) + 1) * 75000,
    time: time(sequence * 4),
    updated: time(sequence * 4 + (settled ? 2 : 0)),
    sequence,
    revision: settled && !blocked ? 2 : 1,
    // Explicit synthetic flag, independent of Core outcome; stable across revisions.
    shouldRevert: [2, 5].includes(sequence % 8) ? 1 : 0,
    mode: shadow ? "SHADOW" : "ENFORCE",
    action: blocked ? "BLOCK" : sequence % 3 === 0 && !shadow ? "MONITOR" : "ALLOW",
    would: shadow ? "BLOCK" : "—",
    dispatch: blocked ? "NOT_FORWARDED" : settled ? "Sent" : "Waiting",
    outcome: blocked
      ? "Not applicable"
      : settled
        ? sequence % 9 === 0
          ? "FAILED"
          : "SUCCESS"
        : "Pending",
  };
}
export const isMemberRequest = (row: LiveRequest, bank: string) =>
  row.senderBank !== row.receiverBank &&
  (bank === "All permitted members" || row.senderBank === bank || row.receiverBank === bank);
export const liveDirection = (row: LiveRequest, bank: string) =>
  row.senderBank === row.receiverBank
    ? "Internal"
    : bank === "All permitted members"
      ? "Interbank"
      : row.senderBank === bank
        ? "Outgoing"
        : "Incoming";
export function mergeLiveRows(current: LiveRequest[], events: LiveRequest[]) {
  const map = new Map(
    current.filter((row) => row.senderBank !== row.receiverBank).map((row) => [row.id, row]),
  );
  for (const row of events) {
    if (row.senderBank === row.receiverBank) continue;
    const before = map.get(row.id);
    if (!before || row.revision > before.revision) map.set(row.id, row);
  }
  return [...map.values()].sort((a, b) => b.sequence - a.sequence).slice(0, RT_LIMIT);
}
export const initialLiveRows = () =>
  Array.from({ length: 12 }, (_, i) => makeLiveRequest(i + 1, true)).reverse();
