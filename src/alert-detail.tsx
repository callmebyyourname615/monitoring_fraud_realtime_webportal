import { useState, type ReactNode } from "react";
import {
  acknowledgment,
  alertOwner,
  alertRequest,
  alertState,
  deliveryAttempts,
  ownerName,
  type AlertCommand,
  type AlertRecord,
} from "./alert-data";
import type { AlertDialogKind } from "./alert-dialog";
import { AlertCard, AlertPill, AlertStatus } from "./alert-ui";
import { canSee, outcome } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Icon } from "./portal-ui";

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="al-facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AlertDetail({
  o,
  alert,
  siblings,
  manage,
  action,
  instant,
}: {
  o: Ops;
  alert: AlertRecord;
  siblings: AlertRecord[];
  manage: boolean;
  action: (kind: AlertDialogKind) => void;
  instant: (command: AlertCommand) => void;
}) {
  const { internal, store, go } = o;
  const [tab, setTab] = useState("Activity");
  const request = alertRequest(alert);
  const state = alertState(alert, store);
  const target = acknowledgment(alert, store);
  const linkedCase = store.cases.find(
    (item) => item.source === alert.id && item.member === alert.member,
  );
  const linkedAppeal = request.id === "Q-01" && store.appeal;
  const index = siblings.findIndex((item) => item.id === alert.id);
  const previous = index > 0 ? siblings[index - 1] : null;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  const deliveryPending = alert.id === "AL-01" && store.deliveryFailed;
  const later = alert.id === "AL-03" && store.reconciled;
  const targetProgress = alert.id === "AL-01" ? 74 : 71;
  const history = store.audit.filter(
    (item) => item.entity === alert.id && item.member === alert.member,
  );
  return (
    <>
      <div className="al-back-row">
        <Button onClick={() => go("Alerts")}>
          <Icon name="left" size={16} />
          Back to alerts
        </Button>
        <div className="al-record-pager">
          <span>
            {index >= 0
              ? `${index + 1} of ${siblings.length} matching alerts`
              : "Direct alert link"}
          </span>
          <button
            aria-label="Previous alert"
            disabled={!previous}
            onClick={() => previous && go("Alerts", previous.id)}
          >
            <Icon name="left" size={16} />
          </button>
          <button
            aria-label="Next alert"
            disabled={!next}
            onClick={() => next && go("Alerts", next.id)}
          >
            <Icon name="right" size={16} />
          </button>
        </div>
      </div>
      <header data-portal-reveal className="al-detail-header">
        <div>
          <nav aria-label="Alert location">
            <span>Investigations</span>
            <Icon name="right" size={12} />
            <button onClick={() => go("Alerts")}>Alerts</button>
            <Icon name="right" size={12} />
            <span>{alert.id}</span>
          </nav>
          <div className="al-detail-title">
            <h1>{alert.id}</h1>
            <AlertPill tone={alert.severity === "High" ? "error" : "warning"} icon="shield">
              {alert.severity} priority
            </AlertPill>
            <AlertStatus state={state} internal={internal} />
          </div>
          <h2>{internal ? alert.title : alert.memberTitle}</h2>
        </div>
        <Button onClick={() => go("Transactions", alert.requestId)}>
          View transaction
          <Icon name="arrow" size={16} />
        </Button>
      </header>
      <div data-portal-reveal className="al-detail-summary">
        <div>
          <span>Related payment</span>
          <button className="al-inline-link" onClick={() => go("Transactions", alert.requestId)}>
            {request.ref}
            <Icon name="right" size={14} />
          </button>
        </div>
        <div>
          <span>{internal ? "Assigned owner" : "Review team"}</span>
          <strong>{internal ? ownerName(alertOwner(alert, store)) : "LAPNET operations"}</strong>
        </div>
        <div>
          <span>{internal ? "Acknowledgment target" : "Latest core outcome"}</span>
          {internal ? (
            <strong className={`al-tone-${target.tone} al-target-value`}>
              <Icon name="clock" size={17} />
              {target.label}
            </strong>
          ) : (
            <AlertPill
              tone={
                outcome(request, store) === "SUCCESS"
                  ? "success"
                  : outcome(request, store) === "UNKNOWN"
                    ? "warning"
                    : "neutral"
              }
            >
              {outcome(request, store)}
            </AlertPill>
          )}
        </div>
        <div>
          <span>{internal ? "Linked case" : "Received at"}</span>
          <strong>
            {internal ? (linkedCase?.id ?? "Not linked") : alert.committedAt.slice(0, 5) + " ICT"}
          </strong>
        </div>
      </div>
      <div className="al-detail-grid">
        <div className="al-detail-main">
          <AlertCard
            title="Alert summary"

            action={null}
          >
            <div className="al-card-body">
              <p className="al-summary-text">{internal ? alert.summary : alert.memberSummary}</p>

              <div className="al-payment-snapshot">
                <div>
                  <span>Requested amount</span>
                  <strong>
                    {request.amount.toLocaleString("en-US")}
                    <small>LAK</small>
                  </strong>
                </div>
                <div>
                  <span>Gateway action</span>
                  <AlertPill
                    tone={
                      request.action === "BLOCK"
                        ? "error"
                        : request.action === "MONITOR"
                          ? "warning"
                          : "success"
                    }
                    icon={request.action === "BLOCK" ? "ban" : "eye"}
                  >
                    {request.action}
                  </AlertPill>
                </div>
                <div>
                  <span>Core outcome</span>
                  <AlertPill
                    tone={
                      outcome(request, store) === "SUCCESS"
                        ? "success"
                        : outcome(request, store) === "UNKNOWN"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {outcome(request, store)}
                  </AlertPill>
                </div>
              </div>
              {internal && alert.id === "AL-01" && null}
            </div>
            <button className="al-card-link" onClick={() => go("Transactions", alert.requestId)}>
              Open payment evidence
              <Icon name="arrow" size={15} />
            </button>
          </AlertCard>

          <AlertCard title="Activity and delivery">
            <div className="al-detail-tabs" role="group" aria-label="Alert history view">
              {(internal ? ["Activity", "Delivery"] : ["Activity"]).map((value) => (
                <button key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>
                  {value}
                  {value === "Delivery" && <span>{deliveryAttempts(alert, store)}</span>}
                </button>
              ))}
            </div>
            {tab === "Delivery" && internal ? (
              <div className="al-card-body">
                <div className="al-delivery-summary">
                  <div>
                    <span>Logical alerts</span>
                    <strong>1</strong>
                  </div>
                  <div>
                    <span>Delivery attempts</span>
                    <strong>{deliveryAttempts(alert, store)}</strong>
                  </div>
                  <div>
                    <span>Duplicate events</span>
                    <strong>{alert.id === "AL-01" ? "1" : "0"}</strong>
                  </div>
                </div>
                <div className="al-delivery-status">
                  <AlertPill
                    tone={deliveryPending ? "warning" : "success"}
                    icon={deliveryPending ? "clock" : "check"}
                  >
                    {deliveryPending ? "Delivery pending · Demo" : "Delivered · Demo"}
                  </AlertPill>
                  <span>Event {alert.eventId}</span>
                </div>
                <ol className="al-timeline">
                  <li>
                    <span className="al-timeline-icon al-tone-primary">
                      <Icon name="file" size={15} />
                    </span>
                    <div>
                      <h3>Committed event available</h3>
                      <p>
                        {alert.eventId} · {alert.committedAt} ICT. Notification follows the stored
                        event.
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="al-timeline-icon al-tone-success">
                      <Icon name="check" size={15} />
                    </span>
                    <div>
                      <h3>Notification recorded</h3>
                    </div>
                  </li>
                  {alert.id === "AL-01" && (
                    <li>
                      <span className="al-timeline-icon al-tone-neutral">
                        <Icon name="layers" size={15} />
                      </span>
                      <div>
                        <h3>Repeated event deduplicated</h3>
                      </div>
                    </li>
                  )}
                </ol>
              </div>
            ) : (
              <div className="al-card-body">
                <ol className="al-timeline">
                  <li>
                    <span className="al-timeline-icon al-tone-primary">
                      <Icon name="bell" size={15} />
                    </span>
                    <div>
                      <div className="al-timeline-title">
                        <h3>Alert recorded</h3>
                        <time dateTime={`2026-12-17T${alert.committedAt}+07:00`}>
                          {alert.committedAt} ICT
                        </time>
                      </div>
                      <p>
                        {internal
                          ? `${alert.eventId} committed · ${alert.category}`
                          : `Payment ${request.ref} · ${alert.member}`}
                      </p>
                    </div>
                  </li>
                  <li>
                    <span className="al-timeline-icon al-tone-warning">
                      <Icon name="clock" size={15} />
                    </span>
                    <div>
                      <h3>
                        {state === "New"
                          ? "Awaiting LAPNET review"
                          : state === "Closed"
                            ? "Alert follow-up closed"
                            : "LAPNET review recorded"}
                      </h3>
                      <p>
                        {internal
                          ? `${ownerName(alertOwner(alert, store))} · Current state: ${state}`
                          : "Only updates shared with your bank appear in this view."}
                      </p>
                    </div>
                  </li>
                  {later && (
                    <li>
                      <span className="al-timeline-icon al-tone-success">
                        <Icon name="check" size={15} />
                      </span>
                      <div>
                        <div className="al-timeline-title">
                          <h3>Authoritative core status received</h3>
                          <time>10:14 ICT</time>
                        </div>
                      </div>
                    </li>
                  )}
                  {internal &&
                    history.map((event) => (
                      <li key={event.id}>
                        <span className="al-timeline-icon al-tone-neutral">
                          <Icon name="file" size={15} />
                        </span>
                        <div>
                          <h3>{event.event}</h3>
                          <p>{event.reason}</p>
                          <small>
                            {event.actor} · {event.role}
                          </small>
                        </div>
                      </li>
                    ))}
                </ol>
                {internal && null}
              </div>
            )}
          </AlertCard>
        </div>
        <aside className="al-detail-aside">
          {manage && (
            <AlertCard title="Triage actions">
              <div className="al-actions">
                <Button
                  primary
                  onClick={() => instant({ kind: "acknowledge" })}
                  disabled={state !== "New"}
                >
                  <Icon name="check" size={16} />
                  Acknowledge
                </Button>
                <div>
                  <Button onClick={() => action("assign")}>
                    <Icon name="briefcase" size={15} />
                    Assign owner
                  </Button>
                  <Button onClick={() => action("escalate")}>
                    <Icon name="arrow" size={15} />
                    Escalate
                  </Button>
                </div>
                <Button onClick={() => action(state === "Closed" ? "reopen" : "close")}>
                  {state === "Closed" ? "Reopen alert" : "Close alert"}
                  <Icon name="right" size={15} />
                </Button>
              </div>
            </AlertCard>
          )}
          {internal && (
            <AlertCard title="Response targets">
              <div className="al-card-body">
                <Facts
                  items={[
                    ["Acknowledgment", "10:20 ICT · Demo target"],
                    ["Remaining at snapshot", target.label],
                    ["Resolution deadline", "Not configured"],
                    ["Escalation policy", "Pending approval"],
                  ]}
                />
                <div className="al-target-track" aria-hidden="true">
                  <span style={{ width: `${targetProgress}%` }} />
                </div>
              </div>
            </AlertCard>
          )}
          <AlertCard title={internal ? "Related work" : "Your payment record"}>
            <div className="al-related">
              <button onClick={() => go("Transactions", alert.requestId)}>
                <span className="al-related-icon">
                  <Icon name="file" size={17} />
                </span>
                <span>
                  <strong>{request.ref}</strong>
                  <small>
                    {alert.requestId} · {alert.member}
                  </small>
                </span>
                <Icon name="right" size={15} />
              </button>
              {alert.id === "AL-03" && canSee(o.person, "Reconciliation") && (
                <button onClick={() => go("Reconciliation", alert.requestId)}>
                  <span className="al-related-icon">
                    <Icon name="refresh" size={17} />
                  </span>
                  <span>
                    <strong>Reconciliation</strong>
                    <small>
                      {later ? "Authoritative update available" : "Awaiting authoritative status"}
                    </small>
                  </span>
                  <Icon name="right" size={15} />
                </button>
              )}
              {internal && linkedCase && (
                <button onClick={() => go("Cases", linkedCase.id)}>
                  <span className="al-related-icon">
                    <Icon name="briefcase" size={17} />
                  </span>
                  <span>
                    <strong>{linkedCase.id} · Linked case</strong>
                    <small>{linkedCase.status}</small>
                  </span>
                  <Icon name="right" size={15} />
                </button>
              )}
              {linkedAppeal && canSee(o.person, "Appeals") && (
                <button onClick={() => go("Appeals", "AP-01")}>
                  <span className="al-related-icon">
                    <Icon name="file" size={17} />
                  </span>
                  <span>
                    <strong>AP-01 · Appeal</strong>
                    <small>{store.appeal?.status}</small>
                  </span>
                  <Icon name="right" size={15} />
                </button>
              )}
            </div>
            {manage && !linkedCase && (
              <div className="al-case-actions">
                <Button onClick={() => action("create-case")}>
                  <Icon name="briefcase" size={15} />
                  Create linked case
                </Button>
                <button className="al-text-link" onClick={() => action("link-case")}>
                  Link existing case
                  <Icon name="right" size={14} />
                </button>
              </div>
            )}
            {!internal && request.id === "Q-01" && !store.appeal && (
              <button className="al-card-link" onClick={() => go("Appeals", "new")}>
                Report a possible false block
                <Icon name="arrow" size={14} />
              </button>
            )}
          </AlertCard>
          {internal && null}
        </aside>
      </div>
    </>
  );
}
