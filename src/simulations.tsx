import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import { canManageLists, listDate } from "./list-data";
import "./lists.css";
import type { Ops } from "./operations";
import { Button, Icon, PageTitle } from "./portal-ui";
import {
  initialSimulationFilters,
  scopedSimulations,
  simulationResults,
  simulationTone,
  type SimulationAction,
  type SimulationFilters,
  type SimulationRecord,
} from "./simulation-data";
import SimulationDetail from "./simulation-detail";
import SimulationDialog from "./simulation-dialog";
import "./simulations.css";

export default function Simulations({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: SimulationFilters;
  setFilters: Dispatch<SetStateAction<SimulationFilters>>;
}) {
  const [dialog, setDialog] = useState<SimulationAction | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(o.id);
  const returning = useRef<{ id: string; scroll: number } | null>(null);
  const liveCore = Boolean(o.core?.active);
  const permitted = liveCore
    ? (o.core?.simulations ?? []).filter(
        (record) => o.scope === "All permitted members" || record.member === o.scope,
      )
    : scopedSimulations(o.scope);
  const run = permitted.find((record) => record.id === o.id);
  const q = o.search.trim().toLowerCase();
  const manage = canManageLists(o.person);
  const matches = permitted
    .filter(
      (record) =>
        (filters.status === "All states" || record.state === filters.status) &&
        [
          record.id,
          record.title,
          record.member,
          record.candidate,
          record.baseline ?? "",
          record.owner,
        ].some((value) => value.toLowerCase().includes(q)),
    )
    .sort((a, b) =>
      filters.sort === "created"
        ? a.createdAt.localeCompare(b.createdAt)
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  const reset = () => {
    o.setSearch("");
    setFilters({ ...initialSimulationFilters });
  };
  const update = (key: keyof SimulationFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const open = (event: MouseEvent<HTMLAnchorElement>, record: SimulationRecord) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    returning.current = { id: record.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
    o.go("Simulations", record.id);
  };
  const reference = (record: SimulationRecord) => (
    <a
      href={`#simulations/${record.id}`}
      className="ls-reference"
      data-simulation-link={record.id}
      onClick={(event) => open(event, record)}
    >
      {record.id}
      <Icon name="arrow" size={14} />
    </a>
  );
  const status = (record: SimulationRecord) => (
    <Pill
      tone={simulationTone(record.state)}
      icon={record.state === "Complete" ? "check" : record.state === "Queued" ? "clock" : "info"}
    >
      {record.state}
    </Pill>
  );
  const result = (record: SimulationRecord) => {
    const rows = simulationResults(record);
    return record.state === "Complete"
      ? `${rows.filter((row) => row.baseline !== row.candidate).length} / ${rows.length}`
      : "—";
  };
  useEffect(() => setDialog(null), [o.id, o.scope]);
  useLayoutEffect(() => {
    const saved = previous.current && !o.id ? returning.current : null;
    previous.current = o.id;
    if (!saved) return;
    let observer: MutationObserver | undefined;
    let frame = 0,
      attempts = 0;
    const restore = () => {
      const link = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-simulation-link]") ?? []),
      ].find(
        (element) => element.dataset.simulationLink === saved.id && element.getClientRects().length,
      );
      if (link && getComputedStyle(link).visibility === "hidden" && attempts++ < 120) {
        frame = requestAnimationFrame(restore);
        return;
      }
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      link?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(() => {
      const blocked = root.current?.closest('[aria-busy="true"]');
      if (!blocked) {
        restore();
        return;
      }
      observer = new MutationObserver(() => {
        if (blocked.getAttribute("aria-busy") !== "true") {
          observer?.disconnect();
          frame = requestAnimationFrame(restore);
        }
      });
      observer.observe(blocked, { attributes: true, attributeFilter: ["aria-busy"] });
    });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [o.id]);
  return (
    <div className="al-page ls-page sm-page workspace-minimal" ref={root}>
      {o.id ? (
        run ? (
          <SimulationDetail key={run.id} o={o} run={run} manage={manage} action={setDialog} />
        ) : (
          <div className="al-card al-unavailable">
            <Icon name="shield" size={28} />
            <h1>Record unavailable in this scope</h1>

            <Button onClick={() => o.go("Simulations")}>Return to simulations</Button>
          </div>
        )
      ) : (
        <>
          <PageTitle
            title="Simulations"

            action={
              manage && (
                <Button primary onClick={() => setDialog("new")}>
                  <Icon name="play" size={16} />
                  Preview comparison
                </Button>
              )
            }
          />

          <div className="al-metrics" data-portal-reveal>
            {[
              {
                label: "Stored comparisons",
                status: "All states",
                tone: "neutral",
                icon: "layers",
                note: "Within the selected member scope",
              },
              {
                label: "Completed",
                status: "Complete",
                tone: "success",
                icon: "check",
                note: "Stored results ready to inspect",
              },
              {
                label: "Queued",
                status: "Queued",
                tone: "primary",
                icon: "clock",
                note: "Static example · Not processing",
              },
              {
                label: "Needs data",
                status: "Needs data",
                tone: "warning",
                icon: "info",
                note: "Required evidence is missing",
              },
            ].map((metric) => (
              <button
                key={metric.label}
                className={`al-metric al-tone-${metric.tone}`}
                onClick={() => {
                  o.setSearch("");
                  setFilters({ ...initialSimulationFilters, status: metric.status });
                }}
              >
                <span>
                  {metric.label}
                  <Icon name={metric.icon} size={18} />
                </span>
                <strong>
                  {
                    permitted.filter(
                      (record) => metric.status === "All states" || record.state === metric.status,
                    ).length
                  }
                </strong>
              </button>
            ))}
          </div>

          <Card title="Simulation library">
            <div className="sm-filters">
              <label className="al-field ls-search">
                <span>Search simulations</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    value={o.search}
                    onChange={(event) => o.setSearch(event.target.value)}
                    placeholder="Run ID, policy, member or title"
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member scope</span>
                <select
                  aria-label="Member scope"
                  value={o.scope}
                  onChange={(event) => o.changeScope(event.target.value)}
                >
                  {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Simulation status</span>
                <select
                  aria-label="Simulation status"
                  value={filters.status}
                  onChange={(event) => update("status", event.target.value)}
                >
                  {["All states", "Complete", "Queued", "Needs data"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Sort simulations</span>
                <select
                  aria-label="Sort simulations"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="updated">Recently updated</option>
                  <option value="created">Oldest first</option>
                </select>
              </label>
            </div>
            <div className="sm-result-count">
              <span>{matches.length} matching simulations</span>
              <Button onClick={reset}>Reset filters</Button>
            </div>
            {matches.length ? (
              <>
                <div className="sm-table-wrap">
                  <table className="sm-table">
                    <caption>
                      Scoped simulation runs · Changed / comparable counts apply only to completed
                      results
                    </caption>
                    <thead>
                      <tr>
                        {[
                          "Run / comparison",
                          "Status",
                          "Policy revisions",
                          "Member",
                          "Changed / comparable",
                          "Updated",
                        ].map((label) => (
                          <th scope="col" key={label}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((record) => (
                        <tr key={record.id}>
                          <td>
                            {reference(record)}
                            <strong>{record.title}</strong>
                            <small>{ownerName(record.owner)}</small>
                          </td>
                          <td>{status(record)}</td>
                          <td>
                            <strong>
                              {record.baseline ? `${record.baseline} r1` : "No baseline"} →{" "}
                              {record.candidate} r{record.revision}
                            </strong>
                            <small>{record.sourceIds.length} pinned inputs</small>
                          </td>
                          <td>
                            <Pill>{record.member}</Pill>
                          </td>
                          <td>
                            <strong>{result(record)}</strong>
                            <small>
                              {record.state === "Complete"
                                ? "Hypothetical changes"
                                : "Not evaluated"}
                            </small>
                          </td>
                          <td>
                            <time>{listDate(record.updatedAt, true)}</time>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="sm-mobile-list">
                  {matches.map((record) => (
                    <article key={record.id}>
                      <div>
                        {reference(record)}
                        {status(record)}
                      </div>
                      <h3>{record.title}</h3>
                      <p>
                        {record.member} · {record.baseline ?? "No baseline"} → {record.candidate} r
                        {record.revision}
                      </p>
                      <dl>
                        <div>
                          <dt>Changed / comparable</dt>
                          <dd>{result(record)}</dd>
                        </div>
                        <div>
                          <dt>Pinned inputs</dt>
                          <dd>{record.sourceIds.length}</dd>
                        </div>
                      </dl>
                      <time>{listDate(record.updatedAt, true)}</time>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="al-unavailable">
                <Icon name="search" size={26} />
                <h2>No matching simulations</h2>

                <Button onClick={reset}>Reset filters</Button>
              </div>
            )}
          </Card>
        </>
      )}
      {dialog && (
        <SimulationDialog
          kind={dialog}
          run={run}
          scope={o.scope}
          close={() => setDialog(null)}
          preview={() => {
            setDialog(null);
            o.announce(
              `${{ new: "Comparison", rerun: "Rerun", cancel: "Cancellation" }[dialog]} preview only. No runs, policies or payments were changed.`,
              "info",
            );
          }}
        />
      )}
    </div>
  );
}
