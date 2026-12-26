import { lazy, Suspense, useId, type Dispatch, type SetStateAction } from "react";
import { Skeleton } from "./animation";
import { labelFor, outcome, type Request } from "./demo-data";
import type { Ops } from "./operations";
import { Button, DataTable, Icon, PageTitle } from "./portal-ui";
import PaymentMember from "./payment-member";
import { liveBanks } from "./bank-logo";
import { useReviewNavigation } from "./review-ui";
import TransactionDetail from "./transaction-detail";
import { initialTransactionFilters, type TransactionFilters } from "./transaction-state";
import { TransactionStatus, txNumber } from "./transaction-ui";
import "./transactions.css";
import "./payment-list.css";

const Activity = lazy(() => import("./transaction-activity"));
const quickFilters = ["All requests", "BLOCK", "Would block", "Unknown core", "MONITOR", "ALLOW"];
const quickNames: Record<string, string> = {
  "All requests": "All requests",
  BLOCK: "Blocked",
  "Would block": "Would-block",
  "Unknown core": "Unknown outcome",
  MONITOR: "Monitor",
  ALLOW: "Allowed",
};

export default function Transactions({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: TransactionFilters;
  setFilters: Dispatch<SetStateAction<TransactionFilters>>;
}) {
  const { root, reference: recordLink } = useReviewNavigation(o);
  const advancedId = useId();
  const activityId = useId();
  const { rows, store, internal, search, setSearch, go } = o;
  const change = <K extends keyof TransactionFilters>(key: K, value: TransactionFilters[K]) =>
    setFilters((previous) => ({
      ...previous,
      [key]: value,
      ...(key !== "page" && key !== "advanced" && key !== "chart" ? { page: 0 } : {}),
    }));
  const matchesQuick = (row: Request, quick: string) =>
    quick === "All requests" ||
    quick === row.action ||
    (quick === "Would block" && row.would === "BLOCK") ||
    (quick === "Unknown core" && outcome(row, store) === "UNKNOWN");
  const query = search.trim().toLowerCase();
  const matching = rows.filter(
    (row) =>
      [
        row.ref,
        row.id,
        ...(internal
          ? [row.sender, row.receiver, row.member, liveBanks[row.member]?.name ?? row.member]
          : []),
      ].some((value) => value.toLowerCase().includes(query)) &&
      (filters.core === "All outcomes" || outcome(row, store) === filters.core) &&
      (!internal ||
        ((filters.mode === "All modes" || row.mode === filters.mode) &&
          (filters.label === "All labels" || labelFor(row, store) === filters.label) &&
          (filters.would === "All shadow actions" || row.would === filters.would))),
  );
  const filtered = matching
    .filter((row) => matchesQuick(row, filters.quick))
    .sort((a, b) =>
      filters.sort === "newest"
        ? b.time.localeCompare(a.time)
        : filters.sort === "oldest"
          ? a.time.localeCompare(b.time)
          : filters.sort === "amount-desc"
            ? b.amount - a.amount || b.time.localeCompare(a.time)
            : a.amount - b.amount || a.time.localeCompare(b.time),
    );
  const pageCount = Math.max(1, Math.ceil(filtered.length / filters.pageSize));
  const page = Math.min(filters.page, pageCount - 1);
  const displayed = filtered.slice(page * filters.pageSize, (page + 1) * filters.pageSize);
  const advancedCount =
    Number(filters.core !== "All outcomes") +
    (internal
      ? Number(filters.mode !== "All modes") +
        Number(filters.label !== "All labels") +
        Number(filters.would !== "All shadow actions")
      : 0);
  const active = !!query || filters.quick !== "All requests" || advancedCount > 0;
  const reset = () => {
    setFilters((previous) => ({
      ...initialTransactionFilters,
      advanced: previous.advanced,
      chart: previous.chart,
    }));
    setSearch("");
  };
  const metricFilter = (quick: string) => {
    setSearch("");
    setFilters((previous) => ({
      ...initialTransactionFilters,
      quick,
      advanced: previous.advanced,
      chart: previous.chart,
    }));
  };

  if (o.id)
    return (
      <div ref={root} className="tx-page">
        <TransactionDetail o={o} siblings={filtered} />
      </div>
    );

  const summary = [
    {
      label: "Stored requests",
      value: rows.length,
      note: "Current member & time window",
      icon: "activity",
      tone: "primary",
      quick: "All requests",
    },
    {
      label: "Effective blocks",
      value: rows.filter((row) => row.action === "BLOCK").length,
      note: "Stopped before LMPSCore",
      icon: "ban",
      tone: "error",
      quick: "BLOCK",
    },
    ...(internal
      ? [
          {
            label: "Shadow would-block",
            value: rows.filter((row) => row.would === "BLOCK").length,
            note: "Hypothetical decisions only",
            icon: "eye",
            tone: "warning",
            quick: "Would block",
          },
        ]
      : []),
    {
      label: "Unknown outcomes",
      value: rows.filter((row) => outcome(row, store) === "UNKNOWN").length,
      note: "Awaiting authoritative status",
      icon: "clock",
      tone: "warning",
      quick: "Unknown core",
    },
  ];
  const reference = (row: Request) =>
    recordLink(
      row.id,
      <span className="payment-reference-copy">
        <strong>{row.ref}</strong>
        <small>
          {row.id}
          {internal ? ` · ${row.sender} → ${row.receiver}` : ""}
        </small>
      </span>,
    );
  const coreCell = (row: Request) => (
    <>
      <TransactionStatus value={outcome(row, store)} kind="core" />
      {row.id === "Q-03" && store.reconciled && <small>Updated at 10:14 ICT</small>}
    </>
  );
  const gatewayCell = (row: Request) =>
    o.core?.active ? (
      <>
        <TransactionStatus
          value={row.riskLevel ?? (row.would === "BLOCK" ? "High" : "Low")}
          kind="risk"
        />
        {internal && (
          <small data-i18n={row.matchedRules?.length ? "off" : undefined}>
            {row.matchedRules && row.matchedRules.length > 0
              ? row.matchedRules.join(", ")
              : "No risk rule triggered"}
          </small>
        )}
      </>
    ) : (
      <>
        <TransactionStatus value={row.action} />
        {internal && (
          <small>
            {row.mode === "SHADOW" ? `Shadow · Would ${row.would.toLowerCase()}` : "Enforce"}
          </small>
        )}
      </>
    );

  return (
    <div ref={root} className="tx-page">
      <PageTitle title="Transactions" />

      <div data-portal-reveal className={`tx-metrics${!internal ? " tx-metrics-member" : ""}`}>
        {summary.map((item) => (
          <button
            key={item.label}
            className={`tx-metric tx-status-${item.tone}`}
            onClick={() => metricFilter(item.quick)}
          >
            <span className="tx-metric-label">
              {item.label}
              <Icon name={item.icon} size={17} />
            </span>
            <strong>{txNumber(item.value)}</strong>
          </button>
        ))}
      </div>

      <section
        className="tx-card tx-results payment-list"
        aria-label="Transaction search and results"
      >
        <div className="tx-search-grid">
          <label className="tx-search-field">
            <span>Search transactions</span>
            <div>
              <Icon name="search" size={17} />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  change("page", 0);
                }}
                placeholder={
                  internal ? "Reference, request ID or account token" : "Reference or request ID"
                }
                type="search"
              />
            </div>
          </label>
          <label className="tx-field">
            <span>Member</span>
            {internal ? (
              <select value={o.scope} onChange={(event) => o.changeScope(event.target.value)}>
                {(o.core?.active
                  ? ["All permitted members", ...o.core.members]
                  : ["All permitted members", "TEST_A", "TEST_B"]
                ).map((member) => (
                  <option key={member} value={member}>
                    {member === "All permitted members"
                      ? "All members"
                      : (liveBanks[member]?.name ?? member)}
                  </option>
                ))}
              </select>
            ) : (
              <div className="tx-fixed-value">
                <PaymentMember member={o.scope} />
              </div>
            )}
          </label>
          {!o.core?.active && (
            <label className="tx-field">
              <span>Observation window · ICT</span>
              <select
                value={o.observationWindow}
                onChange={(event) => {
                  o.onObservationWindowChange(event.target.value);
                  change("page", 0);
                }}
              >
                <option value="09:15–10:15 ICT">09:15–10:15</option>
                <option value="10:04–10:15 ICT">10:04–10:15</option>
              </select>
            </label>
          )}
        </div>
        <div className="tx-filter-toolbar">
          <div className="tx-quick-filters" role="group" aria-label="Quick transaction filters">
            {quickFilters
              .filter((quick) => internal || quick !== "Would block")
              .map((quick) => (
                <button
                  key={quick}
                  aria-pressed={filters.quick === quick}
                  onClick={() => change("quick", quick)}
                >
                  {quickNames[quick]}
                  <span>{matching.filter((row) => matchesQuick(row, quick)).length}</span>
                </button>
              ))}
          </div>
          <div className="tx-filter-actions">
            <button
              aria-expanded={filters.advanced}
              aria-controls={advancedId}
              className={filters.advanced || advancedCount ? "tx-filter-active" : ""}
              onClick={() => change("advanced", !filters.advanced)}
            >
              <Icon name="sliders" size={15} />
              Filters{advancedCount > 0 && <span>{advancedCount}</span>}
            </button>
            <button
              aria-expanded={filters.chart}
              aria-controls={activityId}
              className={filters.chart ? "tx-filter-active" : ""}
              onClick={() => change("chart", !filters.chart)}
            >
              <Icon name="graph" size={15} />
              Activity
            </button>
          </div>
        </div>
        {filters.advanced && (
          <div id={advancedId} className="tx-advanced">
            <div className="tx-advanced-fields">
              {[
                {
                  key: "mode" as const,
                  label: "Gateway mode",
                  options: ["All modes", "ENFORCE", "SHADOW"],
                },
                {
                  key: "core" as const,
                  label: "Core outcome",
                  options: ["All outcomes", "SUCCESS", "UNKNOWN", "FAILED", "Not applicable"],
                },
                {
                  key: "would" as const,
                  label: "Shadow result",
                  options: ["All shadow actions", "BLOCK", "MONITOR", "—"],
                },
                {
                  key: "label" as const,
                  label: "Reviewed outcome",
                  options: ["All labels", "UNKNOWN", "LEGITIMATE"],
                },
              ]
                .filter((field) => internal || field.key === "core")
                .map((field) => (
                  <label className="tx-field" key={field.key}>
                    <span>{field.label}</span>
                    <select
                      value={filters[field.key]}
                      onChange={(event) => change(field.key, event.target.value)}
                    >
                      {field.options.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </label>
                ))}
            </div>
          </div>
        )}
        {filters.chart && (
          <div id={activityId} className="tx-activity-panel">
            <div className="tx-activity-heading">
              <h2>Request activity</h2>
              <span>{filtered.length} matching requests</span>
            </div>
            {filtered.length ? (
              <Suspense fallback={<Skeleton className="h-44" />}>
                <Activity rows={filtered} />
              </Suspense>
            ) : (
              <p className="tx-activity-empty">No matching observations to chart.</p>
            )}
          </div>
        )}
        <div className="tx-results-heading">
          <div>
            <h2>
              Payment records <span>{filtered.length}</span>
            </h2>
          </div>
          <div className="tx-result-tools">
            {active && (
              <button className="tx-text-button" onClick={reset}>
                <Icon name="close" size={14} />
                Reset filters
              </button>
            )}
            <label className="tx-sort">
              <span className="sr-only">Sort transactions</span>
              <select
                aria-label="Sort transactions"
                value={filters.sort}
                onChange={(event) =>
                  change("sort", event.target.value as TransactionFilters["sort"])
                }
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="amount-desc">Amount: high to low</option>
                <option value="amount-asc">Amount: low to high</option>
              </select>
            </label>
          </div>
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {filtered.length} matching transaction{filtered.length === 1 ? "" : "s"}. Page {page + 1}{" "}
          of {pageCount}.
        </p>
        {displayed.length ? (
          <DataTable
            compactAt="wide"
            caption={`Transactions for ${o.scope}, 17 December 2026, ${o.observationWindow}`}
            columns={[
              { label: "Reference / request", width: 22 },
              {
                label: "Recorded",
                width: 14,
                sort: {
                  direction:
                    filters.sort === "newest"
                      ? "descending"
                      : filters.sort === "oldest"
                        ? "ascending"
                        : "none",
                  onClick: () => change("sort", filters.sort === "newest" ? "oldest" : "newest"),
                },
              },
              { label: "Member", width: 14 },
              {
                label: "Amount · LAK",
                right: true,
                width: 16,
                sort: {
                  direction:
                    filters.sort === "amount-desc"
                      ? "descending"
                      : filters.sort === "amount-asc"
                        ? "ascending"
                        : "none",
                  onClick: () =>
                    change("sort", filters.sort === "amount-desc" ? "amount-asc" : "amount-desc"),
                },
              },
              { label: o.core?.active ? "Risk level" : "Gateway decision", width: 17 },
              { label: o.core?.active ? "Transaction status" : "Core outcome", width: 17 },
            ]}
            rows={displayed.map((row) => ({
              id: row.id,
              cells: [
                reference(row),
                <time className="payment-time">{row.time} ICT</time>,
                <PaymentMember member={row.member} />,
                <strong className="payment-number">{txNumber(row.amount)}</strong>,
                <div className="payment-record">{gatewayCell(row)}</div>,
                <div className="payment-record">{coreCell(row)}</div>,
              ],
            }))}
          />
        ) : (
          <div className="tx-empty">
            <span>
              <Icon name="search" size={24} />
            </span>
            <h3>No matching transactions</h3>

            <Button onClick={reset}>Reset search and filters</Button>
          </div>
        )}
        <div className="tx-pagination">
          <span>
            {filtered.length
              ? `${page * filters.pageSize + 1}–${Math.min((page + 1) * filters.pageSize, filtered.length)} of ${filtered.length} records`
              : "0 records"}
          </span>
          <div>
            <label>
              Rows per page
              <select
                aria-label="Rows per page"
                value={filters.pageSize}
                onChange={(event) => change("pageSize", Number(event.target.value))}
              >
                {[5, 10, 25].map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
            <span>
              Page {page + 1} of {pageCount}
            </span>
            <button
              aria-label="Previous transaction page"
              disabled={page === 0}
              onClick={() => change("page", page - 1)}
            >
              <Icon name="left" size={16} />
            </button>
            <button
              aria-label="Next transaction page"
              disabled={page >= pageCount - 1}
              onClick={() => change("page", page + 1)}
            >
              <Icon name="right" size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
