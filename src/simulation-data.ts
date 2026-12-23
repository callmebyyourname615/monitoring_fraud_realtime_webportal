import { requests } from "./demo-data";

export type SimulationState = "Complete" | "Queued" | "Needs data";
export type SimulationAction = "new" | "rerun" | "cancel";
export type SimulationRecord = {
  id: string;
  title: string;
  member: string;
  state: SimulationState;
  candidate: string;
  revision: number;
  baseline: string | null;
  owner: string;
  createdAt: string;
  updatedAt: string;
  sourceIds: string[];
  description: string;
  history: { at: string; title: string; text: string }[];
};
const inputA = ["Q-01", "Q-02", "Q-03", "Q-05", "Q-06"];
export const simulations: SimulationRecord[] = [
  {
    id: "SIM-P08",
    title: "Attempt-frequency comparison",
    member: "TEST_A",
    state: "Complete",
    candidate: "P-08",
    revision: 1,
    baseline: "P-07",
    owner: "AN-01",
    createdAt: "2026-12-17T10:11:00",
    updatedAt: "2026-12-17T10:12:00",
    sourceIds: inputA,
    description:
      "Compare two eligible shadow requests in the fixed TEST_A snapshot. Candidate outcomes are illustrative stored results.",
    history: [
      {
        at: "10:11 ICT",
        title: "Input snapshot pinned",
        text: "Five TEST_A request IDs were pinned; two shadow requests have comparable outcomes.",
      },
      {
        at: "10:12 ICT",
        title: "Comparison fixture recorded",
        text: "One hypothetical decision differs. Actual gateway decisions and core outcomes remain unchanged.",
      },
    ],
  },
  {
    id: "SIM-P09",
    title: "Amount-context readiness review",
    member: "TEST_B",
    state: "Needs data",
    candidate: "P-09",
    revision: 2,
    baseline: null,
    owner: "AN-01",
    createdAt: "2026-12-17T10:13:00",
    updatedAt: "2026-12-17T10:13:00",
    sourceIds: ["Q-04"],
    description:
      "A separate TEST_B scenario has no supplied approved baseline or executable candidate evidence. Results are unavailable.",
    history: [
      {
        at: "10:13 ICT",
        title: "Readiness check recorded",
        text: "The TEST_B scenario is held because an in-scope approved baseline and required history are missing.",
      },
    ],
  },
  {
    id: "SIM-P08-Q",
    title: "Queued comparison example",
    member: "TEST_A",
    state: "Queued",
    candidate: "P-08",
    revision: 1,
    baseline: "P-07",
    owner: "AN-01",
    createdAt: "2026-12-17T10:14:00",
    updatedAt: "2026-12-17T10:14:00",
    sourceIds: inputA,
    description:
      "A static queued example with a pinned input list. Evaluation has not started and no results are available.",
    history: [
      {
        at: "10:14 ICT",
        title: "Queued example prepared",
        text: "The sample remains queued. No worker, live queue or policy engine is connected.",
      },
    ],
  },
];
export const comparisonRows = [
  {
    requestId: "Q-02",
    baseline: "BLOCK",
    candidate: "MONITOR",
    reason: "The illustrative candidate changes the hypothetical action from block to monitor.",
  },
  {
    requestId: "Q-06",
    baseline: "MONITOR",
    candidate: "MONITOR",
    reason: "Both stored hypothetical actions remain monitor.",
  },
];
export const scopedSimulations = (scope: string) =>
  simulations.filter((run) => scope === "All permitted members" || run.member === scope);
export const simulationInputs = (run: SimulationRecord) =>
  requests.filter((request) => request.member === run.member && run.sourceIds.includes(request.id));
export const simulationResults = (run: SimulationRecord) =>
  run.state === "Complete"
    ? comparisonRows.filter((row) => run.sourceIds.includes(row.requestId))
    : [];
export const simulationTone = (state: SimulationState) =>
  state === "Complete" ? "success" : state === "Needs data" ? "warning" : "primary";
export const initialSimulationFilters = { status: "All states", sort: "updated" };
export type SimulationFilters = typeof initialSimulationFilters;
export const simulationActionLabels: Record<SimulationAction, string> = {
  new: "Preview comparison",
  rerun: "Preview rerun",
  cancel: "Preview cancellation",
};
