import { requests, type Person } from "./demo-data";
export const validationStates = [
  "Matched",
  "Unmatched",
  "Duplicate",
  "Conflicting",
  "Incomplete",
] as const;
export type ValidationState = (typeof validationStates)[number];
export type ReportRow = {
  id: string;
  status: ValidationState;
  requestId: string;
  ref: string;
  time: string;
  amount: number | null;
  currency: string;
  claim: string;
  note: string;
  duplicateOf?: string;
};
export type ReportBatch = {
  id: string;
  member: string;
  title: string;
  status: "Needs attention" | "Review complete";
  received: string;
  revision: number;
  file: string;
  digest: string;
  reporter: string;
  reviewer: string;
  rows: ReportRow[];
  history: { at: string; title: string; text: string; visibility: "shared" | "internal" }[];
};
export const reportBatches: ReportBatch[] = [
  {
    id: "REP-BATCH-01",
    member: "TEST_A",
    title: "Payment review intake",
    status: "Needs attention",
    received: "2026-12-17T10:10:00",
    revision: 1,
    file: "test-a-review-demo.csv",
    digest: "EX-01 · Illustrative digest",
    reporter: "MB-03",
    reviewer: "AN-01",
    rows: [
      {
        id: "ROW-A01",
        status: "Matched",
        requestId: "Q-01",
        ref: "DEMO-201",
        time: "10:01:00",
        amount: 2430000,
        currency: "LAK",
        claim: "Member claims legitimate activity",
        note: "Identity fields match the TEST_A request. This claim does not verify a fraud label or confirm a successful payment.",
      },
      {
        id: "ROW-A02",
        status: "Unmatched",
        requestId: "Q-99",
        ref: "DEMO-999",
        time: "10:07:00",
        amount: 90000,
        currency: "LAK",
        claim: "Member requests a status review",
        note: "No request with this scoped identity exists in the fixed portal fixture.",
      },
      {
        id: "ROW-A03",
        status: "Duplicate",
        requestId: "Q-01",
        ref: "DEMO-201",
        time: "10:01:00",
        amount: 2430000,
        currency: "LAK",
        claim: "Member claims legitimate activity",
        duplicateOf: "ROW-A01",
        note: "Repeats ROW-A01 in the same batch revision. It is counted as a received row, not a second report or payment.",
      },
      {
        id: "ROW-A04",
        status: "Conflicting",
        requestId: "Q-02",
        ref: "DEMO-202",
        time: "10:02:00",
        amount: 820000,
        currency: "LAK",
        claim: "Member reports FAILED",
        note: "The submitted financial claim differs from the stored SUCCESS outcome. Neither record is overwritten.",
      },
      {
        id: "ROW-A05",
        status: "Incomplete",
        requestId: "",
        ref: "DEMO-203",
        time: "",
        amount: null,
        currency: "LAK",
        claim: "Confirmation not supplied",
        note: "Request ID, time and amount are missing. A reference alone does not establish a match.",
      },
    ],
    history: [
      {
        at: "2026-12-17T10:10:00",
        title: "Sample batch received",
        text: "Five synthetic rows were recorded in the fixed intake fixture.",
        visibility: "shared",
      },
      {
        at: "2026-12-17T10:11:00",
        title: "Validation summary prepared",
        text: "One row in each validation category. No report claim was promoted to a verified label.",
        visibility: "shared",
      },
      {
        at: "2026-12-17T10:12:00",
        title: "Internal follow-up noted",
        text: "The conflicting financial claim requires independent supporting evidence.",
        visibility: "internal",
      },
    ],
  },
  {
    id: "REP-BATCH-02",
    member: "TEST_B",
    title: "Member outcome intake",
    status: "Needs attention",
    received: "2026-12-17T10:12:00",
    revision: 1,
    file: "test-b-outcomes-demo.csv",
    digest: "EX-02 · Illustrative digest",
    reporter: "TEST_B demo staff",
    reviewer: "Unassigned",
    rows: [
      {
        id: "ROW-B01",
        status: "Matched",
        requestId: "Q-04",
        ref: "DEMO-201",
        time: "10:04:00",
        amount: 500000,
        currency: "LAK",
        claim: "Member reports SUCCESS",
        note: "Matched within TEST_B. The same reference in another bank is a different request.",
      },
      {
        id: "ROW-B02",
        status: "Incomplete",
        requestId: "",
        ref: "DEMO-204",
        time: "",
        amount: null,
        currency: "LAK",
        claim: "Confirmation not supplied",
        note: "Required identity fields are missing. No gateway record is inferred.",
      },
    ],
    history: [
      {
        at: "2026-12-17T10:12:00",
        title: "Sample batch received",
        text: "Two synthetic member rows were received for review.",
        visibility: "shared",
      },
    ],
  },
  {
    id: "REP-BATCH-03",
    member: "TEST_A",
    title: "Reviewed outcome examples",
    status: "Review complete",
    received: "2026-12-17T10:08:00",
    revision: 2,
    file: "test-a-reviewed-demo.csv",
    digest: "EX-03 · Illustrative digest",
    reporter: "MB-03",
    reviewer: "SUP-02",
    rows: [
      {
        id: "ROW-A06",
        status: "Matched",
        requestId: "Q-05",
        ref: "DEMO-205",
        time: "10:05:00",
        amount: 200000,
        currency: "LAK",
        claim: "Member reports FAILED",
        note: "Financial context agrees with the stored outcome. No verified fraud disposition is supplied.",
      },
      {
        id: "ROW-A07",
        status: "Matched",
        requestId: "Q-06",
        ref: "DEMO-206",
        time: "10:06:00",
        amount: 300000,
        currency: "LAK",
        claim: "Member reports SUCCESS",
        note: "Identity fields and financial context agree. Review completion does not verify a fraud label.",
      },
    ],
    history: [
      {
        at: "2026-12-17T10:08:00",
        title: "Sample batch received",
        text: "The revision contains two scoped outcome examples.",
        visibility: "shared",
      },
      {
        at: "2026-12-17T10:14:00",
        title: "Sample review completed",
        text: "Intake review is complete. Historical gateway decisions and label stores remain unchanged.",
        visibility: "shared",
      },
    ],
  },
];
export const reportTone = (state: string) =>
  state === "Matched" || state === "Review complete"
    ? "success"
    : state === "Conflicting"
      ? "error"
      : state === "Duplicate"
        ? "neutral"
        : "warning";
export const scopedReportBatches = (scope: string) =>
  reportBatches.filter((batch) => scope === "All permitted members" || batch.member === scope);
export const reportCounts = (rows: ReportRow[]) =>
  validationStates.map((state) => ({
    state,
    count: rows.filter((row) => row.status === state).length,
  }));
export function reportRequest(batch: ReportBatch, row: ReportRow) {
  if (!["Matched", "Conflicting"].includes(row.status)) return undefined;
  return requests.find(
    (request) =>
      request.member === batch.member &&
      request.id === row.requestId &&
      request.ref === row.ref &&
      request.time === row.time &&
      request.amount === row.amount &&
      row.currency === "LAK",
  );
}
export const canPreviewReports = (person: Person) =>
  person.id === "MB-03" ||
  (person.id === "AN-01" && ["Analyst", "Supervisor"].includes(person.role)) ||
  (person.id === "SUP-02" && person.role === "Supervisor");
export const initialReportFilters = { status: "All states", sort: "newest" };
export type ReportFilters = typeof initialReportFilters;
