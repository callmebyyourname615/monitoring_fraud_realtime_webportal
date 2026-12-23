import { lazy, Suspense, useState } from "react";
import {
  accountCounterparties,
  accountInWindow,
  accountKey,
  accountLastSeen,
  accountRole,
  accountSignals,
  requestValue,
  successfulRequests,
  type AccountRecord,
} from "./account-data";
import { alertRecords } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { Skeleton } from "./animation";
import { canSee, outcome, type Request } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon, lak } from "./portal-ui";

const AccountVolume = lazy(() => import("./account-volume"));

export default function AccountDetail({
  o,
  record,
  siblings,
}: {
  o: Ops;
  record: AccountRecord;
  siblings: AccountRecord[];
}) {
  const { go, store } = o;
  const [tab, setTab] = useState("Overview");
  const [direction, setDirection] = useState("All directions");
  const [core, setCore] = useState("All outcomes");
  const rows = accountInWindow(record.requests, o.observationWindow);
  const outgoing = rows.filter((row) => row.sender === record.token);
  const incoming = rows.filter((row) => row.receiver === record.token);
  const success = successfulRequests(rows, store);
  const signals = accountSignals(rows, store);
  const visibleRequests = rows
    .filter(
      (row) =>
        (direction === "All directions" ||
          (direction === "Outgoing" ? row.sender : row.receiver) === record.token) &&
        (core === "All outcomes" || outcome(row, store) === core),
    )
    .sort((a, b) => b.time.localeCompare(a.time));
  const counterparties = accountCounterparties({ ...record, requests: rows });
  const ids = new Set(rows.map((row) => row.id));
  const alerts = canSee(o.person, "Alerts")
    ? alertRecords.filter((item) => item.member === record.member && ids.has(item.requestId))
    : [];
  const cases = canSee(o.person, "Cases")
    ? store.cases.filter(
        (item) => item.member === record.member && item.links.some((id) => ids.has(id)),
      )
    : [];
  const index = siblings.findIndex((item) => item.id === record.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  const requestRows = (requests: Request[]) => (
    <div className="ac-transfers">
      {requests.map((row) => {
        const isOutgoing = row.sender === record.token;
        const counterparty = isOutgoing ? row.receiver : row.sender;
        const financial = outcome(row, store);
        return (
          <article key={row.id}>
            <div className="ac-transfer-heading">
              <div>
                <button className="ac-reference" onClick={() => go("Transactions", row.id)}>
                  {row.ref}
                  <Icon name="right" size={14} />
                </button>
                <p>
                  {row.id} · {row.time} ICT
                </p>
              </div>
              <strong>{lak(row.amount)}</strong>
            </div>
            <div className="ac-transfer-route">
              <Pill icon="arrow">{isOutgoing ? "Outgoing request" : "Incoming request"}</Pill>
              <span>{isOutgoing ? "To" : "From"}</span>
              <button
                className="ac-small-link"
                onClick={() => go("Accounts", accountKey(row.member, counterparty))}
              >
                {counterparty}
                <Icon name="right" size={13} />
              </button>
            </div>
            <div className="ac-transfer-facts">
              <div>
                <span>Gateway action</span>
                <Pill
                  tone={
                    row.action === "BLOCK"
                      ? "error"
                      : row.action === "MONITOR"
                        ? "warning"
                        : "success"
                  }
                  icon={row.action === "BLOCK" ? "ban" : row.action === "MONITOR" ? "eye" : "check"}
                >
                  {row.action}
                </Pill>
              </div>
              <div>
                <span>Core outcome</span>
                <Pill
                  tone={
                    financial === "SUCCESS"
                      ? "success"
                      : financial === "FAILED"
                        ? "error"
                        : financial === "UNKNOWN"
                          ? "warning"
                          : "neutral"
                  }
                  icon={financial === "SUCCESS" ? "check" : financial === "FAILED" ? "ban" : "info"}
                >
                  {financial}
                </Pill>
              </div>
              <div>
                <span>{row.mode === "SHADOW" ? "Shadow signal" : "Execution mode"}</span>
                <strong>
                  {row.mode === "SHADOW" ? `Would ${row.would.toLowerCase()}` : row.mode}
                </strong>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
  return (
    <>
      <div className="ac-detail-back">
        <Button onClick={() => go("Accounts")}>
          <Icon name="left" size={16} />
          Back to accounts
        </Button>
        <div className="ac-pager">
          <span>
            {index < 0
              ? "Direct account link"
              : `${index + 1} of ${siblings.length} matching accounts`}
          </span>
          <Button
            aria-label="Previous account"
            disabled={!previous}
            onClick={() => previous && go("Accounts", previous.id)}
          >
            <Icon name="left" size={16} />
          </Button>
          <Button
            aria-label="Next account"
            disabled={!next}
            onClick={() => next && go("Accounts", next.id)}
          >
            <Icon name="right" size={16} />
          </Button>
        </div>
      </div>
      <header data-portal-reveal className="ac-detail-header">
        <div>
          <nav aria-label="Account location">
            <span>Intelligence</span>
            <Icon name="right" size={12} />
            <button onClick={() => go("Accounts")}>Accounts</button>
            <Icon name="right" size={12} />
            <span>{record.token}</span>
          </nav>
          <div className="ac-detail-title">
            <i>
              <Icon name="graph" size={24} />
            </i>
            <h1>{record.token}</h1>
            <Pill icon="shield">Tokenized identifier</Pill>
          </div>
        </div>
        <div className="ac-header-actions">
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(record.token);
                o.announce(`Account token ${record.token} copied.`, "success");
              } catch {
                o.announce(`Copy unavailable. Account token: ${record.token}.`, "info");
              }
            }}
          >
            <Icon name="copy" size={16} />
            Copy token
          </Button>
          {canSee(o.person, "Relationships") && (
            <Button primary onClick={() => go("Relationships", record.id)}>
              <Icon name="graph" size={16} />
              Explore relationships
            </Button>
          )}
        </div>
      </header>
      <div data-portal-reveal className="ac-detail-strip">
        <div>
          <span>Outgoing requests</span>
          <strong>{outgoing.length}</strong>
        </div>
        <div>
          <span>Incoming requests</span>
          <strong>{incoming.length}</strong>
        </div>
        <div>
          <span>Known successful value</span>
          <strong>{lak(requestValue(success))}</strong>
        </div>
        <div>
          <span>Distinct counterparties</span>
          <strong>{counterparties.length}</strong>
        </div>
      </div>
      <div className="ac-detail-viewbar">
        <nav className="ac-tabs" aria-label="Account detail views">
          {["Overview", "Transactions", "Counterparties"].map((value) => (
            <button
              key={value}
              aria-current={tab === value ? "page" : undefined}
              onClick={() => setTab(value)}
            >
              {value}
              {value === "Transactions" && <span>{rows.length}</span>}
              {value === "Counterparties" && <span>{counterparties.length}</span>}
            </button>
          ))}
        </nav>
        <label className="al-field">
          <span className="sr-only">Account observation window</span>
          <select
            aria-label="Account observation window"
            value={o.observationWindow}
            onChange={(event) => o.onObservationWindowChange(event.target.value)}
          >
            {["09:15–10:15 ICT", "10:04–10:15 ICT"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="ac-detail-layout">
        <div className="ac-detail-main">
          {tab === "Overview" && (
            <>
              <Card
                title="Observed request values"

                action={<Pill icon="activity">LAK</Pill>}
              >
                <div className="al-card-body">
                  {rows.length ? (
                    <Suspense
                      fallback={
                        <div aria-busy="true" aria-label="Loading account value chart">
                          <Skeleton className="h-64" />
                        </div>
                      }
                    >
                      <AccountVolume token={record.token} rows={rows} store={store} />
                    </Suspense>
                  ) : (
                    <div className="ac-inline-empty">
                      No requests in the selected observation window. Wider fixture coverage is
                      listed in Account context.
                    </div>
                  )}
                </div>
              </Card>
              <Card
                title="Recent transactions"

                action={
                  <Button onClick={() => setTab("Transactions")}>
                    View all requests
                    <Icon name="arrow" size={15} />
                  </Button>
                }
              >
                {rows.length ? (
                  requestRows([...rows].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 3))
                ) : (
                  <div className="ac-inline-empty">No observed transactions in this window.</div>
                )}
              </Card>
            </>
          )}
          {tab === "Transactions" && (
            <Card title="Observed transactions">
              <div className="ac-transfer-filters">
                <label className="al-field">
                  <span>Request direction</span>
                  <select value={direction} onChange={(event) => setDirection(event.target.value)}>
                    {["All directions", "Outgoing", "Incoming"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="al-field">
                  <span>Financial outcome</span>
                  <select value={core} onChange={(event) => setCore(event.target.value)}>
                    {["All outcomes", "SUCCESS", "UNKNOWN", "FAILED", "Not applicable"].map(
                      (value) => (
                        <option key={value}>{value}</option>
                      ),
                    )}
                  </select>
                </label>
              </div>
              {visibleRequests.length ? (
                requestRows(visibleRequests)
              ) : (
                <div className="ac-empty">
                  <Icon name="search" size={25} />
                  <h3>No requests match these filters</h3>
                  <Button
                    onClick={() => {
                      setDirection("All directions");
                      setCore("All outcomes");
                    }}
                  >
                    Clear transaction filters
                  </Button>
                </div>
              )}
            </Card>
          )}
          {tab === "Counterparties" && (
            <Card title="Observed counterparties">
              <div className="ac-counterparty-list">
                {counterparties.map((token) => {
                  const related = rows.filter(
                    (row) => row.sender === token || row.receiver === token,
                  );
                  const sent = related.filter((row) => row.sender === record.token).length;
                  return (
                    <article key={token}>
                      <div className="ac-counterparty-heading">
                        <i>
                          <Icon name="graph" size={20} />
                        </i>
                        <div>
                          <button
                            className="ac-reference"
                            onClick={() => go("Accounts", accountKey(record.member, token))}
                          >
                            {token}
                            <Icon name="right" size={14} />
                          </button>
                          <p>{record.member} request scope</p>
                        </div>
                        <Pill icon="layers">
                          {related.length} {related.length === 1 ? "request" : "requests"}
                        </Pill>
                      </div>
                      <div className="ac-counterparty-facts">
                        <span>
                          {sent} outgoing · {related.length - sent} incoming
                        </span>
                        <strong>{lak(requestValue(related))}</strong>
                      </div>
                      <small>
                        Request value · {lak(requestValue(successfulRequests(related, store)))}{" "}
                        known successful
                      </small>
                    </article>
                  );
                })}
                {!counterparties.length && (
                  <div className="ac-inline-empty">No counterparties observed in this window.</div>
                )}
              </div>
            </Card>
          )}
        </div>
        <aside className="ac-detail-aside">
          <Card title="Account context">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Account token", record.token],
                  ["Member request scope", record.member],
                  ["Observed role", accountRole(record)],
                  [
                    "First observed",
                    `${[...record.requests].map((row) => row.time).sort()[0]} ICT`,
                  ],
                  ["Last observed", `${accountLastSeen(record)} ICT`],
                  ["Observation date", "17 Dec 2026"],
                ]}
              />
            </div>
          </Card>
          <Card title="Follow-up signals">
            <div className="al-card-body">
              <div className="ac-signal-facts">
                <span>
                  <Icon name="ban" size={15} />
                  {signals.blocked} blocked requests
                </span>
                <span>
                  <Icon name="clock" size={15} />
                  {signals.unknown} unknown core outcomes
                </span>
                <span>
                  <Icon name="info" size={15} />
                  {signals.failed} failed core outcomes
                </span>
              </div>
            </div>
          </Card>
          <Card title="Related work">
            <div className="ac-related">
              {alerts.map((item) => (
                <button key={item.id} onClick={() => go("Alerts", item.id)}>
                  <Icon name="bell" size={18} />
                  <span>
                    {item.id}
                    <small>{item.category} · Alert</small>
                  </span>
                  <Icon name="right" size={14} />
                </button>
              ))}
              {cases.map((item) => (
                <button key={item.id} onClick={() => go("Cases", item.id)}>
                  <Icon name="briefcase" size={18} />
                  <span>
                    {item.id}
                    <small>{item.status} · Internal case</small>
                  </span>
                  <Icon name="right" size={14} />
                </button>
              ))}
              {!alerts.length && !cases.length && (
                <p className="ac-inline-empty">No linked alerts or cases in this window.</p>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
