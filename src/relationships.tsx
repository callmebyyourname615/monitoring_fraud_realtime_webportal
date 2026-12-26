import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { buildAccounts, requestValue, resolveAccount, successfulRequests } from "./account-data";
import { AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import { gsap, motion, Skeleton, useGSAP } from "./animation";
import { canSee, outcome } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Icon, lak, PageTitle } from "./portal-ui";
import {
  initialRelationshipFilters,
  relationshipRows,
  relationshipStatus,
  type RelationshipFilters,
} from "./relationship-data";
import RelationshipEvidence from "./relationship-evidence";
import {
  initialRelationshipHistory,
  recordRelationshipView,
  stepRelationshipHistory,
  type RelationshipView,
} from "./relationship-history";
import "./relationships.css";

const RelationshipGraph = lazy(() => import("./relationship-graph"));

export default function Relationships({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: RelationshipFilters;
  setFilters: Dispatch<SetStateAction<RelationshipFilters>>;
}) {
  const { id, go, search, setSearch, scope, store } = o;
  const accounts = buildAccounts(o.allRows).sort(
    (a, b) => a.member.localeCompare(b.member) || a.token.localeCompare(b.token),
  );
  const focus = id ? resolveAccount(accounts, id) : undefined;
  const [surface, setSurface] = useState<"graph" | "list" | null>(null);
  const [compact, setCompact] = useState(() => matchMedia("(max-width: 650px)").matches);
  const root = useRef<HTMLDivElement>(null);
  const inspector = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = matchMedia("(max-width: 650px)");
    const sync = () => setCompact(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const graphVisible = surface ? surface === "graph" : !compact;
  const rows = relationshipRows(o.rows, store, filters, focus, search);
  const nodes = buildAccounts(rows);
  const selected = rows.find((row) => row.id === filters.selected) ?? rows[0];
  // In live/high-volume views without a focused account, render one transaction at a time so the graph stays readable;
  // when focusing a specific account, cap to the 12 most recent linked requests.
  const graphRows = focus
    ? rows.slice(-12)
    : o.core?.active || rows.length > 10
      ? selected
        ? [selected]
        : []
      : rows;
  const historyContext = JSON.stringify([o.person.id, scope, o.observationWindow]);
  const currentView: RelationshipView = {
    focus: id ?? "",
    filters: { ...filters, selected: selected?.id ?? "" },
    search,
    surface,
  };
  const [viewHistory, setViewHistory] = useState(() =>
    initialRelationshipHistory(historyContext, currentView),
  );
  useLayoutEffect(() => {
    setViewHistory((previous) => recordRelationshipView(previous, historyContext, currentView));
  }, [id, filters, search, surface, historyContext, selected?.id]);
  const stepView = (direction: "back" | "next") => {
    if (viewHistory.context !== historyContext) return;
    const next = stepRelationshipHistory(viewHistory, direction);
    if (next === viewHistory) return;
    setViewHistory(next);
    setFilters({ ...next.present.filters });
    setSearch(next.present.search);
    setSurface(next.present.surface);
    if ((id ?? "") !== next.present.focus) go("Relationships", next.present.focus || undefined);
  };
  const success = successfulRequests(rows, store);
  const previousSelection = useRef(`${focus?.id ?? ""}:${selected?.id ?? ""}`);
  useGSAP(
    () => {
      const selection = `${focus?.id ?? ""}:${selected?.id ?? ""}`;
      if (selection === previousSelection.current) return;
      previousSelection.current = selection;
      const media = gsap.matchMedia();
      media.add(motion.media.motion, () => {
        const panel = inspector.current?.firstElementChild;
        if (panel)
          gsap.fromTo(
            panel,
            { opacity: 0.65 },
            {
              opacity: 1,
              duration: motion.interaction.duration * 1.5,
              ease: motion.ease.standard,
              overwrite: "auto",
              clearProps: "opacity",
            },
          );
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [focus?.id, selected?.id], revertOnUpdate: true },
  );
  const update = <K extends keyof RelationshipFilters>(key: K, value: RelationshipFilters[K]) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const changeFocus = (value: string) => {
    if (value === (focus?.id ?? "")) return;
    setFilters((previous) => ({ ...previous, direction: "All directions", selected: "" }));
    go("Relationships", value || undefined);
  };
  const reset = () => {
    setSearch("");
    setFilters({ ...initialRelationshipFilters });
    go("Relationships");
  };
  const active =
    !!search.trim() ||
    !!focus ||
    filters.mode !== "All requests" ||
    filters.outcome !== "All outcomes" ||
    filters.direction !== "All directions";
  if (id && !focus)
    return (
      <div className="al-page rl-page workspace-minimal">
        <Button className="w-fit" onClick={() => go("Relationships")}>
          <Icon name="left" size={16} />
          Back to relationships
        </Button>
        <div className="al-card al-unavailable">
          <Icon name="shield" size={28} />
          <h1>Record unavailable in this scope</h1>

          <Button onClick={() => go("Relationships")}>Return to relationships</Button>
        </div>
      </div>
    );
  return (
    <div ref={root} className="al-page rl-page workspace-minimal">
      <PageTitle
        title="Relationships"

        action={
          canSee(o.person, "Accounts") ? (
            focus ? (
              <Button onClick={() => go("Accounts", focus.id)}>
                Open {focus.token} profile
                <Icon name="arrow" size={16} />
              </Button>
            ) : (
              <Button onClick={() => go("Accounts")}>
                <Icon name="graph" size={16} />
                Account directory
              </Button>
            )
          ) : undefined
        }
      />

      <section className="al-card rl-controls" aria-label="Relationship filters">
        <div className="rl-mode-row">
          <div role="group" aria-label="Relationship data mode">
            {["All requests", "Known successful"].map((mode) => (
              <button
                key={mode}
                aria-pressed={filters.mode === mode}
                onClick={() =>
                  setFilters((previous) => ({
                    ...previous,
                    mode,
                    outcome: "All outcomes",
                    selected: "",
                    zoom: 1,
                  }))
                }
              >
                <Icon name={mode === "All requests" ? "graph" : "check"} size={16} />
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="rl-filters">
          <label className="al-field">
            <span>Member scope</span>
            <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
              {(o.core?.active
                ? ["All permitted members", ...o.core.members]
                : ["All permitted members", "TEST_A", "TEST_B"]
              ).map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="al-field">
            <span>Request</span>
            <select
              value={selected?.id ?? ""}
              disabled={!rows.length}
              onChange={(event) => update("selected", event.target.value)}
            >
              {rows.slice(0, 100).map((row) => (
                <option value={row.id} key={row.id}>
                  {row.id} · {row.member} → {row.receiver} ({lak(row.amount)})
                </option>
              ))}
            </select>
          </label>
          <label className="al-field">
            <span>Focus account</span>
            <select value={focus?.id ?? ""} onChange={(event) => changeFocus(event.target.value)}>
              <option value="">All observed accounts</option>
              {accounts.slice(0, 200).map((account) => (
                <option value={account.id} key={account.id}>
                  {account.token} · {account.member}
                </option>
              ))}
            </select>
          </label>
          {!o.core?.active && (
            <label className="al-field">
              <span>Observation window</span>
              <select
                value={o.observationWindow}
                onChange={(event) => o.onObservationWindowChange(event.target.value)}
              >
                {["09:15–10:15 ICT", "10:04–10:15 ICT"].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          )}
          <label className="al-field">
            <span>Direction</span>
            <select
              value={focus ? filters.direction : "All directions"}
              disabled={!focus}
              onChange={(event) => update("direction", event.target.value)}
            >
              {["All directions", "Outgoing", "Incoming"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="al-field">
            <span>Core outcome</span>
            <select
              value={filters.mode === "Known successful" ? "SUCCESS" : filters.outcome}
              disabled={filters.mode === "Known successful"}
              onChange={(event) => update("outcome", event.target.value)}
            >
              {["All outcomes", "SUCCESS", "UNKNOWN", "FAILED", "Not applicable"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="al-field rl-search">
            <span>Search evidence</span>
            <div>
              <Icon name="search" size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Request, reference or token"
              />
            </div>
          </label>
        </div>
      </section>
      <div data-portal-reveal className="al-metrics rl-metrics">
        {[
          {
            label: "Visible requests",
            value: rows.length,
            note: "One directed link per request",
            icon: "arrow",
            tone: "primary",
          },
          {
            label: "Connected accounts",
            value: nodes.length,
            note: "Member scope + account token",
            icon: "graph",
            tone: "primary",
          },
          {
            label: "Unknown core outcomes",
            value: rows.filter((row) => outcome(row, store) === "UNKNOWN").length,
            note: "Awaiting financial confirmation",
            icon: "clock",
            tone: "warning",
          },
          {
            label: "Known successful",
            value: success.length,
            note: "Stored SUCCESS · All modes",
            icon: "check",
            tone: "success",
          },
        ].map((item) => (
          <div className={`al-metric al-tone-${item.tone}`} key={item.label}>
            <span>
              {item.label}
              <Icon name={item.icon} size={18} />
            </span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>
      <div className="rl-workspace">
        <div className="rl-main">
          <section className="al-card rl-map-card" aria-labelledby="relationship-map-title">
            <div className="al-card-heading">
              <div>
                <h2 id="relationship-map-title">Directed request map</h2>
              </div>
              <div
                className="rl-surface-toggle"
                role="group"
                aria-label="Relationship presentation"
              >
                <button aria-pressed={graphVisible} onClick={() => setSurface("graph")}>
                  <Icon name="graph" size={15} />
                  Graph
                </button>
                <button aria-pressed={!graphVisible} onClick={() => setSurface("list")}>
                  <Icon name="list" size={15} />
                  Evidence list
                </button>
              </div>
            </div>
            <div className="rl-graph-tools">
              {graphVisible && (
                <span>
                  <i className="rl-node-sender" />
                  Sender
                  <span className="rl-role-circle" />
                  Recipient
                </span>
              )}
              <div className="rl-view-controls">
                <div
                  className="rl-history-controls"
                  role="group"
                  aria-label="Relationship view history"
                >
                  <Button
                    aria-label="Back one step"
                    disabled={viewHistory.context !== historyContext || !viewHistory.past.length}
                    onClick={() => stepView("back")}
                  >
                    <Icon name="left" size={16} />
                  </Button>
                  <Button
                    aria-label="Next one step"
                    disabled={viewHistory.context !== historyContext || !viewHistory.future.length}
                    onClick={() => stepView("next")}
                  >
                    <Icon name="right" size={16} />
                  </Button>
                </div>
                {graphVisible && (
                  <div className="rl-zoom-controls">
                    <Button
                      aria-label="Zoom out graph"
                      disabled={filters.zoom <= 0.75 || !rows.length}
                      onClick={() => update("zoom", Math.max(0.75, filters.zoom - 0.25))}
                    >
                      −
                    </Button>
                    <span>{Math.round(filters.zoom * 100)}%</span>
                    <Button
                      aria-label="Zoom in graph"
                      disabled={filters.zoom >= 2 || !rows.length}
                      onClick={() => update("zoom", Math.min(2, filters.zoom + 0.25))}
                    >
                      +
                    </Button>
                    <Button onClick={() => update("zoom", 1)} disabled={filters.zoom === 1}>
                      Fit view
                    </Button>
                  </div>
                )}
              </div>
            </div>
            {rows.length ? (
              graphVisible ? (
                <>
                  <Suspense
                    fallback={
                      <div
                        aria-busy="true"
                        aria-label="Loading relationship graph"
                        className="rl-chart-loading"
                      >
                        <Skeleton className="h-96" />
                      </div>
                    }
                  >
                    <RelationshipGraph
                      rows={graphRows}
                      store={store}
                      focusId={focus?.id}
                      selectedId={selected?.id ?? ""}
                      zoom={filters.zoom}
                      onSelect={(selection) => {
                        if (selection.kind === "node") changeFocus(selection.id);
                        else update("selected", selection.id);
                      }}
                    />
                  </Suspense>
                </>
              ) : (
                <div className="rl-list-intro">
                  <Icon name="list" size={23} />
                </div>
              )
            ) : (
              <div className="rl-empty">
                <Icon name="search" size={28} />
                <h3>No requests match this view</h3>

                <Button onClick={reset}>Reset view</Button>
              </div>
            )}
            <div className="rl-legend">
              <span>
                <i className="rl-line-success" />
                Success
              </span>
              <span>
                <i className="rl-line-unknown" />
                Unknown
              </span>
              <span>
                <i className="rl-line-blocked" />
                Blocked · Not forwarded
              </span>
              <span>
                <i className="rl-line-failed" />
                Failed
              </span>
            </div>
            <div className="rl-map-summary">
              <div>
                <span>Visible request value</span>
                <strong>{lak(requestValue(rows))}</strong>
              </div>
              <div>
                <span>Known successful value</span>
                <strong>{lak(requestValue(success))}</strong>
              </div>
            </div>
          </section>
          <section className="al-card rl-supporting" aria-labelledby="relationship-evidence-title">
            <div className="al-card-heading">
              <div>
                <h2 id="relationship-evidence-title">Supporting requests</h2>
              </div>
              {active && <Button onClick={reset}>Reset view</Button>}
            </div>
            <div className="rl-list-result" role="status">
              {rows.length} scoped {rows.length === 1 ? "request" : "requests"}
              {selected ? ` · Inspecting ${selected.id}` : ""}
            </div>
            <ul className="rl-evidence-list">
              {rows.map((row) => {
                const status = relationshipStatus(row, store);
                return (
                  <li key={row.id}>
                    <button
                      data-relationship-request={row.id}
                      aria-pressed={selected?.id === row.id}
                      aria-label={`Inspect ${row.id}, ${row.member}`}
                      onClick={() => update("selected", row.id)}
                    >
                      <div className="rl-request-top">
                        <strong>{row.id}</strong>
                        <Pill
                          tone={status.tone}
                          icon={
                            status.label === "Blocked"
                              ? "ban"
                              : status.label === "Success"
                                ? "check"
                                : "info"
                          }
                        >
                          {status.label}
                        </Pill>
                        <span>
                          {row.member} · {row.time} ICT
                        </span>
                      </div>
                      <div className="rl-request-path">
                        <span>
                          {row.sender}
                          <Icon name="arrow" size={16} />
                          {row.receiver}
                        </span>
                        <strong>{lak(row.amount)}</strong>
                      </div>
                      <div className="rl-request-bottom">
                        <span>
                          {row.ref} · {row.mode}
                        </span>
                        <span>
                          Gateway {row.action} · Core {outcome(row, store)}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
              {!rows.length && (
                <li className="rl-list-empty">No supporting requests in this view.</li>
              )}
            </ul>
          </section>
        </div>
        <aside ref={inspector} className="rl-inspector" aria-label="Selected request evidence">
          <RelationshipEvidence o={o} row={selected} />
        </aside>
      </div>
    </div>
  );
}
