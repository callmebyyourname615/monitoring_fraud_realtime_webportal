import { caseFixtures } from "./case-fixtures";
import type { Case } from "./demo-data";

export const initialCaseFilters = {
  view: "All cases",
  severity: "All priorities",
  category: "All categories",
  owner: "All owners",
  status: "All statuses",
  sort: "priority",
};
export type CaseFilters = typeof initialCaseFilters;
export type CaseAction =
  | "create"
  | "assign"
  | "start"
  | "escalate"
  | "resolve"
  | "reopen"
  | "note"
  | "link"
  | "evidence";
export const caseActionLabels: Record<CaseAction, string> = {
  create: "Create case",
  assign: "Assign case",
  start: "Start investigation",
  escalate: "Escalate case",
  resolve: "Resolve case",
  reopen: "Reopen case",
  note: "Add investigation note",
  link: "Link transaction",
  evidence: "Add evidence reference",
};
export const caseMeta = (record: Case) =>
  caseFixtures.find((item) => item.id === record.id && item.member === record.member);
export function caseTarget(record: Case) {
  if (record.status === "Resolved")
    return { label: "Completed", note: "No follow-up pending", tone: "success" };
  const due = caseMeta(record)?.dueAt;
  if (!due) return { label: "No target", note: "Follow-up not scheduled", tone: "neutral" };
  const [hours, minutes] = due.split(":").map(Number);
  const remaining = hours * 60 + minutes - (10 * 60 + 15);
  return {
    label: remaining < 0 ? `${-remaining}m overdue` : `${remaining}m left`,
    note: `Review by ${due} ICT`,
    tone: remaining < 0 ? "error" : "warning",
  };
}
export const caseStatusTone = (status: string) =>
  status === "Resolved"
    ? "success"
    : status === "Reopened"
      ? "warning"
      : status === "Open"
        ? "neutral"
        : "primary";
