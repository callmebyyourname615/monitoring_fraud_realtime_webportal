import type { RelationshipFilters } from "./relationship-data";

export type RelationshipView = {
  focus: string;
  filters: RelationshipFilters;
  search: string;
  surface: "graph" | "list" | null;
};
export type RelationshipHistory = {
  context: string;
  past: RelationshipView[];
  present: RelationshipView;
  future: RelationshipView[];
};
const copyView = (view: RelationshipView): RelationshipView => ({
  ...view,
  filters: { ...view.filters },
});
export function initialRelationshipHistory(
  context: string,
  view: RelationshipView,
): RelationshipHistory {
  return { context, past: [], present: copyView(view), future: [] };
}
export function recordRelationshipView(
  history: RelationshipHistory,
  context: string,
  view: RelationshipView,
): RelationshipHistory {
  if (context !== history.context) return initialRelationshipHistory(context, view);
  if (JSON.stringify(history.present) === JSON.stringify(view)) return history;
  return {
    context,
    past: [...history.past, history.present].slice(-50),
    present: copyView(view),
    future: [],
  };
}
export function stepRelationshipHistory(
  history: RelationshipHistory,
  direction: "back" | "next",
): RelationshipHistory {
  if (direction === "back") {
    const previous = history.past.at(-1);
    return previous
      ? {
          ...history,
          past: history.past.slice(0, -1),
          present: previous,
          future: [history.present, ...history.future],
        }
      : history;
  }
  const next = history.future[0];
  return next
    ? {
        ...history,
        past: [...history.past, history.present],
        present: next,
        future: history.future.slice(1),
      }
    : history;
}
