import { useState } from "react";
import { accountKey } from "./account-data";
import { ownerName } from "./alert-data";
import { AlertCard as CaseCard, AlertPill as CasePill } from "./alert-ui";
import { caseMeta, caseStatusTone, caseTarget, type CaseAction } from "./case-data";
import type { Case } from "./demo-data";
import { labelFor, outcome } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon, Tabs, lak } from "./portal-ui";

export default function CaseDetail({
  o,
  record,
  siblings,
  manage,
  action,
}: {
  o: Ops;
  record: Case;
  siblings: Case[];
  manage: boolean;
  action: (kind: CaseAction) => void;
}) {
  const { go, store } = o;
  const meta = caseMeta(record);
  const target = caseTarget(record);
  const [tab, setTab] = useState("Overview");
  const [audience, setAudience] = useState("All notes");
  const linked = o.allRows.filter(
    (row) => row.member === record.member && record.links.includes(row.id),
  );
  const accounts = [...new Set(linked.flatMap((row) => [row.sender, row.receiver]))];
  const index = siblings.findIndex((item) => item.id === record.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  const resolved = record.status === "Resolved";
  const mainAction: CaseAction = resolved
    ? "reopen"
    : record.status === "Open"
      ? "assign"
      : ["Assigned", "Reopened"].includes(record.status)
        ? "start"
        : "resolve";
  const mainLabel = resolved
    ? "Reopen case"
    : mainAction === "assign"
      ? "Assign case"
      : mainAction === "start"
        ? "Start investigation"
        : "Resolve case";
  const notes = record.notes.filter(
    (note) => audience === "All notes" || note.visibility === "Member-visible",
  );
  const timeline = meta?.history ?? [
    {
      time: "10:15",
      title: "Case snapshot",
      text: "This record is part of the local demonstration.",
      actor: record.owner,
    },
  ];
  const currentStep =
    (
      { Open: 0, Assigned: 1, Investigating: 2, Resolved: 3, Reopened: 4 } as Record<string, number>
    )[record.status] ?? 0;
  return (
    <>
      <div className="cs-detail-back">
        <Button onClick={() => go("Cases")}>
          <Icon name="left" size={16} />
          Back to cases
        </Button>
        <div className="cs-pager">
          <span>
            {index < 0 ? "Direct case link" : `${index + 1} of ${siblings.length} matching cases`}
          </span>
          <Button
            aria-label="Previous case"
            disabled={!previous}
            onClick={() => previous && go("Cases", previous.id)}
          >
            <Icon name="left" size={16} />
          </Button>
          <Button
            aria-label="Next case"
            disabled={!next}
            onClick={() => next && go("Cases", next.id)}
          >
            <Icon name="right" size={16} />
          </Button>
        </div>
      </div>
      <header data-portal-reveal className="cs-detail-header">
        <div>
          <nav aria-label="Case location">
            <span>Investigations</span>
            <Icon name="right" size={12} />
            <button onClick={() => go("Cases")}>Cases</button>
            <Icon name="right" size={12} />
            <span>{record.id}</span>
          </nav>
          <div className="cs-detail-id">
            <h1>{record.id}</h1>
            <CasePill tone={caseStatusTone(record.status)} icon={resolved ? "check" : "briefcase"}>
              {record.status}
            </CasePill>
            <CasePill
              tone={
                record.severity === "High"
                  ? "error"
                  : record.severity === "Medium"
                    ? "warning"
                    : "neutral"
              }
              icon="shield"
            >
              {record.severity} priority
            </CasePill>
          </div>
          <h2>{record.title}</h2>
        </div>
        {manage && (
          <div className="cs-header-actions">
            <Button onClick={() => action("escalate")} disabled={resolved}>
              <Icon name="arrow" size={16} />
              Escalate
            </Button>
            <Button primary onClick={() => action(mainAction)}>
              <Icon
                name={resolved ? "refresh" : mainAction === "resolve" ? "check" : "briefcase"}
                size={16}
              />
              {mainLabel}
            </Button>
          </div>
        )}
      </header>
      <div data-portal-reveal className="cs-detail-strip">
        <div>
          <span>Case owner</span>
          <strong>{ownerName(record.owner)}</strong>
        </div>
        <div>
          <span>Next review</span>
          <strong className={`cs-target al-tone-${target.tone}`}>
            <Icon name={resolved ? "check" : "clock"} size={16} />
            {target.label}
          </strong>
        </div>
        <div>
          <span>Connected evidence</span>
          <strong>
            {linked.length} {linked.length === 1 ? "transaction" : "transactions"}
          </strong>
        </div>
        <div>
          <span>Snapshot</span>
          <strong>17 Dec 2026 · 10:15</strong>
        </div>
      </div>
      <nav className="cs-tabs" aria-label="Case detail views">
        {["Overview", "Activity", "Evidence"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
            {value === "Activity" && <span>{timeline.length}</span>}
            {value === "Evidence" && <span>{meta?.evidence.length ?? 0}</span>}
          </button>
        ))}
      </nav>
      <div className="cs-detail-layout">
        <div className="cs-detail-main">
          {tab === "Overview" && (
            <>
              <CaseCard
                title="Investigation summary"

                action={<CasePill icon="shield">Internal</CasePill>}
              >
                <div className="al-card-body">
                  <p className="cs-summary">{meta?.summary ?? record.title}</p>
                  <div className="cs-next-step">
                    <span>
                      <Icon name={resolved ? "check" : "arrow"} size={17} />
                      {resolved ? "Review complete" : "Next follow-up"}
                    </span>
                    <p>
                      {meta?.nextStep ??
                        "Review the linked evidence and document the investigation rationale."}
                    </p>
                  </div>
                  <div className="cs-lifecycle" role="list" aria-label="Case lifecycle">
                    {["Open", "Assigned", "Investigating", "Resolved", "Reopened"].map(
                      (step, i) => (
                        <span
                          role="listitem"
                          key={step}
                          aria-current={i === currentStep ? "step" : undefined}
                        >
                          <i>{i < currentStep ? <Icon name="check" size={12} /> : i + 1}</i>
                          {step}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </CaseCard>
              <CaseCard
                title="Linked transactions"

                action={
                  manage && (
                    <Button onClick={() => action("link")}>
                      <Icon name="layers" size={15} />
                      Link transaction
                    </Button>
                  )
                }
              >
                <div className="cs-linked-list">
                  {linked.map((row) => (
                    <article key={row.id}>
                      <div className="cs-linked-top">
                        <div>
                          <button
                            className="cs-record-link"
                            onClick={() => go("Transactions", row.id)}
                          >
                            {row.ref}
                            <Icon name="right" size={14} />
                          </button>
                          <p>
                            {row.id} · {row.member} · {row.time} ICT
                          </p>
                        </div>
                        <strong>{lak(row.amount)}</strong>
                      </div>
                      <div className="cs-payment-facts">
                        <div>
                          <span>Effective action</span>
                          <CasePill
                            tone={
                              row.action === "BLOCK"
                                ? "error"
                                : row.action === "MONITOR"
                                  ? "warning"
                                  : "success"
                            }
                            icon={
                              row.action === "BLOCK"
                                ? "ban"
                                : row.action === "MONITOR"
                                  ? "eye"
                                  : "check"
                            }
                          >
                            {row.action}
                          </CasePill>
                        </div>
                        <div>
                          <span>Core outcome</span>
                          <strong>{outcome(row, store)}</strong>
                        </div>
                        <div>
                          <span>{row.mode === "SHADOW" ? "Shadow signal" : "Execution mode"}</span>
                          <strong>
                            {row.mode === "SHADOW" ? `Would ${row.would.toLowerCase()}` : row.mode}
                          </strong>
                        </div>
                        <div>
                          <span>Reviewed label</span>
                          <strong>{labelFor(row, store)}</strong>
                        </div>
                      </div>
                    </article>
                  ))}
                  {!linked.length && (
                    <p className="cs-inline-empty">No linked transactions in this scope.</p>
                  )}
                </div>
              </CaseCard>
              <CaseCard
                title="Investigation notes"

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
                  <Tabs
                    values={["All notes", "Member preview"]}
                    value={audience}
                    onChange={setAudience}
                  />
                  {audience === "Member preview" && null}
                  <div className="cs-notes">
                    {notes.map((note, i) => (
                      <article key={i}>
                        <div>
                          <strong>
                            {audience === "Member preview"
                              ? "LAPNET operations"
                              : ownerName(note.actor)}
                          </strong>
                          <CasePill
                            tone={note.visibility === "Member-visible" ? "primary" : "neutral"}
                            icon={note.visibility === "Member-visible" ? "eye" : "shield"}
                          >
                            {note.visibility}
                          </CasePill>
                        </div>
                        <p>{note.text}</p>
                      </article>
                    ))}
                    {!notes.length && (
                      <div className="cs-inline-empty">No member-visible notes in this sample.</div>
                    )}
                  </div>
                </div>
              </CaseCard>
            </>
          )}
          {tab === "Activity" && (
            <CaseCard
              title="Case activity"

              action={<CasePill icon="clock">{timeline.length} events</CasePill>}
            >
              <ol className="cs-timeline">
                {timeline.map((event, i) => (
                  <li key={`${event.time}-${i}`}>
                    <time>
                      {event.time}
                      <small>ICT</small>
                    </time>
                    <i>
                      <Icon
                        name={
                          i === timeline.length - 1 ? (resolved ? "check" : "activity") : "file"
                        }
                        size={16}
                      />
                    </i>
                    <div>
                      <h3>{event.title}</h3>
                      <p>{event.text}</p>
                      <span>
                        {ownerName(event.actor)} · {event.actor}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </CaseCard>
          )}
          {tab === "Evidence" && (
            <CaseCard
              title="Evidence register"

              action={
                manage && (
                  <Button onClick={() => action("evidence")}>
                    <Icon name="file" size={15} />
                    Add reference
                  </Button>
                )
              }
            >
              <div className="cs-evidence-list">
                {meta?.evidence.map((item) => (
                  <article key={item.id}>
                    <i>
                      <Icon name="file" size={20} />
                    </i>
                    <div>
                      <strong>{item.id}</strong>
                      <h3>{item.title}</h3>
                      <p>
                        {item.source} · {record.member}
                      </p>
                    </div>
                    <CasePill icon="shield">{item.access}</CasePill>
                  </article>
                ))}
                {!meta?.evidence.length && (
                  <p className="cs-inline-empty">No evidence references in this sample.</p>
                )}
              </div>
            </CaseCard>
          )}
        </div>
        <aside className="cs-detail-aside">
          <CaseCard
            title="Case context"
            action={
              manage && (
                <button className="cs-small-link" onClick={() => action("assign")}>
                  Change owner
                </button>
              )
            }
          >
            <div className="al-card-body">
              <Facts
                items={[
                  ["Member", record.member],
                  ["Category", record.category],
                  ["Created", `${meta?.createdAt ?? "10:15"} ICT`],
                  [
                    "Source",
                    record.source ? (
                      <button className="cs-small-link" onClick={() => go("Alerts", record.source)}>
                        {record.source}
                        <Icon name="right" size={12} />
                      </button>
                    ) : (
                      "Analyst review"
                    ),
                  ],
                  ["Disposition", record.disposition ?? "Pending review"],
                ]}
              />
            </div>
          </CaseCard>
          <CaseCard title="Connected accounts">
            <div className="cs-account-list">
              {accounts.map((account) => (
                <button
                  key={account}
                  onClick={() => go("Accounts", accountKey(record.member, account))}
                >
                  <Icon name="graph" size={16} />
                  <span>
                    {account}
                    <small>{record.member} · Account token</small>
                  </span>
                  <Icon name="right" size={14} />
                </button>
              ))}
            </div>
          </CaseCard>
          {record.links.includes("Q-03") && (
            <div className="cs-followup-card">
              <Icon name="clock" size={21} />
              <h2>Follow the financial outcome</h2>
              <p>
                {store.reconciled
                  ? "A later authoritative update is available. Review it separately from the original gateway record."
                  : "The stored core outcome is unknown. Check Reconciliation for authoritative updates."}
              </p>
              <Button onClick={() => go("Reconciliation", "Q-03")}>
                Open reconciliation
                <Icon name="arrow" size={15} />
              </Button>
            </div>
          )}
          {record.links.includes("Q-01") && (
            <div className="cs-followup-card">
              <Icon name="shield" size={21} />
              <h2>Member coordination</h2>

              <Button onClick={() => go("Appeals", store.appeal ? "AP-01" : "new")}>
                View appeal workspace
                <Icon name="arrow" size={15} />
              </Button>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
