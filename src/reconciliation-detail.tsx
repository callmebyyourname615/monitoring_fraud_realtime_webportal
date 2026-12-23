import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { canSee } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon, lak } from "./portal-ui";
import {
  coreTone,
  reconciliationAge,
  reconciliationTarget,
  type ReconciliationAction,
  type ReconciliationRecord,
} from "./reconciliation-data";

export default function ReconciliationDetail({
  o,
  record,
  siblings,
  manage,
  action,
}: {
  o: Ops;
  record: ReconciliationRecord;
  siblings: ReconciliationRecord[];
  manage: boolean;
  action: (kind: ReconciliationAction) => void;
}) {
  const { request, latest, state, later } = record;
  const { go, internal } = o;
  const pending = state === "Unresolved";
  const target = reconciliationTarget(record);
  const cases = canSee(o.person, "Cases")
    ? o.store.cases.filter(
        (item) => item.member === request.member && item.links.includes(request.id),
      )
    : [];
  const index = siblings.findIndex((item) => item.request.id === request.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  const timeline = [
    {
      time: request.time,
      label: "ICT · Gateway",
      icon: "shield",
      title: "Gateway decision recorded",
      text: `Effective action ${request.action}. The request was eligible for core dispatch.`,
      tone: "primary",
    },
    {
      time: "Not supplied",
      label: "Dispatch time",
      icon: "arrow",
      title: "Payment forwarded",
      text: "The stored dispatch state is Sent. Forwarding alone does not confirm the financial outcome.",
      tone: "primary",
    },
    {
      time: "Not supplied",
      label: "Core response time",
      icon:
        request.outcome === "UNKNOWN" ? "clock" : request.outcome === "FAILED" ? "ban" : "check",
      title: `Original core outcome: ${request.outcome}`,
      text:
        request.outcome === "UNKNOWN"
          ? "The original record has no definitive financial outcome. Keep it separate from later updates."
          : "This final outcome is present in the original request fixture. No preceding UNKNOWN state is recorded.",
      tone: coreTone(request.outcome),
    },
    ...(later
      ? [
          {
            time: "10:14:00",
            label: "ICT · Later event",
            icon: "check",
            title: "Authoritative update: SUCCESS",
            text: "EV-REC-03 confirmed the outcome. The original UNKNOWN record remains unchanged.",
            tone: "success",
          },
        ]
      : []),
    {
      time: "10:15:00",
      label: "ICT · Snapshot",
      icon: pending ? "clock" : "check",
      title: pending ? "Awaiting authoritative confirmation" : "Core outcome available",
      text: pending
        ? "Continue status follow-up. No later authoritative status event is stored in this snapshot."
        : "The status check is resolved. Successful and failed payments both have a definitive financial outcome.",
      tone: pending ? "warning" : "success",
    },
  ];
  return (
    <>
      <div className="rc-detail-back">
        <Button onClick={() => go("Reconciliation")}>
          <Icon name="left" size={16} />
          Back to reconciliation
        </Button>
        <div className="rc-pager">
          <span>
            {index < 0
              ? "Direct record link"
              : `${index + 1} of ${siblings.length} matching records`}
          </span>
          <Button
            aria-label="Previous reconciliation record"
            disabled={!previous}
            onClick={() => previous && go("Reconciliation", previous.request.id)}
          >
            <Icon name="left" size={16} />
          </Button>
          <Button
            aria-label="Next reconciliation record"
            disabled={!next}
            onClick={() => next && go("Reconciliation", next.request.id)}
          >
            <Icon name="right" size={16} />
          </Button>
        </div>
      </div>
      <header data-portal-reveal className="rc-detail-header">
        <div>
          <nav aria-label="Reconciliation location">
            <span>Operations</span>
            <Icon name="right" size={12} />
            <button onClick={() => go("Reconciliation")}>Reconciliation</button>
            <Icon name="right" size={12} />
            <span>{request.id}</span>
          </nav>
          <div className="rc-detail-title">
            <h1>{request.ref}</h1>
            <Pill tone={pending ? "warning" : "success"} icon={pending ? "clock" : "check"}>
              {state}
            </Pill>
          </div>
        </div>
        <div className="rc-header-actions">
          {manage && pending && (
            <>
              <Button onClick={() => action("acknowledge")}>
                <Icon name="check" size={16} />
                Acknowledge
              </Button>
              <Button primary onClick={() => action("assign")}>
                <Icon name="briefcase" size={16} />
                Assign follow-up
              </Button>
            </>
          )}
          <Button onClick={() => go("Transactions", request.id)}>
            View transaction
            <Icon name="arrow" size={16} />
          </Button>
        </div>
      </header>
      <div data-portal-reveal className="rc-detail-strip">
        <div>
          <span>Payment amount</span>
          <strong>{lak(request.amount)}</strong>
        </div>
        <div>
          <span>Latest core outcome</span>
          <Pill
            tone={coreTone(latest)}
            icon={latest === "UNKNOWN" ? "clock" : latest === "FAILED" ? "ban" : "check"}
          >
            {latest}
          </Pill>
        </div>
        <div>
          <span>{pending ? "Time since request" : "Follow-up state"}</span>
          <strong>{pending ? `${reconciliationAge(record)} minutes` : "Resolved"}</strong>
        </div>
        <div>
          <span>{internal ? "Follow-up owner" : "Review team"}</span>
          <strong>{internal ? ownerName(record.owner) : "LAPNET operations"}</strong>
        </div>
      </div>
      <div className="rc-detail-layout">
        <div className="rc-detail-main">
          <Card
            title="Financial outcome"

            action={null}
          >
            <div className="al-card-body">
              <div className={`rc-outcome-banner al-tone-${pending ? "warning" : "success"}`}>
                <i>
                  <Icon name={pending ? "clock" : "check"} size={24} />
                </i>
                <div>
                  <h3>
                    {pending ? "Confirmation is still pending" : "A definitive outcome is stored"}
                  </h3>
                </div>
              </div>
              <div className="rc-comparison">
                <div>
                  <span>Original core outcome</span>
                  <Pill
                    tone={coreTone(request.outcome)}
                    icon={
                      request.outcome === "UNKNOWN"
                        ? "clock"
                        : request.outcome === "FAILED"
                          ? "ban"
                          : "check"
                    }
                  >
                    {request.outcome}
                  </Pill>
                </div>
                <Icon name="arrow" size={18} />
                <div>
                  <span>Latest core outcome</span>
                  <Pill
                    tone={coreTone(latest)}
                    icon={latest === "UNKNOWN" ? "clock" : latest === "FAILED" ? "ban" : "check"}
                  >
                    {latest}
                  </Pill>
                  <small>{later ? "EV-REC-03 · 10:14 ICT" : "No later update recorded"}</small>
                </div>
              </div>
              <div className="rc-evidence-caption">
                <Icon name="info" size={16} />
              </div>
            </div>
          </Card>
          <Card title="Request-to-outcome timeline">
            <ol className="rc-timeline">
              {timeline.map((event, i) => (
                <li key={i} className={`al-tone-${event.tone}`}>
                  <time>
                    {event.time}
                    <small>{event.label}</small>
                  </time>
                  <i>
                    <Icon name={event.icon} size={16} />
                  </i>
                  <div>
                    <h3>{event.title}</h3>
                    <p>{event.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
          <Card
            title={internal ? "Follow-up notes" : "Follow-up update"}

            action={
              manage && (
                <Button onClick={() => action("note")}>
                  <Icon name="file" size={15} />
                  Add note
                </Button>
              )
            }
          >
            <div className="al-card-body">
              <div className="rc-note">
                <span>
                  <Icon name={internal ? "shield" : "eye"} size={16} />
                  {internal
                    ? "LAPNET internal · Sample note"
                    : `${request.member} · Read-only update`}
                </span>
                <p>
                  {pending
                    ? internal
                      ? "No definitive core outcome is stored. Assign an operations owner and follow authoritative status events. An UNKNOWN outcome is not a fraud allegation."
                      : "This payment is awaiting confirmation of its financial outcome. LAPNET operations will follow the authoritative status updates."
                    : "The stored core outcome is definitive. Any related alert, investigation or reviewed label follows its own process."}
                </p>
              </div>
            </div>
          </Card>
        </div>
        <aside className="rc-detail-aside">
          <Card title="Follow-up context">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Member", request.member],
                  ["Request ID", request.id],
                  [
                    "Gateway action",
                    <Pill
                      tone={request.action === "MONITOR" ? "warning" : "success"}
                      icon={request.action === "MONITOR" ? "eye" : "check"}
                    >
                      {request.action}
                    </Pill>,
                  ],
                  ["Dispatch state", "Sent"],
                  ["Execution mode", request.mode],
                  ["Snapshot", "10:15 ICT"],
                ]}
              />
            </div>
          </Card>
          <Card title={pending ? "Next follow-up" : "Status review complete"}>
            <div className="al-card-body">
              <div className={`rc-target al-tone-${target.tone}`}>
                <strong>
                  <Icon name={pending ? "clock" : "check"} size={16} />
                  {target.label}
                </strong>
              </div>

              {manage && pending && (
                <Button className="w-full" onClick={() => action("assign")}>
                  Assign follow-up
                  <Icon name="arrow" size={15} />
                </Button>
              )}
            </div>
          </Card>
          <Card title="Related work">
            <div className="rc-related">
              <button onClick={() => go("Transactions", request.id)}>
                <Icon name="list" size={18} />
                <span>
                  {request.ref}
                  <small>{request.id} · Transaction</small>
                </span>
                <Icon name="right" size={14} />
              </button>
              {record.alertId && canSee(o.person, "Alerts") && (
                <button onClick={() => go("Alerts", record.alertId)}>
                  <Icon name="bell" size={18} />
                  <span>
                    {record.alertId}
                    <small>{internal ? "Core outcome alert" : "Payment status alert"}</small>
                  </span>
                  <Icon name="right" size={14} />
                </button>
              )}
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
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
