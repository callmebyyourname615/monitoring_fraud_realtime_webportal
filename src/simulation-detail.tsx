import { useState } from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { listDate } from "./list-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon } from "./portal-ui";
import SimulationChart from "./simulation-chart";
import {
  simulationInputs,
  simulationResults,
  simulationTone,
  type SimulationAction,
  type SimulationRecord,
} from "./simulation-data";

const actionTone = (action: string) =>
  action === "BLOCK" ? "error" : action === "MONITOR" ? "warning" : "success";

export default function SimulationDetail({
  o,
  run,
  manage,
  action,
}: {
  o: Ops;
  run: SimulationRecord;
  manage: boolean;
  action: (kind: SimulationAction) => void;
}) {
  const [tab, setTab] = useState("Impact");
  const rows = simulationResults(run);
  const inputs = simulationInputs(run);
  const changed = rows.filter((row) => row.baseline !== row.candidate);
  const complete = run.state === "Complete";
  const requestLink = (id: string) => (
    <a
      className="ls-reference"
      href={`#transactions/${id}`}
      onClick={(event) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        o.go("Transactions", id);
      }}
    >
      {id}
      <Icon name="arrow" size={13} />
    </a>
  );
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Simulations")}>
        <Icon name="left" size={16} />
        Back to simulations
      </Button>
      <header data-portal-reveal className="ls-detail-header">
        <div>
          <nav aria-label="Simulation location">
            <span>Governance</span>
            <Icon name="right" size={12} />
            <button onClick={() => o.go("Simulations")}>Simulations</button>
            <Icon name="right" size={12} />
            <span>{run.id}</span>
          </nav>
          <div className="ls-detail-title">
            <h1>{run.id}</h1>
            <Pill
              tone={simulationTone(run.state)}
              icon={complete ? "check" : run.state === "Queued" ? "clock" : "info"}
            >
              {run.state}
            </Pill>
          </div>
          <h2>{run.title}</h2>
        </div>
        <div className="ls-header-actions">
          {manage && complete && (
            <Button onClick={() => action("rerun")}>
              <Icon name="refresh" size={16} />
              Preview rerun
            </Button>
          )}
          {manage && run.state === "Queued" && (
            <Button onClick={() => action("cancel")}>Preview cancellation</Button>
          )}
          <Button primary onClick={() => o.go("Rules & policies", run.candidate)}>
            Review candidate
            <Icon name="arrow" size={15} />
          </Button>
        </div>
      </header>
      <div className="ls-detail-strip" data-portal-reveal>
        <div>
          <span>Baseline</span>
          <strong>{run.baseline ?? "Not supplied"}</strong>
        </div>
        <div>
          <span>Candidate</span>
          <strong>{run.candidate}</strong>
        </div>
        <div>
          <span>Input snapshot</span>
          <strong>17 Dec 2026</strong>
        </div>
        <div>
          <span>Prepared by</span>
          <strong>{ownerName(run.owner)}</strong>
        </div>
      </div>

      <div className="al-metrics sm-detail-metrics" data-portal-reveal>
        {[
          {
            label: "Pinned inputs",
            value: inputs.length,
            note: "Requests in the fixed sample",
            tone: "neutral",
            icon: "layers",
          },
          {
            label: "Comparable requests",
            value: complete ? rows.length : "—",
            note: complete ? "Shadow comparisons only" : "Evaluation has not completed",
            tone: "primary",
            icon: "file",
          },
          {
            label: "Changed decisions",
            value: complete ? changed.length : "—",
            note: "Hypothetical action differences",
            tone: "warning",
            icon: "arrow",
          },
          {
            label: "Verified labels",
            value: "Not supplied",
            note: "Accuracy cannot be assessed",
            tone: "neutral",
            icon: "shield",
          },
        ].map((metric) => (
          <div key={metric.label} className={`al-metric al-tone-${metric.tone}`}>
            <span>
              {metric.label}
              <Icon name={metric.icon} size={18} />
            </span>
            <strong>{metric.value}</strong>
          </div>
        ))}
      </div>
      <nav className="ls-tabs" aria-label="Simulation detail views">
        {["Impact", "Changed decisions", "Coverage", "Validation"].map((value) => (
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
          {tab === "Impact" &&
            (complete ? (
              <>
                <SimulationChart rows={rows} />
                <Card title="What changed">
                  <div className="al-card-body">
                    <div className="sm-delta">
                      <span className="sm-delta-number">1</span>
                      <div>
                        <strong>Block → Monitor</strong>
                      </div>
                    </div>
                    <Button onClick={() => setTab("Changed decisions")}>
                      Inspect changed request
                      <Icon name="arrow" size={15} />
                    </Button>
                  </div>
                </Card>
              </>
            ) : (
              <Card
                title={run.state === "Queued" ? "Comparison not started" : "Comparison needs data"}
              >
                <div className="sm-empty-result">
                  <Icon name={run.state === "Queued" ? "clock" : "info"} size={30} />
                  <h2>
                    {run.state === "Queued"
                      ? "Awaiting mock evaluation"
                      : "An approved baseline is missing"}
                  </h2>
                  <p>{run.description}</p>
                  <Button
                    onClick={() => setTab(run.state === "Queued" ? "Coverage" : "Validation")}
                  >
                    {run.state === "Queued"
                      ? "Inspect pinned inputs"
                      : "Review missing requirements"}
                    <Icon name="arrow" size={14} />
                  </Button>
                </div>
              </Card>
            ))}
          {tab === "Changed decisions" && (
            <Card title="Changed hypothetical decisions">
              {complete ? (
                <>
                  <div className="sm-request-list">
                    {changed.map((row) => {
                      const request = inputs.find((input) => input.id === row.requestId)!;
                      return (
                        <article key={row.requestId}>
                          <div className="sm-request-top">
                            {requestLink(request.id)}
                            <span>
                              {request.ref} · {request.member}
                            </span>
                            <Pill tone="warning">Changed</Pill>
                          </div>
                          <div className="sm-decision-flow">
                            <div>
                              <small>Baseline · P-07</small>
                              <Pill tone={actionTone(row.baseline)}>{row.baseline}</Pill>
                            </div>
                            <Icon name="arrow" size={19} />
                            <div>
                              <small>Candidate · P-08</small>
                              <Pill tone={actionTone(row.candidate)}>{row.candidate}</Pill>
                            </div>
                          </div>
                          <p>{row.reason}</p>
                          <Facts
                            items={[
                              ["Original gateway", request.action],
                              ["Gateway mode", request.mode],
                              ["Pinned core outcome", request.outcome],
                              ["Request amount", `${request.amount.toLocaleString("en-GB")} LAK`],
                            ]}
                          />
                        </article>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="sm-empty-result">
                  <h2>Results unavailable</h2>
                </div>
              )}
            </Card>
          )}
          {tab === "Coverage" && (
            <Card title="Pinned input coverage">
              <div className="sm-coverage-summary">
                <strong>
                  {complete ? "2 / 5" : "—"} <span>comparable requests</span>
                </strong>
              </div>
              <div className="sm-coverage-list">
                {inputs.map((request) => {
                  const result = rows.find((row) => row.requestId === request.id);
                  return (
                    <article key={request.id}>
                      <div>
                        {requestLink(request.id)}
                        <small>
                          {request.ref} · {request.member} · {request.time} ICT
                        </small>
                      </div>
                      <div>
                        <Pill tone={complete && result ? "success" : "neutral"}>
                          {complete ? (result ? "Comparable" : "Excluded") : "Not evaluated"}
                        </Pill>
                        <p>
                          {complete
                            ? result
                              ? "Stored shadow pair available"
                              : "Enforce mode · Outside shadow subset"
                            : run.state === "Queued"
                              ? "Queued input"
                              : "No approved in-scope baseline"}
                        </p>
                      </div>
                      <div>
                        <small>Original gateway / core</small>
                        <strong>
                          {request.action} / {request.outcome}
                        </strong>
                      </div>
                    </article>
                  );
                })}
              </div>
            </Card>
          )}
          {tab === "Validation" && (
            <>
              <Card title="Validation and limitations">
                <div className="sm-validation-list">
                  {[
                    {
                      title: "Pinned scope and versions",
                      text: `${run.member} · ${run.baseline ?? "No baseline"} → ${run.candidate} r${run.revision}`,
                      state: run.baseline ? "Recorded" : "Missing",
                      tone: run.baseline ? "primary" : "warning",
                    },
                    {
                      title: "Comparable evidence",
                      text: complete
                        ? "Two stored shadow pairs; three inputs excluded."
                        : "Comparable evidence has not been produced.",
                      state: complete ? "Partial coverage" : "Not available",
                      tone: "warning",
                    },
                    {
                      title: "Verified outcome coverage",
                      text: "Fraud labels are not supplied. Precision, recall and false-block rates cannot be inferred from gateway actions.",
                      state: "Missing",
                      tone: "warning",
                    },
                    {
                      title: "Executable policy coverage",
                      text: "Full executable predicates and production feature history are not supplied.",
                      state: "Not available",
                      tone: "neutral",
                    },
                    {
                      title: "Activation and independent review",
                      text: "No simulation result authorizes deployment. Approval and rollout require a separate authorized review.",
                      state: "Not authorized",
                      tone: "neutral",
                    },
                  ].map((item) => (
                    <article key={item.title}>
                      <Icon name="info" size={18} />
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.text}</p>
                      </div>
                      <Pill tone={item.tone}>{item.state}</Pill>
                    </article>
                  ))}
                </div>
              </Card>
              <Card title="Stored run history">
                <ol className="ls-timeline">
                  {run.history.map((event) => (
                    <li key={event.at}>
                      <time>{event.at}</time>
                      <i>
                        <Icon name="file" size={16} />
                      </i>
                      <div>
                        <h3>{event.title}</h3>
                        <p>{event.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            </>
          )}
        </div>
        <aside className="ls-detail-aside">
          <Card title="Comparison context">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Simulation ID", run.id],
                  ["Member scope", run.member],
                  ["Baseline revision", run.baseline ? `${run.baseline} r1` : "Not supplied"],
                  ["Candidate revision", `${run.candidate} r${run.revision}`],
                  ["Created", listDate(run.createdAt, true)],
                  ["Evaluation source", "Stored mock fixture"],
                  ["Input known at", "17 Dec 2026 · 10:10 ICT"],
                ]}
              />
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
