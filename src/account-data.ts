import { outcome, type Request, type Store } from "./demo-data";

export type AccountRecord = { id: string; token: string; member: string; requests: Request[] };
export const accountKey = (member: string, token: string) => `${member}~${token}`;
export const initialAccountFilters = {
  view: "All accounts",
  role: "All roles",
  signal: "All signals",
  sort: "recent",
};
export type AccountFilters = typeof initialAccountFilters;
export function buildAccounts(rows: Request[]): AccountRecord[] {
  const accounts = new Map<string, AccountRecord>();
  for (const request of rows)
    for (const token of new Set([request.sender, request.receiver])) {
      const id = accountKey(request.member, token);
      if (!accounts.has(id)) accounts.set(id, { id, token, member: request.member, requests: [] });
      accounts.get(id)!.requests.push(request);
    }
  return [...accounts.values()];
}
export function resolveAccount(accounts: AccountRecord[], id: string) {
  const exact = accounts.find((item) => item.id === id);
  if (exact) return exact;
  const legacy = accounts.filter((item) => item.token === id);
  return legacy.length === 1 ? legacy[0] : undefined;
}
export const requestValue = (rows: Request[]) => rows.reduce((sum, row) => sum + row.amount, 0);
export const successfulRequests = (rows: Request[], store: Store) =>
  rows.filter((row) => outcome(row, store) === "SUCCESS");
export function accountSignals(rows: Request[], store: Store) {
  return {
    blocked: rows.filter((row) => row.action === "BLOCK").length,
    unknown: rows.filter((row) => outcome(row, store) === "UNKNOWN").length,
    failed: rows.filter((row) => outcome(row, store) === "FAILED").length,
    monitored: rows.filter((row) => row.action === "MONITOR").length,
  };
}
export const accountNeedsFollowup = (rows: Request[], store: Store) =>
  Object.values(accountSignals(rows, store)).some((value) => value > 0);
export const accountRole = (record: AccountRecord) => {
  const sender = record.requests.some((row) => row.sender === record.token);
  const recipient = record.requests.some((row) => row.receiver === record.token);
  return sender && recipient ? "Sender & recipient" : sender ? "Sender" : "Recipient";
};
export const accountCounterparties = (record: AccountRecord) => [
  ...new Set(
    record.requests.map((row) => (row.sender === record.token ? row.receiver : row.sender)),
  ),
];
export const accountLastSeen = (record: AccountRecord) =>
  [...record.requests]
    .map((row) => row.time)
    .sort()
    .at(-1) ?? "";
export const accountInWindow = (rows: Request[], window: string) =>
  rows.filter((row) => window !== "10:04–10:15 ICT" || row.time >= "10:04:00");
