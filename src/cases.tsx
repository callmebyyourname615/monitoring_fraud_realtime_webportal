import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from "react";
import { canManageAlerts, ownerName } from "./alert-data";
import { AlertPill as CasePill } from "./alert-ui";
import "./alerts.css";
import {
  caseActionLabels,
  caseMeta,
  caseStatusTone,
  caseTarget,
  initialCaseFilters,
  type CaseAction,
  type CaseFilters,
} from "./case-data";
import CaseDetail from "./case-detail";
import CaseActionDialog from "./case-dialog";
import "./cases.css";
import type { Case } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Icon, PageTitle } from "./portal-ui";

export default function Cases({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: CaseFilters;
  setFilters: Dispatch<SetStateAction<CaseFilters>>;
}) {
  const { id, scope, store, person, search, setSearch, go } = o;
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(id);
  const returning = useRef<{ id: string; scroll: number } | null>(null);
  const [dialog, setDialog] = useState<CaseAction | null>(null);
  useEffect(() => setDialog(null), [id]);
  const manage = canManageAlerts(person);
  const permitted = store.cases.filter(
    (record) => scope === "All permitted members" || record.member === scope,
  );
  const record = permitted.find((item) => item.id === id);
  const active = permitted.filter((item) => item.status !== "Resolved");
  const q = search.trim().toLowerCase();
  const viewMatches = (item: Case, view: string) =>
    view === "All cases" ||
    (view === "Active cases" && item.status !== "Resolved") ||
    (view === "My cases" && item.owner === person.id && item.status !== "Resolved") ||
    (view === "Unassigned" && item.owner === "Unassigned" && item.status !== "Resolved") ||
    (view === "Overdue" && caseTarget(item).tone === "error") ||
    item.status === view;
  const matches = permitted
    .filter(
      (item) =>
        [
          item.id,
          item.title,
          item.member,
          item.category,
          item.source,
          ownerName(item.owner),
          ...item.links,
        ].some((value) => value.toLowerCase().includes(q)) &&
        viewMatches(item, filters.view) &&
        (filters.severity === "All priorities" || item.severity === filters.severity) &&
        (filters.category === "All categories" || item.category === filters.category) &&
        (filters.status === "All statuses" || item.status === filters.status) &&
        (filters.owner === "All owners" || item.owner === filters.owner),
    )
    .sort((a, b) => {
      const date = (caseMeta(b)?.updatedAt ?? "").localeCompare(caseMeta(a)?.updatedAt ?? "");
      if (filters.sort === "updated") return date;
      if (filters.sort === "oldest")
        return (caseMeta(a)?.createdAt ?? "").localeCompare(caseMeta(b)?.createdAt ?? "");
      return (
        Number(a.status === "Resolved") - Number(b.status === "Resolved") ||
        ["High", "Medium", "Low"].indexOf(a.severity) -
          ["High", "Medium", "Low"].indexOf(b.severity) ||
        date
      );
    });
  const updateFilter = (key: keyof CaseFilters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const reset = () => {
    setSearch("");
    setFilters({ ...initialCaseFilters });
  };
  const filtered =
    !!q ||
    filters.view !== "All cases" ||
    filters.severity !== "All priorities" ||
    filters.category !== "All categories" ||
    filters.status !== "All statuses" ||
    filters.owner !== "All owners";
  const metric = (values: Partial<CaseFilters>) => {
    setSearch("");
    setFilters({ ...initialCaseFilters, ...values });
  };
  const open = (event: MouseEvent<HTMLAnchorElement>, item: Case) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    returning.current = { id: item.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
    go("Cases", item.id);
  };
  useLayoutEffect(() => {
    const saved = previous.current && !id ? returning.current : null;
    previous.current = id;
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      [...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-case-link]") ?? [])]
        .find((element) => element.dataset.caseLink === saved.id && element.getClientRects().length)
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  const refLink = (item: Case) => (
    <a
      href={`#cases/${item.id}`}
      className="cs-record-link"
      data-case-link={item.id}
      aria-label={`Open ${item.id}, ${item.member}`}
      onClick={(event) => open(event, item)}
    >
      {item.id}
      <Icon name="right" size={14} />
    </a>
  );
  const priority = (item: Case) => (
    <CasePill
      tone={item.severity === "High" ? "error" : item.severity === "Medium" ? "warning" : "neutral"}
      icon="shield"
    >
      {item.severity}
    </CasePill>
  );
  const status = (item: Case) => (
    <CasePill
      tone={caseStatusTone(item.status)}
      icon={
        item.status === "Resolved" ? "check" : item.status === "Reopened" ? "refresh" : "briefcase"
      }
    >
      {item.status}
    </CasePill>
  );
  const target = (item: Case) => {
    const due = caseTarget(item);
    return (
      <div className={`cs-target al-tone-${due.tone}`}>
        <span>
          <Icon name={item.status === "Resolved" ? "check" : "clock"} size={14} />
          {due.label}
        </span>
      </div>
    );
  };
  const owner = (item: Case) => (
    <span className="cs-owner">
      <i>{item.owner === "Unassigned" ? "—" : item.owner === "AN-01" ? "AN" : "SU"}</i>
      <span>
        {ownerName(item.owner)}
        <small>{item.owner === "Unassigned" ? "Needs an owner" : item.owner}</small>
      </span>
    </span>
  );
  return (
    <div ref={root} className="al-page cs-page workspace-minimal">
      {id ? (
        record ? (
          <CaseDetail
            key={record.id}
            o={o}
            record={record}
            siblings={matches}
            manage={manage}
            action={setDialog}
          />
        ) : (
          <>
            <Button className="w-fit" onClick={() => go("Cases")}>
              <Icon name="left" size={16} />
              Back to cases
            </Button>
            <div className="al-card al-unavailable">
              <Icon name="shield" size={28} />
              <h1>Record unavailable in this scope</h1>

              <Button onClick={() => go("Cases")}>Return to cases</Button>
            </div>
          </>
        )
      ) : (
        <>
          <PageTitle
            title="Cases"

            action={
              manage && (
                <Button primary onClick={() => setDialog("create")}>
                  <Icon name="briefcase" size={17} />
                  Create case
                </Button>
              )
            }
          />

          <div data-portal-reveal className="al-metrics">
            {[
              {
                label: "Active investigations",
                value: active.length,
                note: "Open, assigned or in review",
                icon: "briefcase",
                tone: "primary",
                run: () => metric({ view: "Active cases" }),
              },
              {
                label: "High priority",
                value: active.filter((item) => item.severity === "High").length,
                note: "Requires focused review",
                icon: "shield",
                tone: "error",
                run: () => metric({ severity: "High" }),
              },
              {
                label: "Overdue follow-ups",
                value: active.filter((item) => caseTarget(item).tone === "error").length,
                note: "Illustrative review targets",
                icon: "clock",
                tone: "warning",
                run: () => metric({ view: "Overdue" }),
              },
              {
                label: "Resolved cases",
                value: permitted.length - active.length,
                note: "Case review completed",
                icon: "check",
                tone: "success",
                run: () => metric({ view: "Resolved" }),
              },
            ].map((item) => (
              <button
                key={item.label}
                onClick={item.run}
                className={`al-metric al-tone-${item.tone}`}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>
          <section className="al-card cs-queue" aria-labelledby="case-queue-title">
            <div className="al-card-heading">
              <div>
                <h2 id="case-queue-title">Investigation queue</h2>
              </div>
              <span className="cs-count">{permitted.length} cases</span>
            </div>
            <div className="cs-views" role="group" aria-label="Case views">
              {["All cases", "Active cases", "My cases", "Unassigned", "Overdue", "Resolved"].map(
                (view) => (
                  <button
                    key={view}
                    aria-pressed={filters.view === view}
                    onClick={() => updateFilter("view", view)}
                  >
                    {view}
                    <span>{permitted.filter((item) => viewMatches(item, view)).length}</span>
                  </button>
                ),
              )}
            </div>
            <div className="cs-filters">
              <label className="al-field cs-search">
                <span>Search cases</span>
                <div>
                  <Icon name="search" size={17} />
                  <input
                    placeholder="Case, request, alert or owner"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member bank</span>
                <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
                  {["All permitted members", "TEST_A", "TEST_B"].map((member) => (
                    <option key={member}>{member}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Priority</span>
                <select
                  value={filters.severity}
                  onChange={(event) => updateFilter("severity", event.target.value)}
                >
                  {["All priorities", "High", "Medium", "Low"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Category</span>
                <select
                  value={filters.category}
                  onChange={(event) => updateFilter("category", event.target.value)}
                >
                  {[
                    "All categories",
                    "Risk review",
                    "Operational exception",
                    "Member coordination",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="cs-queue-tools">
              <label className="al-field">
                <span className="sr-only">Case status</span>
                <select
                  aria-label="Case status"
                  value={filters.status}
                  onChange={(event) => updateFilter("status", event.target.value)}
                >
                  {[
                    "All statuses",
                    "Open",
                    "Assigned",
                    "Investigating",
                    "Resolved",
                    "Reopened",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span className="sr-only">Case owner</span>
                <select
                  aria-label="Case owner"
                  value={filters.owner}
                  onChange={(event) => updateFilter("owner", event.target.value)}
                >
                  <option>All owners</option>
                  <option>Unassigned</option>
                  <option value="AN-01">Alex North</option>
                  <option value="SUP-02">Sam Upton</option>
                </select>
              </label>
              <span role="status" aria-live="polite">
                {matches.length} matching {matches.length === 1 ? "case" : "cases"}
              </span>
              {filtered && <Button onClick={reset}>Clear filters</Button>}
              <label className="al-field cs-sort">
                <span className="sr-only">Sort cases</span>
                <select
                  aria-label="Sort cases"
                  value={filters.sort}
                  onChange={(event) => updateFilter("sort", event.target.value)}
                >
                  <option value="priority">Priority first</option>
                  <option value="updated">Recently updated</option>
                  <option value="oldest">Oldest case</option>
                </select>
              </label>
            </div>
            {matches.length ? (
              <>
                <table className="cs-table">
                  <caption className="sr-only">Cases in the selected member scope</caption>
                  <thead>
                    <tr>
                      {[
                        "Case / investigation",
                        "Priority",
                        "Status",
                        "Owner",
                        "Follow-up",
                        "Updated",
                      ].map((label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="cs-case-heading">
                            {refLink(item)}
                            <span>{item.member}</span>
                          </div>
                          <p className="cs-case-title">{item.title}</p>
                          <small>
                            {item.category} · {item.links.length} linked{" "}
                            {item.links.length === 1 ? "request" : "requests"}
                          </small>
                        </td>
                        <td>{priority(item)}</td>
                        <td>{status(item)}</td>
                        <td>{owner(item)}</td>
                        <td>{target(item)}</td>
                        <td>
                          <strong>{caseMeta(item)?.updatedAt ?? "10:15"}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="cs-mobile-list">
                  {matches.map((item) => (
                    <li key={item.id}>
                      <div className="cs-mobile-top">
                        {refLink(item)}
                        {priority(item)}
                      </div>
                      <h3>{item.title}</h3>
                      <p>
                        {item.member} · {item.category}
                      </p>
                      <div className="cs-mobile-state">
                        {status(item)}
                        {target(item)}
                      </div>
                      <div className="cs-mobile-bottom">
                        {owner(item)}
                        <span>Updated {caseMeta(item)?.updatedAt ?? "10:15"} ICT</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="cs-empty">
                <Icon name="search" size={28} />
                <h3>No cases match this view</h3>

                <Button onClick={reset}>Clear filters</Button>
              </div>
            )}
            <footer className="cs-queue-footer">
              <span>
                Showing {matches.length} of {permitted.length} scoped cases
              </span>
            </footer>
          </section>
        </>
      )}
      {dialog && manage && (dialog === "create" || record) && (
        <CaseActionDialog
          kind={dialog}
          record={record}
          requests={o.allRows}
          scope={scope}
          members={o.core?.members}
          liveCore={Boolean(o.core?.active)}
          close={() => setDialog(null)}
          preview={(values) => {
            if (o.core?.active) {
              const reason = values.reason || values.title || caseActionLabels[dialog];
              if (dialog === "create") {
                void o.core
                  .createCase({
                    member: values.member || (scope !== "All permitted members" ? scope : "BCEL"),
                    title: values.title || "Case",
                    reason,
                  })
                  .then((res) =>
                    o.announce(res.ok ? "Case created." : "Action failed.", res.ok ? "success" : "error"),
                  );
              } else if (record) {
                const cmdMap: Record<string, string> = {
                  assign: "assign",
                  start: "start",
                  escalate: "escalate",
                  resolve: "resolve",
                  reopen: "reopen",
                  note: "note",
                  evidence: "note",
                  link: "link",
                };
                const cmd = cmdMap[dialog] ?? "note";
                const vis =
                  values.visibility === "Member-visible preview"
                    ? "MEMBER_SHARED"
                    : "internal".toUpperCase();
                void o.core
                  .commandCase(record.id, {
                    command: cmd,
                    expectedRevision: record.revision ?? 1,
                    reason:
                      dialog === "evidence" && values.reference
                        ? `${values.reference}: ${values.source || ""} ${reason}`.trim()
                        : reason,
                    assignee: values.owner || undefined,
                    alertId: values.request || undefined,
                    visibility: vis,
                  })
                  .then((res) =>
                    o.announce(res.ok ? "Case updated." : "Action failed.", res.ok ? "success" : "error"),
                  );
              }
              setDialog(null);
              return;
            }
            o.announce(
              `${caseActionLabels[dialog]} preview only. No case or payment was changed.`,
              "info",
            );
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
