import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from "react";
import {
  acknowledgment,
  alertAge,
  alertOwner,
  alertRequest,
  alertState,
  alertStatusLabel,
  canManageAlerts,
  initialAlertFilters,
  ownerName,
  scopedAlerts,
  type AlertCommand,
  type AlertFilters,
  type AlertRecord,
} from "./alert-data";
import AlertDetail from "./alert-detail";
import AlertActionDialog, { type AlertDialogKind } from "./alert-dialog";
import { AlertPill, AlertStatus } from "./alert-ui";
import "./alerts.css";
import type { Ops } from "./operations";
import { Button, Icon, PageTitle } from "./portal-ui";

const states = ["All alerts", "Open", "New", "Acknowledged", "Escalated", "Closed"];

export default function Alerts({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: AlertFilters;
  setFilters: Dispatch<SetStateAction<AlertFilters>>;
}) {
  const { internal, store, person, scope, id, go, search, setSearch } = o;
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(id);
  const returning = useRef<{ scroll: number; id: string } | null>(null);
  const [dialog, setDialog] = useState<{ kind: AlertDialogKind; id: string } | null>(null);
  useEffect(() => setDialog(null), [id]);
  const advancedId = useId();
  const manage = canManageAlerts(person);
  const liveCore = Boolean(o.core?.active);
  const permitted = liveCore
    ? (o.core?.alerts ?? []).filter(
        (alert) => scope === "All permitted members" || alert.member === scope,
      )
    : scopedAlerts(scope);
  const record = permitted.find((alert) => alert.id === id);
  const windowRows = liveCore
    ? permitted
    : permitted.filter(
        (alert) => o.observationWindow !== "10:04–10:15 ICT" || alert.committedAt >= "10:04:00",
      );
  const statusMatches = (alert: AlertRecord, state: string) =>
    state === "All alerts" ||
    (state === "Open" && alertState(alert, store) !== "Closed") ||
    state === alertState(alert, store);
  const q = search.trim().toLowerCase();
  const base = windowRows.filter(
    (alert) =>
      [
        alert.id,
        internal ? alert.title : alert.memberTitle,
        alertRequest(alert).ref,
        alert.requestId,
        alert.category,
        ...(internal ? [alert.eventId, alert.member, ownerName(alertOwner(alert, store))] : []),
      ].some((value) => value.toLowerCase().includes(q)) &&
      (filters.severity === "All severities" || alert.severity === filters.severity) &&
      (filters.category === "All categories" || alert.category === filters.category) &&
      (!internal ||
        filters.owner === "All owners" ||
        alertOwner(alert, store) === (filters.owner === "My alerts" ? person.id : filters.owner)),
  );
  const matches = base
    .filter((alert) => statusMatches(alert, filters.status))
    .sort((a, b) =>
      filters.sort === "newest"
        ? b.committedAt.localeCompare(a.committedAt)
        : filters.sort === "oldest"
          ? a.committedAt.localeCompare(b.committedAt)
          : (a.severity === b.severity ? 0 : a.severity === "High" ? -1 : 1) ||
            a.committedAt.localeCompare(b.committedAt),
    );
  const advancedCount =
    Number(filters.severity !== "All severities") +
    Number(filters.category !== "All categories") +
    Number(internal && filters.owner !== "All owners");
  const active = !!q || filters.status !== "All alerts" || advancedCount > 0;
  const updateFilter = <K extends keyof AlertFilters>(key: K, value: AlertFilters[K]) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const reset = () => {
    setSearch("");
    setFilters((previous) => ({ ...initialAlertFilters, advanced: previous.advanced }));
  };
  const metric = (values: Partial<AlertFilters>) => {
    setSearch("");
    setFilters({ ...initialAlertFilters, ...values });
  };
  const run = (alertId: string, command: AlertCommand): string | void => {
    if (!manage) return "This mock action is available only in the LAPNET view.";
    if (liveCore && o.core) {
      const targetAlert = permitted.find((a) => a.id === alertId);
      if (command.kind === "acknowledge" || command.kind === "close") {
        const isFp = command.kind === "close" && command.resolution === "False positive";
        const apiCmd =
          command.kind === "acknowledge" ? "acknowledge" : isFp ? "false-positive" : "resolve";
        void o.core
          .reviewAlert(alertId, apiCmd, command.reason || "portal_review")
          .then((res) =>
            o.announce(res.ok ? "Alert updated." : "Action failed.", res.ok ? "success" : "error"),
          );
        setDialog(null);
        return;
      }
      if (command.kind === "create-case" && targetAlert) {
        void o.core
          .createCase({
            member: targetAlert.member,
            title: command.title || [targetAlert.requestId, targetAlert.member].join(" · "),
            alertId: targetAlert.id,
            reason: command.reason || "portal_review",
          })
          .then((res) =>
            o.announce(res.ok ? "Case created." : "Action failed.", res.ok ? "success" : "error"),
          );
        setDialog(null);
        return;
      }
      if (command.kind === "link-case" && command.caseId) {
        const c = store.cases.find((item) => item.id === command.caseId);
        void o.core
          .commandCase(command.caseId, {
            command: "link",
            expectedRevision: c?.revision ?? 1,
            alertId,
            reason: command.reason || "portal_review",
          })
          .then((res) =>
            o.announce(res.ok ? "Case updated." : "Action failed.", res.ok ? "success" : "error"),
          );
        setDialog(null);
        return;
      }
    }
    const labels: Record<AlertCommand["kind"], string> = {
      acknowledge: "Acknowledgment",
      assign: "Assignment",
      escalate: "Escalation",
      close: "Closure",
      reopen: "Reopening",
      "create-case": "Case creation",
      "link-case": "Case linking",
      retry: "Notification retry",
      "delivery-drill": "Delivery preview",
    };
    o.announce(
      `${labels[command.kind]} preview only. No alert, case, or payment was changed.`,
      "info",
    );
    setDialog(null);
  };
  const instant = (alertId: string, command: AlertCommand) => {
    const message = run(alertId, command);
    if (message) o.announce(message, "warning");
  };
  const open = (event: MouseEvent<HTMLAnchorElement>, alert: AlertRecord) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    returning.current = { scroll: root.current?.closest("main")?.scrollTop ?? 0, id: alert.id };
    go("Alerts", alert.id);
  };
  useLayoutEffect(() => {
    const restore = previous.current && !id && returning.current;
    previous.current = id;
    if (!restore) return;
    const saved = returning.current!;
    const frame = requestAnimationFrame(() => {
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      [...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-alert-link]") ?? [])]
        .find(
          (element) => element.dataset.alertLink === saved.id && element.getClientRects().length,
        )
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  useEffect(() => {
    if (!record) return;
    o.setStore((current) =>
      current.read.includes(record.id)
        ? current
        : { ...current, read: [...current.read, record.id] },
    );
  }, [record?.id, person.id, o.setStore]);

  const activeAlerts = windowRows.filter((alert) => alertState(alert, store) !== "Closed");
  const metrics = [
    {
      label: "Open alerts",
      value: activeAlerts.length,
      note: "Awaiting follow-up",
      icon: "bell",
      tone: "primary",
      run: () => metric({ status: "Open" }),
    },
    {
      label: "High priority",
      value: activeAlerts.filter((alert) => alert.severity === "High").length,
      note: "Open risk-review alerts",
      icon: "shield",
      tone: "error",
      run: () => metric({ status: "Open", severity: "High" }),
    },
    internal
      ? {
          label: "Unassigned",
          value: activeAlerts.filter((alert) => alertOwner(alert, store) === "Unassigned").length,
          note: "Needs an owner",
          icon: "briefcase",
          tone: "warning",
          run: () => metric({ status: "Open", owner: "Unassigned", advanced: true }),
        }
      : {
          label: "Visible alerts",
          value: windowRows.length,
          note: "Within your bank scope",
          icon: "eye",
          tone: "primary",
          run: () => metric({}),
        },
    internal
      ? {
          label: "Awaiting acknowledgment",
          value: activeAlerts.filter((alert) => alertState(alert, store) === "New").length,
          note: "Demo target · 10:20 ICT",
          icon: "clock",
          tone: "warning",
          run: () => metric({ status: "New" }),
        }
      : {
          label: "Closed",
          value: windowRows.filter((alert) => alertState(alert, store) === "Closed").length,
          note: "Completed alert follow-up",
          icon: "check",
          tone: "success",
          run: () => metric({ status: "Closed" }),
        },
  ];
  const reference = (alert: AlertRecord) => (
    <a
      href={`#alerts/${alert.id}`}
      data-alert-link={alert.id}
      className="al-reference"
      aria-label={`Open ${alert.id}, ${alert.member}`}
      onClick={(event) => open(event, alert)}
    >
      {alert.id}
      <Icon name="right" size={13} />
    </a>
  );
  const owner = (alert: AlertRecord) => (
    <span className="al-owner">
      <i>
        {alertOwner(alert, store) === "Unassigned"
          ? "—"
          : alertOwner(alert, store) === "AN-01"
            ? "AN"
            : "SU"}
      </i>
      <span>
        {ownerName(alertOwner(alert, store))}
        <small>
          {alertOwner(alert, store) === "Unassigned"
            ? "No owner selected"
            : alertOwner(alert, store)}
        </small>
      </span>
    </span>
  );
  const sla = (alert: AlertRecord) => {
    const target = acknowledgment(alert, store);
    return (
      <div className={`al-sla al-tone-${target.tone}`}>
        <span>
          <Icon name={target.due ? "clock" : "check"} size={13} />
          {target.label}
        </span>
      </div>
    );
  };
  const currentDialog = dialog ? permitted.find((alert) => alert.id === dialog.id) : null;

  return (
    <div ref={root} className="al-page workspace-minimal">
      {id ? (
        record ? (
          <AlertDetail
            o={o}
            alert={record}
            siblings={matches}
            manage={manage}
            action={(kind) => setDialog({ kind, id: record.id })}
            instant={(command) => instant(record.id, command)}
          />
        ) : (
          <>
            <Button className="w-fit" onClick={() => go("Alerts")}>
              <Icon name="left" size={16} />
              Back to alerts
            </Button>
            <div className="al-card al-unavailable">
              <Icon name="shield" size={28} />
              <h1>Record unavailable in this scope</h1>

              <Button onClick={() => go("Alerts")}>Return to alerts</Button>
            </div>
          </>
        )
      ) : (
        <>
          <PageTitle title="Alerts" />

          <div data-portal-reveal className="al-metrics">
            {metrics.map((item) => (
              <button
                key={item.label}
                className={`al-metric al-tone-${item.tone}`}
                onClick={item.run}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={17} />
                </span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>
          <section className="al-card al-queue" aria-label="Alert queue">
            <div className="al-search-grid">
              <label className="al-field al-search">
                <span>Search alerts</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    type="search"
                    placeholder={
                      internal
                        ? "Alert, reference, request ID or event"
                        : "Alert, reference or request ID"
                    }
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member</span>
                {internal ? (
                  <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
                    {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                      <option key={value} value={value}>
                        {value === "All permitted members" ? "All members" : value}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="al-fixed-member">
                    <Icon name="shield" size={14} />
                    {scope}
                  </div>
                )}
              </label>
              <label className="al-field">
                <span>Received window · ICT</span>
                <select
                  value={o.observationWindow}
                  onChange={(event) => o.onObservationWindowChange(event.target.value)}
                >
                  <option value="09:15–10:15 ICT">09:15–10:15</option>
                  <option value="10:04–10:15 ICT">10:04–10:15</option>
                </select>
              </label>
            </div>
            <div className="al-filter-toolbar">
              <div role="group" aria-label="Alert status filters" className="al-status-filters">
                {states.map((state) => (
                  <button
                    key={state}
                    aria-pressed={filters.status === state}
                    onClick={() => updateFilter("status", state)}
                  >
                    {state === "All alerts" ? state : alertStatusLabel(state, internal)}
                    <span>{base.filter((alert) => statusMatches(alert, state)).length}</span>
                  </button>
                ))}
              </div>
              <button
                className={`al-filter-toggle${filters.advanced ? " al-filter-selected" : ""}`}
                aria-expanded={filters.advanced}
                aria-controls={advancedId}
                onClick={() => updateFilter("advanced", !filters.advanced)}
              >
                <Icon name="sliders" size={15} />
                Filters{advancedCount > 0 && <span>{advancedCount}</span>}
              </button>
            </div>
            {filters.advanced && (
              <div id={advancedId} className="al-advanced">
                <label className="al-field">
                  <span>Priority</span>
                  <select
                    value={filters.severity}
                    onChange={(event) => updateFilter("severity", event.target.value)}
                  >
                    {["All severities", "High", "Medium"].map((value) => (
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
                    {["All categories", "Risk review", "Core outcome"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                {internal && (
                  <label className="al-field">
                    <span>Owner</span>
                    <select
                      value={filters.owner}
                      onChange={(event) => updateFilter("owner", event.target.value)}
                    >
                      {["All owners", "My alerts", "Unassigned", "AN-01", "SUP-02"].map((value) => (
                        <option key={value} value={value}>
                          {ownerName(value)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}
            <div className="al-results-heading">
              <div>
                <h2>
                  Alert queue <span>{matches.length}</span>
                </h2>
              </div>
              <div>
                {active && (
                  <button className="al-text-link" onClick={reset}>
                    <Icon name="close" size={14} />
                    Reset filters
                  </button>
                )}
                <label>
                  <span className="sr-only">Sort alerts</span>
                  <select
                    aria-label="Sort alerts"
                    value={filters.sort}
                    onChange={(event) => updateFilter("sort", event.target.value)}
                  >
                    <option value="priority">Priority first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="newest">Newest first</option>
                  </select>
                </label>
              </div>
            </div>
            <p role="status" aria-live="polite" className="sr-only">
              {matches.length} matching alerts.
            </p>
            {matches.length ? (
              <>
                <table className="al-table">
                  <caption className="sr-only">
                    Alerts within {scope}, {o.observationWindow}. Acknowledgment targets are
                    illustrative demo values.
                  </caption>
                  <thead>
                    <tr>
                      <th>Alert / linked request</th>
                      <th>Priority</th>
                      <th>Member</th>
                      {internal && <th>Owner</th>}
                      <th>Status</th>
                      <th>{internal ? "Acknowledgment" : "Received"}</th>
                      <th>
                        <span className="sr-only">Open detail</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((alert) => (
                      <tr key={alert.id}>
                        <td>
                          <div className="al-reference-line">
                            {reference(alert)}
                            {!store.read.includes(alert.id) && <span className="al-unread-dot" />}
                          </div>
                          <strong className="al-row-title">
                            {internal ? alert.title : alert.memberTitle}
                          </strong>
                          <small>
                            {alertRequest(alert).ref} · {alert.requestId} · {alertAge(alert)}m ago
                          </small>
                        </td>
                        <td>
                          <AlertPill
                            tone={alert.severity === "High" ? "error" : "warning"}
                            icon={alert.severity === "High" ? "shield" : "activity"}
                          >
                            {alert.severity}
                          </AlertPill>
                          <small>{alert.category}</small>
                        </td>
                        <td>
                          <span className="al-member-tag">{alert.member}</span>
                        </td>
                        {internal && <td>{owner(alert)}</td>}
                        <td>
                          <AlertStatus state={alertState(alert, store)} internal={internal} />
                        </td>
                        <td>
                          {internal ? (
                            sla(alert)
                          ) : (
                            <span className="al-received">{alert.committedAt} ICT</span>
                          )}
                        </td>
                        <td>
                          <a
                            href={`#alerts/${alert.id}`}
                            className="al-icon-button"
                            onClick={(event) => open(event, alert)}
                            aria-label={`View alert ${alert.id}`}
                          >
                            <Icon name="right" size={16} />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="al-mobile-list">
                  {matches.map((alert) => (
                    <li key={alert.id}>
                      <div className="al-mobile-top">
                        <div className="al-reference-line">
                          {reference(alert)}
                          {!store.read.includes(alert.id) && <span className="al-unread-dot" />}
                        </div>
                        <AlertPill
                          tone={alert.severity === "High" ? "error" : "warning"}
                          icon={alert.severity === "High" ? "shield" : "activity"}
                        >
                          {alert.severity}
                        </AlertPill>
                      </div>
                      <h3>{internal ? alert.title : alert.memberTitle}</h3>
                      <p>
                        {alertRequest(alert).ref} · {alert.member} · {alertAge(alert)}m ago
                      </p>
                      <div className="al-mobile-state">
                        <AlertStatus state={alertState(alert, store)} internal={internal} />
                        {internal ? sla(alert) : <span>{alert.committedAt} ICT</span>}
                      </div>
                      {internal && (
                        <div className="al-mobile-owner">
                          {owner(alert)}
                          <span>{alert.category}</span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="al-empty">
                <span>
                  <Icon name="bell" size={26} />
                </span>
                <h3>{permitted.length ? "No matching alerts" : "No alerts in this scope"}</h3>

                <div>
                  {active && <Button onClick={reset}>Reset filters</Button>}
                  {o.observationWindow !== "09:15–10:15 ICT" && (
                    <Button onClick={() => o.onObservationWindowChange("09:15–10:15 ICT")}>
                      Use snapshot window
                    </Button>
                  )}
                </div>
              </div>
            )}
            <div className="al-queue-footer">
              <span>
                {matches.length} alert{matches.length === 1 ? "" : "s"}
              </span>
              {internal && null}
            </div>
          </section>
        </>
      )}
      {dialog && currentDialog && manage && (
        <AlertActionDialog
          kind={dialog.kind}
          alert={currentDialog}
          store={store}
          liveCore={liveCore}
          close={() => setDialog(null)}
          submit={(command) => run(currentDialog.id, command)}
        />
      )}
    </div>
  );
}
