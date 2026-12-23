import { outcome, type Request, type Store } from "./demo-data";

export type ReconciliationRecord = {
  request: Request;
  state: "Unresolved" | "Resolved";
  latest: string;
  later: boolean;
  owner: string;
  alertId: string;
};
export const initialReconciliationFilters = {
  view: "Unresolved",
  outcome: "All outcomes",
  owner: "All owners",
  target: "All follow-ups",
  sort: "oldest",
};
export type ReconciliationFilters = typeof initialReconciliationFilters;
export type ReconciliationAction = "acknowledge" | "assign" | "note";
export const reconciliationActionLabels: Record<ReconciliationAction, string> = {
  acknowledge: "Acknowledge follow-up",
  assign: "Assign follow-up",
  note: "Add follow-up note",
};
export function reconciliationRecords(rows: Request[], store: Store): ReconciliationRecord[] {
  return rows
    .filter((row) => row.dispatch !== "NOT_FORWARDED")
    .map((request) => {
      const latest = outcome(request, store);
      return {
        request,
        latest,
        state: latest === "UNKNOWN" ? "Unresolved" : "Resolved",
        later: request.id === "Q-03" && store.reconciled,
        owner:
          request.id === "Q-03"
            ? "Unassigned"
            : ["Q-04", "Q-05"].includes(request.id)
              ? "SUP-02"
              : "AN-01",
        alertId: request.id === "Q-03" ? "AL-03" : "",
      };
    });
}
export const reconciliationAge = (record: ReconciliationRecord) => {
  const [hour, minute] = record.request.time.split(":").map(Number);
  return Math.max(0, 10 * 60 + 15 - hour * 60 - minute);
};
export const reconciliationTarget = (record: ReconciliationRecord) =>
  record.state === "Resolved"
    ? { label: "Complete", note: "Final core outcome stored", tone: "success" }
    : { label: "5m overdue", note: "Review by 10:10 ICT · Demo", tone: "error" };
export const coreTone = (outcome: string) =>
  outcome === "SUCCESS" ? "success" : outcome === "FAILED" ? "error" : "warning";
