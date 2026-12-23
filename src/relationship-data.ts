import { accountKey, buildAccounts, type AccountRecord } from "./account-data";
import { outcome, type Request, type Store } from "./demo-data";

export const initialRelationshipFilters = {
  mode: "All requests",
  direction: "All directions",
  outcome: "All outcomes",
  selected: "",
  zoom: 1,
};
export type RelationshipFilters = typeof initialRelationshipFilters;
export function relationshipRows(
  rows: Request[],
  store: Store,
  filters: RelationshipFilters,
  focus?: AccountRecord,
  search = "",
) {
  const q = search.trim().toLowerCase();
  return rows
    .filter(
      (row) =>
        (!focus ||
          (row.member === focus.member &&
            (row.sender === focus.token || row.receiver === focus.token))) &&
        (!focus ||
          filters.direction === "All directions" ||
          (filters.direction === "Outgoing" ? row.sender : row.receiver) === focus.token) &&
        (filters.mode !== "Known successful" || outcome(row, store) === "SUCCESS") &&
        (filters.mode === "Known successful" ||
          filters.outcome === "All outcomes" ||
          outcome(row, store) === filters.outcome) &&
        [row.id, row.ref, row.member, row.sender, row.receiver].some((value) =>
          value.toLowerCase().includes(q),
        ),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
}
export function relationshipStatus(row: Request, store: Store) {
  const financial = outcome(row, store);
  if (row.action === "BLOCK") return { label: "Blocked", tone: "error", line: "dashed" as const };
  if (financial === "UNKNOWN")
    return { label: "Unknown", tone: "warning", line: "dotted" as const };
  if (financial === "FAILED") return { label: "Failed", tone: "error", line: "solid" as const };
  return {
    label: financial === "SUCCESS" ? "Success" : "Recorded",
    tone: financial === "SUCCESS" ? "success" : "neutral",
    line: "solid" as const,
  };
}
export function relationshipNodes(rows: Request[]) {
  const accounts = buildAccounts(rows);
  const result: (AccountRecord & { x: number; y: number; role: string })[] = [];
  let offset = 0;
  for (const member of [...new Set(rows.map((row) => row.member))].sort()) {
    const group = accounts.filter((item) => item.member === member);
    const senders = group
      .filter((item) => item.requests.some((row) => row.sender === item.token))
      .sort((a, b) => a.token.localeCompare(b.token));
    const recipients = group
      .filter((item) => !senders.some((sender) => sender.id === item.id))
      .sort((a, b) => {
        const average = (item: AccountRecord) =>
          item.requests.reduce(
            (sum, row) => sum + senders.findIndex((sender) => sender.token === row.sender),
            0,
          ) / item.requests.length;
        return average(a) - average(b) || a.token.localeCompare(b.token);
      });
    const height = Math.max(senders.length - 1, recipients.length - 1, 1) * 110;
    for (const [column, list] of [senders, recipients].entries())
      list.forEach((item, index) =>
        result.push({
          ...item,
          x: column === 0 ? 0 : 1000,
          y: offset + (list.length === 1 ? height / 2 : (index * height) / (list.length - 1)),
          role:
            item.requests.some((row) => row.sender === item.token) &&
            item.requests.some((row) => row.receiver === item.token)
              ? "Sender & recipient"
              : column === 0
                ? "Sender"
                : "Recipient",
        }),
      );
    offset += height + 180;
  }
  return result;
}
export const relationshipEnds = (row: Request) => [
  accountKey(row.member, row.sender),
  accountKey(row.member, row.receiver),
];
