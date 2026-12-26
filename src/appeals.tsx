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
import { AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import {
  appealActionLabels,
  appealDate,
  appealStatusTone,
  appealTarget,
  canReviewAppeals,
  initialAppealFilters,
  scopedAppeals,
  type AppealAction,
  type AppealFilters,
} from "./appeal-data";
import AppealDetail from "./appeal-detail";
import AppealDialog from "./appeal-dialog";
import type { AppealRecord } from "./appeal-fixtures";
import "./appeals.css";
import type { Ops } from "./operations";
import { Button, Icon, PageTitle, lak } from "./portal-ui";

export default function Appeals({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: AppealFilters;
  setFilters: Dispatch<SetStateAction<AppealFilters>>;
}) {
  const { id, go, search, setSearch, scope, internal } = o;
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(id);
  const returning = useRef<{ id: string; scroll: number } | null>(null);
  const [dialog, setDialog] = useState<AppealAction | null>(id === "new" ? "submit" : null);
  useEffect(() => setDialog(id === "new" ? "submit" : null), [id]);
  const manage = internal && canReviewAppeals(o.person);
  const detailId = id === "new" ? "" : id;
  const coreActive = Boolean(o.core?.active);
  const permitted = coreActive
    ? (o.core?.appeals ?? []).filter(
        (item) => scope === "All permitted members" || item.member === scope,
      )
    : scopedAppeals(scope);
  const record = permitted.find((item) => item.id === detailId);
  const active = permitted.filter((item) => item.status !== "Resolved");
  const q = search.trim().toLowerCase();
  const viewMatches = (item: AppealRecord, view: string) =>
    view === "All appeals" ||
    (view === "Active" && item.status !== "Resolved") ||
    (view === "Overdue" && appealTarget(item).tone === "error") ||
    item.status === view;
  const matches = permitted
    .filter(
      (item) =>
        [
          item.id,
          item.ref,
          item.requestId,
          item.member,
          ...(internal ? [ownerName(item.owner)] : []),
        ].some((value) => value.toLowerCase().includes(q)) &&
        viewMatches(item, filters.view) &&
        (!internal || filters.owner === "All owners" || item.owner === filters.owner) &&
        (filters.priority === "All priorities" || item.priority === filters.priority) &&
        (filters.source === "All sources" || item.source === filters.source),
    )
    .sort((a, b) =>
      filters.sort === "oldest"
        ? a.createdAt.localeCompare(b.createdAt)
        : filters.sort === "priority"
          ? ["High", "Medium", "Low"].indexOf(a.priority) -
              ["High", "Medium", "Low"].indexOf(b.priority) ||
            b.updatedAt.localeCompare(a.updatedAt)
          : b.updatedAt.localeCompare(a.updatedAt),
    );
  const update = (key: keyof AppealFilters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const reset = () => {
    setSearch("");
    setFilters({ ...initialAppealFilters });
  };
  const filtered =
    !!q ||
    filters.view !== "All appeals" ||
    filters.priority !== "All priorities" ||
    filters.source !== "All sources" ||
    (internal && filters.owner !== "All owners");
  const metric = (values: Partial<AppealFilters>) => {
    setSearch("");
    setFilters({ ...initialAppealFilters, ...values });
  };
  const open = (event: MouseEvent<HTMLAnchorElement>, item: AppealRecord) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    returning.current = { id: item.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
    go("Appeals", item.id);
  };
  useLayoutEffect(() => {
    const saved = previous.current && !id ? returning.current : null;
    previous.current = id;
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      [...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-appeal-link]") ?? [])]
        .find(
          (element) => element.dataset.appealLink === saved.id && element.getClientRects().length,
        )
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  const close = () => {
    setDialog(null);
    if (id === "new") go("Appeals");
  };
  const reference = (item: AppealRecord) => (
    <a
      href={`#appeals/${item.id}`}
      className="ap-reference"
      data-appeal-link={item.id}
      aria-label={`Open ${item.id}, ${item.member}`}
      onClick={(event) => open(event, item)}
    >
      {item.id}
      <Icon name="right" size={14} />
    </a>
  );
  const state = (item: AppealRecord) => (
    <Pill
      tone={appealStatusTone(item.status)}
      icon={
        item.status === "Resolved"
          ? "check"
          : item.status === "Awaiting evidence"
            ? "clock"
            : "file"
      }
    >
      {item.status}
    </Pill>
  );
  const priority = (item: AppealRecord) => (
    <Pill
      tone={item.priority === "High" ? "error" : item.priority === "Medium" ? "warning" : "neutral"}
      icon="shield"
    >
      {item.priority}
    </Pill>
  );
  const target = (item: AppealRecord) => {
    const value = appealTarget(item);
    return (
      <div className={`ap-target al-tone-${value.tone}`}>
        <strong>
          <Icon name={item.status === "Resolved" ? "check" : "clock"} size={14} />
          {value.label}
        </strong>
      </div>
    );
  };
  const canPreview =
    dialog === "submit" ||
    (!!record &&
      (manage || (!internal && dialog === "evidence" && record.status === "Awaiting evidence")));
  return (
    <div ref={root} className="al-page ap-page workspace-minimal">
      {detailId ? (
        record ? (
          <AppealDetail
            key={record.id}
            o={o}
            record={record}
            siblings={matches}
            manage={manage}
            action={setDialog}
          />
        ) : (
          <>
            <Button className="w-fit" onClick={() => go("Appeals")}>
              <Icon name="left" size={16} />
              Back to appeals
            </Button>
            <div className="al-card al-unavailable">
              <Icon name="shield" size={28} />
              <h1>Record unavailable in this scope</h1>

              <Button onClick={() => go("Appeals")}>Return to appeals</Button>
            </div>
          </>
        )
      ) : (
        <>
          <PageTitle
            title="Appeals"

            action={
              <Button primary onClick={() => setDialog("submit")}>
                <Icon name="file" size={16} />
                Submit review request
              </Button>
            }
          />

          <div data-portal-reveal className="al-metrics">
            {[
              {
                label: "Active appeals",
                value: active.length,
                note: "Review or supporting context pending",
                icon: "file",
                tone: "primary",
                run: () => metric({ view: "Active" }),
              },
              {
                label: "Awaiting evidence",
                value: active.filter((item) => item.status === "Awaiting evidence").length,
                note: "Member context requested",
                icon: "clock",
                tone: "warning",
                run: () => metric({ view: "Awaiting evidence" }),
              },
              {
                label: "Overdue follow-ups",
                value: active.filter((item) => appealTarget(item).tone === "error").length,
                note: "Illustrative review targets",
                icon: "activity",
                tone: "error",
                run: () => metric({ view: "Overdue" }),
              },
              {
                label: "Resolved appeals",
                value: permitted.length - active.length,
                note: "Appeal review completed",
                icon: "check",
                tone: "success",
                run: () => metric({ view: "Resolved" }),
              },
            ].map((item) => (
              <button
                key={item.label}
                className={`al-metric al-tone-${item.tone}`}
                onClick={item.run}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>
          <section className="al-card ap-queue" aria-labelledby="appeal-queue-title">
            <div className="al-card-heading">
              <div>
                <h2 id="appeal-queue-title">Payment review requests</h2>
              </div>
              <span className="ap-count">{permitted.length} appeals</span>
            </div>
            <div className="ap-views" role="group" aria-label="Appeal views">
              {[
                "All appeals",
                "Active",
                "Received",
                "Under review",
                "Awaiting evidence",
                "Resolved",
                "Overdue",
              ].map((view) => (
                <button
                  key={view}
                  aria-pressed={filters.view === view}
                  onClick={() => update("view", view)}
                >
                  {view}
                  <span>{permitted.filter((item) => viewMatches(item, view)).length}</span>
                </button>
              ))}
            </div>
            <div className="ap-filters">
              <label className="al-field ap-search">
                <span>Search appeals</span>
                <div>
                  <Icon name="search" size={17} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Appeal, reference or request ID"
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member bank</span>
                {internal ? (
                  <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
                    {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                ) : (
                  <div className="al-fixed-member">{scope}</div>
                )}
              </label>
              <label className="al-field">
                <span>Priority</span>
                <select
                  value={filters.priority}
                  onChange={(event) => update("priority", event.target.value)}
                >
                  {["All priorities", "High", "Medium", "Low"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Record source</span>
                <select
                  value={filters.source}
                  onChange={(event) => update("source", event.target.value)}
                >
                  {["All sources", "Operations snapshot", "Archived demo sample"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="ap-queue-tools">
              {internal && (
                <label className="al-field">
                  <span className="sr-only">Appeal reviewer</span>
                  <select
                    aria-label="Appeal reviewer"
                    value={filters.owner}
                    onChange={(event) => update("owner", event.target.value)}
                  >
                    <option>All owners</option>
                    <option>Unassigned</option>
                    <option value="AN-01">Alex North</option>
                    <option value="SUP-02">Sam Upton</option>
                  </select>
                </label>
              )}
              <span role="status">
                {matches.length} matching {matches.length === 1 ? "appeal" : "appeals"}
              </span>
              {filtered && <Button onClick={reset}>Clear filters</Button>}
              <label className="al-field ap-sort">
                <span className="sr-only">Sort appeals</span>
                <select
                  aria-label="Sort appeals"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="updated">Recently updated</option>
                  <option value="oldest">Oldest request</option>
                  <option value="priority">Priority first</option>
                </select>
              </label>
            </div>
            {matches.length ? (
              <>
                <table className="ap-table">
                  <caption className="sr-only">Appeals in the current member scope</caption>
                  <thead>
                    <tr>
                      {[
                        "Appeal / payment",
                        "Member / amount",
                        "Status",
                        "Next follow-up",
                        internal ? "Reviewer" : "Submitted",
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
                          <div className="ap-record-heading">
                            {reference(item)}
                            {priority(item)}
                          </div>
                          <p>{item.ref}</p>
                          <small>{item.source}</small>
                        </td>
                        <td>
                          <strong>{item.member}</strong>
                          <small>{lak(item.amount)}</small>
                        </td>
                        <td>{state(item)}</td>
                        <td>{target(item)}</td>
                        <td>
                          <strong>
                            {internal ? ownerName(item.owner) : appealDate(item.createdAt)}
                          </strong>
                          <small>
                            {internal
                              ? item.owner === "Unassigned"
                                ? "Needs a reviewer"
                                : item.owner
                              : item.createdAt.slice(11, 16) + " ICT"}
                          </small>
                        </td>
                        <td>
                          <strong>{appealDate(item.updatedAt)}</strong>
                          <small>{item.updatedAt.slice(11, 16)} ICT</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="ap-mobile-list">
                  {matches.map((item) => (
                    <li key={item.id}>
                      <div className="ap-mobile-top">
                        {reference(item)}
                        {state(item)}
                      </div>
                      <div className="ap-mobile-payment">
                        <h3>{item.ref}</h3>
                        {priority(item)}
                      </div>
                      <p>
                        {item.member} · {lak(item.amount)}
                      </p>
                      <small className="ap-source-label">{item.source}</small>
                      <div className="ap-mobile-bottom">
                        {target(item)}
                        <span>{internal ? ownerName(item.owner) : appealDate(item.updatedAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="ap-empty">
                <Icon name="search" size={28} />
                <h3>No appeals match this view</h3>

                <Button onClick={reset}>Clear filters</Button>
              </div>
            )}
            <footer className="ap-queue-footer">
              <span>
                Showing {matches.length} of {permitted.length} scoped appeals
              </span>
            </footer>
          </section>
        </>
      )}
      {dialog && canPreview && (
        <AppealDialog
          kind={dialog}
          record={dialog === "submit" ? undefined : record}
          scope={scope}
          close={close}
          preview={() => {
            o.announce(
              `${appealActionLabels[dialog]} preview only. No appeal, message or payment was changed.`,
              "info",
            );
            close();
          }}
        />
      )}
    </div>
  );
}
