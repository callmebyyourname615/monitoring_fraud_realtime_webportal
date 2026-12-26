import { useState } from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { canSee, rules } from "./demo-data";
import { listDate } from "./list-data";
import type { Ops } from "./operations";
import { policyTone, type PolicyAction, type PolicyRecord } from "./policy-data";
import { Button, Facts, Icon } from "./portal-ui";

export default function PolicyDetail({
  o,
  record,
  manage,
  action,
}: {
  o: Ops;
  record: PolicyRecord;
  manage: boolean;
  action: (kind: PolicyAction) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const p = record.predicate;
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Rules & policies")}>
        <Icon name="left" size={16} />
        Back to policy library
      </Button>
      <header data-portal-reveal className="ls-detail-header">
        <div>
          <nav aria-label="Policy location">
            <span>Governance</span>
            <Icon name="right" size={12} />
            <button onClick={() => o.go("Rules & policies")}>Rules & policies</button>
            <Icon name="right" size={12} />
            <span>{record.id}</span>
          </nav>
          <div className="ls-detail-title">
            <h1>{record.id}</h1>
            <Pill
              tone={policyTone(record.status)}
              icon={record.status === "Approved" ? "check" : "file"}
            >
              {record.status}
            </Pill>
            <Pill icon="layers">Revision {record.revision}</Pill>
          </div>
          <h2>{record.title}</h2>
        </div>
        <div className="ls-header-actions">
          <Button onClick={() => action("compare")}>
            <Icon name="layers" size={16} />
            Compare with baseline
          </Button>
          {manage &&
            (record.status === "Draft" ? (
              <>
                <Button onClick={() => action("revise")}>Revise candidate</Button>
                <Button primary onClick={() => action("submit")}>
                  Submit for independent review
                </Button>
              </>
            ) : record.status === "Approved" ? (
              <Button onClick={() => action("draft")}>Preview new draft</Button>
            ) : null)}
        </div>
      </header>
      <div data-portal-reveal className="ls-detail-strip">
        <div>
          <span>Member scope</span>
          <strong>{record.member}</strong>
        </div>
        <div>
          <span>Policy owner</span>
          <strong>{ownerName(record.owner)}</strong>
        </div>
        <div>
          <span>Independent reviewer</span>
          <strong>
            {record.reviewer === "Unassigned" ? "Awaiting review" : ownerName(record.reviewer)}
          </strong>
        </div>
        <div>
          <span>Rule references</span>
          <strong>{record.rules.length}</strong>
        </div>
      </div>
      <nav className="ls-tabs" aria-label="Policy detail views">
        {["Overview", "Rule bindings", "History"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </nav>
      <div className="ls-detail-layout">
        <div className="ls-detail-main">
          {tab === "Overview" && (
            <>
              <Card title="Policy summary">
                <div className="al-card-body">
                  <p className="pl-summary">{record.summary}</p>
                  <div className="pl-note">
                    <Icon name="info" size={17} />
                  </div>
                </div>
              </Card>
              <Card title="Predicate and data requirements">
                <div className="al-card-body">
                  {p ? (
                    <>
                      <div className="pl-predicate">
                        <span>{p.feature}</span>
                        <strong>
                          {p.operator} {p.threshold} {p.unit}
                        </strong>
                        <small>
                          {p.window} minute window · {p.logic} conditions
                        </small>
                      </div>
                      <Facts
                        items={[
                          ["Signal feature", p.feature],
                          ["Operator", p.operator],
                          ["Threshold", `${p.threshold} ${p.unit}`],
                          ["Window in minutes", String(p.window)],
                          ["Minimum eligible observations", String(p.minimum)],
                          ["Predicate logic", p.logic],
                          [
                            "Missing-data behavior",
                            record.member === "TEST_A"
                              ? "Use approved baseline P-07"
                              : "Hold candidate from evaluation",
                          ],
                        ]}
                      />
                    </>
                  ) : null}
                </div>
              </Card>
              <Card title="Review rationale">
                <div className="al-card-body">
                  <p className="pl-summary">{record.rationale}</p>
                </div>
              </Card>
            </>
          )}
          {tab === "Rule bindings" && (
            <Card title="Referenced signals">
              <div className="pl-rule-bindings">
                {record.rules.map((id) => {
                  const rule = rules.find((row) => row[0] === id);
                  return (
                    <article key={id}>
                      <Pill tone="primary" icon="file">
                        {id}
                      </Pill>
                      <div>
                        <h3>{rule?.[1] ?? id}</h3>
                        <p>{rule?.[2] ?? "Not supplied"}</p>
                      </div>
                      <Pill icon="info">Illustrative</Pill>
                    </article>
                  );
                })}
              </div>
            </Card>
          )}
          {tab === "History" && (
            <Card title="Policy revision history">
              <ol className="ls-timeline">
                {record.history.map((event, i) => (
                  <li key={i}>
                    <time>
                      {event.at.slice(11, 16)}
                      <small>{listDate(event.at)}</small>
                    </time>
                    <i>
                      <Icon
                        name={
                          record.status === "Approved" && i === record.history.length - 1
                            ? "check"
                            : "file"
                        }
                        size={16}
                      />
                    </i>
                    <div>
                      <h3>{event.title}</h3>
                      <p>{event.text}</p>
                      <span>{ownerName(event.actor)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
        <aside className="ls-detail-aside">
          <Card title="Independent review">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Proposer", ownerName(record.owner)],
                  ["Reviewer", ownerName(record.reviewer)],
                  ["Approval reference", record.approval || "Not recorded"],
                  [
                    "Effective status",
                    record.status === "Approved" ? "Stored baseline only" : "Not effective",
                  ],
                ]}
              />
              {canSee(o.person, "Approvals") && (
                <Button
                  className="ls-full-button"
                  onClick={() =>
                    o.go(
                      "Approvals",
                      record.id === "P-09"
                        ? "APR-P09"
                        : record.id === "P-07"
                          ? "APV-P07-DEMO"
                          : undefined,
                    )
                  }
                >
                  Open approval queue
                  <Icon name="arrow" size={15} />
                </Button>
              )}
            </div>
          </Card>
          {record.id === "P-08" && canSee(o.person, "Simulations") && (
            <Card title="Stored comparison">
              <div className="al-card-body">
                <Button className="ls-full-button" onClick={() => o.go("Simulations", "SIM-P08")}>
                  Open simulation
                  <Icon name="arrow" size={15} />
                </Button>
              </div>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
