import {
  useLayoutEffect,
  useRef,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from "react";
import {
  accountCounterparties,
  accountLastSeen,
  accountNeedsFollowup,
  accountRole,
  accountSignals,
  buildAccounts,
  initialAccountFilters,
  requestValue,
  resolveAccount,
  successfulRequests,
  type AccountFilters,
  type AccountRecord,
} from "./account-data";
import AccountDetail from "./account-detail";
import "./accounts.css";
import { AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import type { Ops } from "./operations";
import { Button, Icon, PageTitle, lak } from "./portal-ui";

export default function Accounts({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: AccountFilters;
  setFilters: Dispatch<SetStateAction<AccountFilters>>;
}) {
  const { id, go, scope, search, setSearch, store } = o;
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(id);
  const returning = useRef<{ id: string; scroll: number } | null>(null);
  const permitted = buildAccounts(o.allRows);
  const record = resolveAccount(permitted, id);
  const accounts = buildAccounts(o.rows);
  const q = search.trim().toLowerCase();
  const viewMatches = (item: AccountRecord, view: string) =>
    view === "All accounts" ||
    (view === "Senders" && item.requests.some((row) => row.sender === item.token)) ||
    (view === "Recipients" && item.requests.some((row) => row.receiver === item.token)) ||
    (view === "Needs follow-up" && accountNeedsFollowup(item.requests, store));
  const matches = accounts
    .filter((item) => {
      const signals = accountSignals(item.requests, store);
      return (
        [item.token, item.member, ...item.requests.flatMap((row) => [row.id, row.ref])].some(
          (value) => value.toLowerCase().includes(q),
        ) &&
        viewMatches(item, filters.view) &&
        (filters.role === "All roles" || accountRole(item) === filters.role) &&
        (filters.signal === "All signals" ||
          (filters.signal === "Blocked requests" && signals.blocked > 0) ||
          (filters.signal === "Unknown core outcomes" && signals.unknown > 0) ||
          (filters.signal === "Failed core outcomes" && signals.failed > 0) ||
          (filters.signal === "Confirmed success" &&
            successfulRequests(item.requests, store).length > 0))
      );
    })
    .sort((a, b) =>
      filters.sort === "requests"
        ? b.requests.length - a.requests.length || a.token.localeCompare(b.token)
        : filters.sort === "value"
          ? requestValue(b.requests) - requestValue(a.requests) || a.token.localeCompare(b.token)
          : filters.sort === "token"
            ? a.token.localeCompare(b.token)
            : accountLastSeen(b).localeCompare(accountLastSeen(a)) ||
              a.token.localeCompare(b.token),
    );
  const update = (key: keyof AccountFilters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));
  const filtered =
    !!q ||
    filters.view !== "All accounts" ||
    filters.role !== "All roles" ||
    filters.signal !== "All signals";
  const reset = () => {
    setSearch("");
    setFilters({ ...initialAccountFilters });
  };
  const metric = (values: Partial<AccountFilters>) => {
    setSearch("");
    setFilters({ ...initialAccountFilters, ...values });
  };
  const open = (event: MouseEvent<HTMLAnchorElement>, item: AccountRecord) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    returning.current = { id: item.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
    go("Accounts", item.id);
  };
  useLayoutEffect(() => {
    const saved = previous.current && !id ? returning.current : null;
    previous.current = id;
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      [...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-account-link]") ?? [])]
        .find(
          (element) => element.dataset.accountLink === saved.id && element.getClientRects().length,
        )
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  const reference = (item: AccountRecord) => (
    <a
      href={`#accounts/${encodeURIComponent(item.id)}`}
      data-account-link={item.id}
      className="ac-reference"
      aria-label={`Open ${item.token}, ${item.member}`}
      onClick={(event) => open(event, item)}
    >
      {item.token}
      <Icon name="right" size={14} />
    </a>
  );
  const signals = (item: AccountRecord) => {
    const value = accountSignals(item.requests, store);
    return (
      <div className="ac-signals">
        {value.blocked > 0 && (
          <Pill tone="error" icon="ban">
            {value.blocked} blocked
          </Pill>
        )}
        {value.unknown > 0 && (
          <Pill tone="warning" icon="clock">
            {value.unknown} unknown
          </Pill>
        )}
        {value.failed > 0 && (
          <Pill tone="error" icon="info">
            {value.failed} failed
          </Pill>
        )}
        {!accountNeedsFollowup(item.requests, store) && (
          <Pill icon="info">No listed exceptions</Pill>
        )}
        {value.monitored > 0 && !value.unknown && (
          <Pill tone="warning" icon="eye">
            {value.monitored} monitored
          </Pill>
        )}
      </div>
    );
  };
  return (
    <div ref={root} className="al-page ac-page workspace-minimal">
      {id ? (
        record ? (
          <AccountDetail key={record.id} o={o} record={record} siblings={matches} />
        ) : (
          <>
            <Button className="w-fit" onClick={() => go("Accounts")}>
              <Icon name="left" size={16} />
              Back to accounts
            </Button>
            <div className="al-card al-unavailable">
              <Icon name="shield" size={28} />
              <h1>Record unavailable in this scope</h1>

              <Button onClick={() => go("Accounts")}>Return to accounts</Button>
            </div>
          </>
        )
      ) : (
        <>
          <PageTitle
            title="Accounts"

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
                label: "Observed accounts",
                value: accounts.length,
                note: `${o.rows.length} scoped transaction records`,
                icon: "graph",
                tone: "primary",
                run: () => metric({}),
              },
              {
                label: "With blocked requests",
                value: accounts.filter((item) => accountSignals(item.requests, store).blocked > 0)
                  .length,
                note: "Effective BLOCK · Not forwarded",
                icon: "ban",
                tone: "error",
                run: () => metric({ signal: "Blocked requests" }),
              },
              {
                label: "With unknown outcomes",
                value: accounts.filter((item) => accountSignals(item.requests, store).unknown > 0)
                  .length,
                note: "Core confirmation pending",
                icon: "clock",
                tone: "warning",
                run: () => metric({ signal: "Unknown core outcomes" }),
              },
              {
                label: "With confirmed success",
                value: accounts.filter(
                  (item) => successfulRequests(item.requests, store).length > 0,
                ).length,
                note: "At least one SUCCESS outcome",
                icon: "check",
                tone: "success",
                run: () => metric({ signal: "Confirmed success" }),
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
          <section className="al-card ac-queue" aria-labelledby="account-directory-title">
            <div className="al-card-heading">
              <div>
                <h2 id="account-directory-title">Observed account directory</h2>
              </div>
              <span className="ac-count">{accounts.length} accounts</span>
            </div>
            <div className="ac-views" role="group" aria-label="Account views">
              {["All accounts", "Senders", "Recipients", "Needs follow-up"].map((view) => (
                <button
                  key={view}
                  aria-pressed={filters.view === view}
                  onClick={() => update("view", view)}
                >
                  {view}
                  <span>{accounts.filter((item) => viewMatches(item, view)).length}</span>
                </button>
              ))}
            </div>
            <div className="ac-filters">
              <label className="al-field ac-search">
                <span>Search accounts</span>
                <div>
                  <Icon name="search" size={17} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Token, request ID or reference"
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member scope</span>
                <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
                  {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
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
                <span>Follow-up signal</span>
                <select
                  value={filters.signal}
                  onChange={(event) => update("signal", event.target.value)}
                >
                  {[
                    "All signals",
                    "Blocked requests",
                    "Unknown core outcomes",
                    "Failed core outcomes",
                    "Confirmed success",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="ac-queue-tools">
              <label className="al-field">
                <span className="sr-only">Observed account role</span>
                <select
                  aria-label="Observed account role"
                  value={filters.role}
                  onChange={(event) => update("role", event.target.value)}
                >
                  {["All roles", "Sender", "Recipient", "Sender & recipient"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <span role="status">
                {matches.length} matching {matches.length === 1 ? "account" : "accounts"}
              </span>
              {filtered && <Button onClick={reset}>Clear filters</Button>}
              <label className="al-field ac-sort">
                <span className="sr-only">Sort accounts</span>
                <select
                  aria-label="Sort accounts"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="recent">Recently observed</option>
                  <option value="requests">Most requests</option>
                  <option value="value">Highest request value</option>
                  <option value="token">Token A–Z</option>
                </select>
              </label>
            </div>
            {matches.length ? (
              <>
                <table className="ac-table">
                  <caption className="sr-only">
                    Observed account tokens within the selected request scope
                  </caption>
                  <thead>
                    <tr>
                      {[
                        "Account / scope",
                        "Observed role",
                        "Requests",
                        "Request value",
                        "Follow-up signals",
                        "Last observed",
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
                          {reference(item)}
                          <small>{item.member}</small>
                        </td>
                        <td>
                          <Pill icon="graph">{accountRole(item)}</Pill>
                        </td>
                        <td>
                          <strong>{item.requests.length}</strong>
                          <small>{accountCounterparties(item).length} counterparties</small>
                        </td>
                        <td>
                          <strong>{lak(requestValue(item.requests))}</strong>
                        </td>
                        <td>{signals(item)}</td>
                        <td>
                          <strong>{accountLastSeen(item)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="ac-mobile-list">
                  {matches.map((item) => (
                    <li key={item.id}>
                      <div className="ac-mobile-top">
                        {reference(item)}
                        <Pill icon="graph">{accountRole(item)}</Pill>
                      </div>
                      <p>
                        {item.member} · {item.requests.length} requests ·{" "}
                        {accountCounterparties(item).length} counterparties
                      </p>
                      <strong className="ac-mobile-value">
                        {lak(requestValue(item.requests))}
                      </strong>
                      {signals(item)}
                      <div className="ac-mobile-bottom">
                        Last observed {accountLastSeen(item)} ICT
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="ac-empty">
                <Icon name="search" size={28} />
                <h3>No accounts match this view</h3>

                <Button onClick={reset}>Clear filters</Button>
              </div>
            )}
            <footer className="ac-queue-footer">
              <span>
                Showing {matches.length} of {accounts.length} observed accounts
              </span>
            </footer>
          </section>
        </>
      )}
    </div>
  );
}
