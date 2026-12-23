import { appealFixtures, type AppealRecord } from "./appeal-fixtures";
import { requests, type Person } from "./demo-data";

export const initialAppealFilters = {
  view: "All appeals",
  priority: "All priorities",
  owner: "All owners",
  source: "All sources",
  sort: "updated",
};
export type AppealFilters = typeof initialAppealFilters;
export type AppealAction =
  | "submit"
  | "begin"
  | "assign"
  | "request"
  | "resolve"
  | "note"
  | "evidence";
export const appealActionLabels: Record<AppealAction, string> = {
  submit: "Submit review request",
  begin: "Begin appeal review",
  assign: "Assign reviewer",
  request: "Request supporting context",
  resolve: "Resolve appeal",
  note: "Add internal note",
  evidence: "Provide evidence reference",
};
export const scopedAppeals = (scope: string) =>
  appealFixtures.filter((item) => scope === "All permitted members" || item.member === scope);
export const canReviewAppeals = (person: Person) =>
  ["AN-01", "SUP-02"].includes(person.id) && ["Analyst", "Supervisor"].includes(person.role);
export const appealStatusTone = (status: string) =>
  status === "Resolved"
    ? "success"
    : status === "Awaiting evidence"
      ? "warning"
      : status === "Under review"
        ? "primary"
        : "neutral";
export const appealDate = (value: string, time = false) =>
  `${Number(value.slice(8, 10))} Dec ${value.slice(0, 4)}${time ? ` · ${value.slice(11, 16)} ICT` : ""}`;
export function appealTarget(record: AppealRecord) {
  if (record.status === "Resolved")
    return { label: "Complete", note: "Review concluded", tone: "success" };
  const remaining = Math.round(
    (Date.parse(`${record.dueAt}+07:00`) - Date.parse("2026-12-17T10:15:00+07:00")) / 60000,
  );
  return {
    label:
      remaining < 0
        ? `${-remaining}m overdue`
        : remaining < 60
          ? `${remaining}m left`
          : `${Math.floor(remaining / 60)}h ${remaining % 60}m left`,
    note: `${record.status === "Awaiting evidence" ? "Evidence" : "Review"} · ${record.dueAt.slice(11, 16)} ICT`,
    tone: remaining < 0 ? "error" : "warning",
  };
}
export const eligibleAppealRequests = (scope: string) =>
  requests.filter(
    (item) =>
      (scope === "All permitted members" || item.member === scope) &&
      item.action === "BLOCK" &&
      item.dispatch === "NOT_FORWARDED",
  );
