import { useState } from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { appealDate, appealStatusTone, appealTarget, type AppealAction } from "./appeal-data";
import type { AppealRecord } from "./appeal-fixtures";
import { canSee, labelFor } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon, lak } from "./portal-ui";

export default function AppealDetail({
  o,
  record,
  siblings,
  manage,
  action,
}: {
  o: Ops;
  record: AppealRecord;
  siblings: AppealRecord[];
  manage: boolean;
  action: (kind: AppealAction) => void;
}) {
  const { go, internal } = o;
  const [tab, setTab] = useState("Overview");
  const archived = record.source === "Archived demo sample";
  const resolved = record.status === "Resolved";
  const target = appealTarget(record);
  const live = !archived
    ? o.allRows.find((item) => item.id === record.requestId && item.member === record.member)
    : undefined;
  const reviewed = live ? labelFor(live, o.store) : "UNKNOWN";
  const linkedCase =
    internal && canSee(o.person, "Cases")
      ? o.store.cases.find((item) => item.id === record.caseId && item.member === record.member)
      : undefined;
  const events = record.activity.filter((item) => internal || item.visibility === "Shared");
  const evidence = record.evidence.filter(
    (item) => internal || item.visibility === "Member-provided",
  );
  const provide = !resolved && (manage || (!internal && record.status === "Awaiting evidence"));
  const index = siblings.findIndex((item) => item.id === record.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  return (
    <>
      <div className="ap-detail-back">
        <Button onClick={() => go("Appeals")}>
          <Icon name="left" size={16} />
          Back to appeals
        </Button>
        <div className="ap-pager">
          <span>
            {index < 0
              ? "Direct appeal link"
              : `${index + 1} of ${siblings.length} matching appeals`}
          </span>
          <Button
            aria-label="Previous appeal"
            disabled={!previous}
            onClick={() => previous && go("Appeals", previous.id)}
          >
            <Icon name="left" size={16} />
          </Button>
          <Button
            aria-label="Next appeal"
            disabled={!next}
            onClick={() => next && go("Appeals", next.id)}
          >
            <Icon name="right" size={16} />
          </Button>
        </div>
      </div>
      <header data-portal-reveal className="ap-detail-header">
        <div>
          <nav aria-label="Appeal location">
            <span>Investigations</span>
            <Icon name="right" size={12} />
            <button onClick={() => go("Appeals")}>Appeals</button>
            <Icon name="right" size={12} />
            <span>{record.id}</span>
          </nav>
          <div className="ap-detail-title">
            <h1>{record.id}</h1>
            <Pill
              tone={appealStatusTone(record.status)}
              icon={resolved ? "check" : record.status === "Awaiting evidence" ? "clock" : "file"}
            >
              {record.status}
            </Pill>
            <Pill
              tone={
                record.priority === "High"
                  ? "error"
                  : record.priority === "Medium"
                    ? "warning"
                    : "neutral"
              }
              icon="shield"
            >
              {record.priority} priority
            </Pill>
          </div>
          <h2>Payment block review · {record.ref}</h2>
        </div>
        <div className="ap-header-actions">
          {manage && !resolved && (
            <>
              <Button onClick={() => action("assign")}>
                <Icon name="briefcase" size={16} />
                Assign reviewer
              </Button>
              <Button
                primary
                onClick={() => action(record.status === "Received" ? "begin" : "resolve")}
              >
                <Icon name={record.status === "Received" ? "play" : "check"} size={16} />
                {record.status === "Received" ? "Begin review" : "Resolve appeal"}
              </Button>
            </>
          )}
          {!internal && record.status === "Awaiting evidence" && (
            <Button primary onClick={() => action("evidence")}>
              <Icon name="file" size={16} />
              Provide evidence
            </Button>
          )}
        </div>
      </header>
      <div data-portal-reveal className="ap-detail-strip">
        <div>
          <span>Related payment</span>
          <strong>{record.ref}</strong>
        </div>
        <div>
          <span>{internal ? "Assigned reviewer" : "Review team"}</span>
          <strong>{internal ? ownerName(record.owner) : "LAPNET operations"}</strong>
        </div>
        <div>
          <span>{resolved ? "Follow-up state" : "Next review target"}</span>
          <strong className={`ap-target al-tone-${target.tone}`}>
            <Icon name={resolved ? "check" : "clock"} size={16} />
            {target.label}
          </strong>
        </div>
        <div>
          <span>Record source</span>
          <strong>{archived ? "Archived demo" : "Operations snapshot"}</strong>
        </div>
      </div>
      {archived && null}
      <nav className="ap-tabs" aria-label="Appeal detail views">
        {["Overview", "Activity", "Evidence"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
            {value === "Activity" && <span>{events.length}</span>}
            {value === "Evidence" && <span>{evidence.length}</span>}
          </button>
        ))}
      </nav>
      <div className="ap-detail-layout">
        <div className="ap-detail-main">
          {tab === "Overview" && (
            <>
              <Card title={resolved ? "Review outcome" : "Review progress"}>
                <div className="al-card-body">
                  <div
                    className={`ap-review-banner al-tone-${resolved ? "success" : record.status === "Awaiting evidence" ? "warning" : "primary"}`}
                  >
                    <i>
                      <Icon
                        name={
                          resolved
                            ? "check"
                            : record.status === "Awaiting evidence"
                              ? "clock"
                              : "file"
                        }
                        size={22}
                      />
                    </i>
                    <div>
                      <h3>
                        {resolved
                          ? record.disposition
                          : record.status === "Received"
                            ? "Received and awaiting review"
                            : record.status === "Awaiting evidence"
                              ? "Supporting context is needed"
                              : "The review is in progress"}
                      </h3>
                      <p>
                        {resolved
                          ? "The appeal review has concluded. This disposition does not establish a verified fraud or legitimate label."
                          : record.status === "Awaiting evidence"
                            ? record.requestedEvidence
                            : "LAPNET will assess the member's explanation alongside the available evidence. The original payment record is preserved."}
                      </p>
                    </div>
                  </div>
                  <div className="ap-lifecycle" role="list" aria-label="Appeal review states">
                    {["Received", "Under review", "Awaiting evidence", "Resolved"].map(
                      (value, i) => (
                        <span
                          key={value}
                          role="listitem"
                          aria-current={record.status === value ? "step" : undefined}
                        >
                          <i>{i + 1}</i>
                          {value}
                        </span>
                      ),
                    )}
                  </div>
                  {manage && !resolved && (
                    <div className="ap-review-actions">
                      <Button onClick={() => action("request")}>
                        <Icon name="file" size={15} />
                        Request evidence
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
              <Card
                title="Member request"

                action={<Pill icon="globe">{record.member}</Pill>}
              >
                <div className="al-card-body">
                  <p className="ap-reason">{record.reason}</p>
                  <div className="ap-request-meta">
                    <span>
                      <Icon name="clock" size={14} />
                      {appealDate(record.createdAt, true)}
                    </span>
                    <span>
                      {record.requestId} · {record.source}
                    </span>
                  </div>
                </div>
              </Card>
              <Card
                title="Member-facing response"

                action={
                  <Pill tone="primary" icon="eye">
                    Shared with member
                  </Pill>
                }
              >
                <div className="al-card-body">
                  <blockquote className="ap-response">{record.memberReply}</blockquote>
                  {record.status === "Awaiting evidence" && (
                    <div className="ap-requested-evidence">
                      <strong>
                        <Icon name="file" size={16} />
                        Requested supporting context
                      </strong>
                      <p>{record.requestedEvidence}</p>
                      {provide && (
                        <Button onClick={() => action("evidence")}>
                          Provide evidence
                          <Icon name="arrow" size={15} />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </Card>
              {internal && (
                <Card
                  title="Internal review note"

                  action={
                    manage && !resolved ? (
                      <Button onClick={() => action("note")}>
                        <Icon name="file" size={15} />
                        Add note
                      </Button>
                    ) : (
                      <Pill icon="shield">Internal</Pill>
                    )
                  }
                >
                  <div className="al-card-body">
                    <p className="ap-internal-note">{record.internalNote}</p>
                  </div>
                </Card>
              )}
            </>
          )}
          {tab === "Activity" && (
            <Card title="Appeal activity">
              <ol className="ap-timeline">
                {events.map((event, i) => (
                  <li key={`${event.at}-${i}`}>
                    <time>
                      {event.at.slice(11, 16)}
                      <small>{appealDate(event.at)}</small>
                    </time>
                    <i>
                      <Icon
                        name={
                          event.visibility === "Internal"
                            ? "shield"
                            : i === events.length - 1 && resolved
                              ? "check"
                              : "file"
                        }
                        size={16}
                      />
                    </i>
                    <div>
                      <div className="ap-event-title">
                        <h3>{event.title}</h3>
                        {event.visibility === "Internal" && <Pill icon="shield">Internal</Pill>}
                      </div>
                      <p>{event.text}</p>
                      <span>{event.actor}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}
          {tab === "Evidence" && (
            <Card
              title="Supporting references"

              action={
                provide && (
                  <Button onClick={() => action("evidence")}>
                    <Icon name="file" size={15} />
                    Provide evidence
                  </Button>
                )
              }
            >
              <div className="ap-evidence-list">
                {evidence.map((item) => (
                  <article key={item.id}>
                    <i>
                      <Icon name="file" size={20} />
                    </i>
                    <div>
                      <strong>{item.id}</strong>
                      <h3>{item.title}</h3>
                      <p>{item.source}</p>
                    </div>
                    <Pill
                      tone={item.visibility === "Internal" ? "neutral" : "primary"}
                      icon={item.visibility === "Internal" ? "shield" : "eye"}
                    >
                      {item.visibility}
                    </Pill>
                  </article>
                ))}
              </div>
            </Card>
          )}
        </div>
        <aside className="ap-detail-aside">
          <Card title="Original payment">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Member", record.member],
                  ["Request ID", record.requestId],
                  ["Payment time", appealDate(record.requestAt, true)],
                  ["Amount", lak(live?.amount ?? record.amount)],
                  [
                    "Gateway action",
                    <Pill tone="error" icon="ban">
                      {live?.action ?? "BLOCK"}
                    </Pill>,
                  ],
                  ["Dispatch", "Not forwarded"],
                  ["Core outcome", "Not applicable"],
                ]}
              />
              {live && (
                <Button className="ap-full-button" onClick={() => go("Transactions", live.id)}>
                  View transaction
                  <Icon name="arrow" size={15} />
                </Button>
              )}
            </div>
          </Card>
          <Card title="Outcome boundaries">
            <div className="al-card-body">
              <dl className="ap-boundaries">
                <div>
                  <dt>Appeal disposition</dt>
                  <dd>{record.disposition}</dd>
                </div>
                <div>
                  <dt>Original decision</dt>
                  <dd>BLOCK · Preserved</dd>
                </div>
                {internal && (
                  <div>
                    <dt>Reviewed label</dt>
                    <dd>
                      <Pill icon="info">{reviewed}</Pill>
                    </dd>
                  </div>
                )}
              </dl>

              {live && internal && canSee(o.person, "Labels") && (
                <Button className="ap-full-button" onClick={() => go("Labels")}>
                  Open label workspace
                  <Icon name="arrow" size={15} />
                </Button>
              )}
            </div>
          </Card>
          {(linkedCase || live) && (
            <Card title="Related work">
              <div className="ap-related">
                {live && (
                  <button onClick={() => go("Transactions", live.id)}>
                    <Icon name="list" size={18} />
                    <span>
                      {live.ref}
                      <small>{live.id} · Transaction</small>
                    </span>
                    <Icon name="right" size={14} />
                  </button>
                )}
                {live && canSee(o.person, "Alerts") && (
                  <button onClick={() => go("Alerts", "AL-01")}>
                    <Icon name="bell" size={18} />
                    <span>AL-01</span>
                    <Icon name="right" size={14} />
                  </button>
                )}
                {linkedCase && (
                  <button onClick={() => go("Cases", linkedCase.id)}>
                    <Icon name="briefcase" size={18} />
                    <span>
                      {linkedCase.id}
                      <small>{linkedCase.status} · Internal case</small>
                    </span>
                    <Icon name="right" size={14} />
                  </button>
                )}
              </div>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
