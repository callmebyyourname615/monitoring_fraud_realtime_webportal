import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { canManageAlerts, ownerName } from "./alert-data";
import { AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import type { Ops } from "./operations";
import { Button, DataTable, Icon, PageTitle, fmt, lak } from "./portal-ui";
import {
  coreTone,
  initialReconciliationFilters,
  reconciliationActionLabels,
  reconciliationRecords,
  reconciliationTarget,
  type ReconciliationAction,
  type ReconciliationFilters,
  type ReconciliationRecord,
} from "./reconciliation-data";
import PaymentMember from "./payment-member";
import { liveBanks } from "./bank-logo";
import { useReviewNavigation } from "./review-ui";
import ReconciliationDetail from "./reconciliation-detail";
import ReconciliationDialog from "./reconciliation-dialog";
import "./reconciliation.css";
import "./payment-list.css";

export default function Reconciliation({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: ReconciliationFilters;
  setFilters: Dispatch<SetStateAction<ReconciliationFilters>>;
}) {
  const { id, go, search, setSearch, internal, scope } = o;
  const { root, reference: recordLink } = useReviewNavigation(o);
  const [dialog, setDialog] = useState<ReconciliationAction | null>(null);
  useEffect(() => setDialog(null), [id]);
  const manage = internal && canManageAlerts(o.person);
  const permitted = reconciliationRecords(o.allRows, o.store);
  const record = permitted.find((item) => item.request.id === id);
  const windowRows = permitted.filter(
    (item) => o.observationWindow !== "10:04–10:15 ICT" || item.request.time >= "10:04:00",
  );
  const pending = windowRows.filter((item) => item.state === "Unresolved");
  const q = search.trim().toLowerCase();
  const matches = windowRows
    .filter(
      (item) =>
        [
          item.request.id,
          item.request.ref,
          ...(internal
            ? [
                item.request.member,
                liveBanks[item.request.member]?.name ?? item.request.member,
                item.owner,
                ownerName(item.owner),
              ]
            : []),
        ].some((value) => value.toLowerCase().includes(q)) &&
        (filters.view === "All records" || item.state === filters.view) &&
        (filters.outcome === "All outcomes" || item.latest === filters.outcome) &&
        (!internal || filters.owner === "All owners" || item.owner === filters.owner) &&
        (filters.target !== "Overdue only" || reconciliationTarget(item).tone === "error"),
    )
    .sort((a, b) =>
      filters.sort === "newest"
        ? b.request.time.localeCompare(a.request.time)
        : filters.sort === "amount"
          ? b.request.amount - a.request.amount
          : a.request.time.localeCompare(b.request.time),
    );
  const update = (key: keyof ReconciliationFilters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const filtered =
    !!q ||
    filters.outcome !== "All outcomes" ||
    (internal && filters.owner !== "All owners") ||
    filters.target !== "All follow-ups";
  const reset = () => {
    setSearch("");
    setFilters({ ...initialReconciliationFilters, view: filters.view });
  };
  const metric = (values: Partial<ReconciliationFilters>) => {
    setSearch("");
    setFilters({ ...initialReconciliationFilters, ...values });
  };
  const reference = (item: ReconciliationRecord) =>
    recordLink(
      item.request.id,
      <span className="payment-reference-body">
        <PaymentMember member={item.request.member} showName={false} />
        <span className="payment-reference-copy">
          <strong>{item.request.ref}</strong>
          <small>
            {item.request.id} · {liveBanks[item.request.member]?.name ?? item.request.member}
          </small>
        </span>
      </span>,
    );
  const state = (item: ReconciliationRecord) => (
    <Pill
      tone={item.state === "Resolved" ? "success" : "warning"}
      icon={item.state === "Resolved" ? "check" : "clock"}
    >
      {item.state}
    </Pill>
  );
  const core = (item: ReconciliationRecord) => (
    <Pill
      tone={coreTone(item.latest)}
      icon={item.latest === "SUCCESS" ? "check" : item.latest === "FAILED" ? "ban" : "clock"}
    >
      {item.latest}
    </Pill>
  );
  const target = (item: ReconciliationRecord) => {
    const value = reconciliationTarget(item);
    return (
      <div className={`rc-target al-tone-${value.tone}`}>
        <strong>
          <Icon name={item.state === "Resolved" ? "check" : "clock"} size={14} />
          {value.label}
        </strong>
      </div>
    );
  };
  return (
    <div ref={root} className="al-page rc-page">
      {id ? (
        record ? (
          <ReconciliationDetail
            key={record.request.id}
            o={o}
            record={record}
            siblings={matches}
            manage={manage}
            action={setDialog}
          />
        ) : (
          <>
            <Button className="w-fit" onClick={() => go("Reconciliation")}>
              <Icon name="left" size={16} />
              Back to reconciliation
            </Button>
            <div className="al-card al-unavailable">
              <Icon name="shield" size={28} />
              <h1>Record unavailable in this scope</h1>

              <Button onClick={() => go("Reconciliation")}>Return to reconciliation</Button>
            </div>
          </>
        )
      ) : (
        <>
          <PageTitle
            title="Reconciliation"

            action={
              <Button onClick={() => go("Transactions")}>
                <Icon name="list" size={16} />
                View transactions
              </Button>
            }
          />

          <div data-portal-reveal className="al-metrics">
            {[
              {
                label: "Unresolved outcomes",
                value: pending.length,
                note: "Awaiting core confirmation",
                icon: "clock",
                tone: "warning",
                run: () => metric({}),
              },
              {
                label: "Overdue follow-ups",
                value: pending.filter((item) => reconciliationTarget(item).tone === "error").length,
                note: "Illustrative review target",
                icon: "activity",
                tone: "error",
                run: () => metric({ target: "Overdue only" }),
              },
              {
                label: "Confirmed outcomes",
                value: windowRows.length - pending.length,
                note: "Successful or failed payments",
                icon: "check",
                tone: "success",
                run: () => metric({ view: "Resolved" }),
              },
              {
                label: "Pending confirmation",
                value: pending
                  .reduce((sum, item) => sum + item.request.amount, 0)
                  .toLocaleString("en-US"),
                note: "LAK · Amount awaiting outcome",
                icon: "file",
                tone: "primary",
                run: () => metric({}),
              },
            ].map((item) => (
              <button
                key={item.label}
                onClick={item.run}
                className={`al-metric rc-metric al-tone-${item.tone}`}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>

          <section
            className="al-card rc-queue payment-list"
            aria-labelledby="reconciliation-queue-title"
          >
            <div className="al-card-heading">
              <div>
                <h2 id="reconciliation-queue-title">Dispatch follow-up</h2>
              </div>
              <span className="rc-count">{windowRows.length} records</span>
            </div>
            <div className="rc-views" role="group" aria-label="Reconciliation views">
              {["Unresolved", "Resolved", "All records"].map((view) => (
                <button
                  key={view}
                  aria-pressed={filters.view === view}
                  onClick={() => update("view", view)}
                >
                  {view}
                  <span>
                    {
                      windowRows.filter((item) => view === "All records" || item.state === view)
                        .length
                    }
                  </span>
                </button>
              ))}
            </div>
            <div className="rc-filters">
              <label className="al-field rc-search">
                <span>Search payments</span>
                <div>
                  <Icon name="search" size={17} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Reference or request ID"
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member bank</span>
                {internal ? (
                  <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
                    {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                      <option key={value} value={value}>
                        {liveBanks[value]?.name ?? value}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="al-fixed-member">
                    <PaymentMember member={scope} />
                  </div>
                )}
              </label>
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
              <label className="al-field">
                <span>Core outcome</span>
                <select
                  value={filters.outcome}
                  onChange={(event) => update("outcome", event.target.value)}
                >
                  {["All outcomes", "UNKNOWN", "SUCCESS", "FAILED"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rc-queue-tools">
              {internal && (
                <label className="al-field">
                  <span className="sr-only">Follow-up owner</span>
                  <select
                    aria-label="Follow-up owner"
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
              <label className="al-field">
                <span className="sr-only">Follow-up target</span>
                <select
                  aria-label="Follow-up target"
                  value={filters.target}
                  onChange={(event) => update("target", event.target.value)}
                >
                  <option>All follow-ups</option>
                  <option>Overdue only</option>
                </select>
              </label>
              <span role="status">
                {matches.length} matching {matches.length === 1 ? "record" : "records"}
              </span>
              {filtered && <Button onClick={reset}>Clear filters</Button>}
              <label className="al-field rc-sort">
                <span className="sr-only">Sort reconciliation</span>
                <select
                  aria-label="Sort reconciliation"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="oldest">Oldest request first</option>
                  <option value="newest">Newest request first</option>
                  <option value="amount">Highest amount</option>
                </select>
              </label>
            </div>
            {matches.length ? (
              <DataTable
                compactAt="wide"
                caption="Core status follow-up for scoped forwarded payments"
                columns={[
                  { label: "Payment / member", width: 24 },
                  { label: "Amount · LAK", width: 16, right: true },
                  { label: "Follow-up state", width: 15 },
                  { label: "Core outcome", width: 15 },
                  { label: "Review target", width: 16 },
                  { label: internal ? "Owner" : "Received", width: 14 },
                ]}
                rows={matches.map((item) => ({
                  id: item.request.id,
                  cells: [
                    reference(item),
                    <div className="payment-record">
                      <strong className="payment-number">{fmt(item.request.amount)}</strong>
                      {internal && <time className="payment-time">{item.request.time} ICT</time>}
                    </div>,
                    state(item),
                    <div className="payment-record">
                      {core(item)}
                      {item.later && <small>Later authoritative event</small>}
                    </div>,
                    target(item),
                    internal ? (
                      <div className="payment-record">
                        <strong>{ownerName(item.owner)}</strong>
                        {item.owner !== "Unassigned" && <small>{item.owner}</small>}
                      </div>
                    ) : (
                      <time className="payment-time">{item.request.time} ICT</time>
                    ),
                  ],
                }))}
              />
            ) : (
              <div className="rc-empty">
                <Icon name={filtered ? "search" : "check"} size={28} />
                <h3>
                  {filtered
                    ? "No matching payments"
                    : filters.view === "Unresolved"
                      ? "No unresolved outcomes in this view"
                      : "No records in this view"}
                </h3>

                {filtered ? (
                  <Button onClick={reset}>Clear filters</Button>
                ) : (
                  <Button onClick={() => metric({ view: "All records" })}>View all records</Button>
                )}
              </div>
            )}
            <footer className="rc-queue-footer">
              <span>
                Showing {matches.length} of {windowRows.length} forwarded payments
              </span>
            </footer>
          </section>
        </>
      )}
      {dialog && record && manage && (
        <ReconciliationDialog
          kind={dialog}
          record={record}
          close={() => setDialog(null)}
          preview={() => {
            o.announce(
              `${reconciliationActionLabels[dialog]} preview only. No record or payment was changed.`,
              "info",
            );
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
