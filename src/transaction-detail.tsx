import { useEffect, useRef, useState, type ReactNode } from "react";
import { accountKey } from "./account-data";
import { canSee, labelFor, outcome, type Request } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Icon } from "./portal-ui";
import { RULE_PLAIN_EXPLANATIONS } from "./rule-explanations";
import { TransactionCard, TransactionMode, TransactionStatus, txNumber } from "./transaction-ui";

function DetailFacts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="tx-detail-facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function TransactionDetail({ o, siblings }: { o: Ops; siblings: Request[] }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [o.id]);
  // Resolve details from permitted records, independently of the list's search/time filters.
  // Pin the matched record while viewing the same o.id so 15s live stream refreshes never evict it.
  const pinned = useRef<Request | null>(null);
  const found = o.allRows.find((row) => row.id === o.id);
  if (found) pinned.current = found;
  else if (pinned.current?.id !== o.id) pinned.current = null;
  const record = found ?? pinned.current;
  const back = () => o.go("Transactions");
  if (!record)
    return (
      <>
        <div className="tx-back-row">
          <Button onClick={back}>
            <Icon name="left" size={16} />
            Back to transactions
          </Button>
        </div>
        <div className="tx-card tx-unavailable">
          <Icon name="shield" size={30} />
          <h1>Record unavailable in this scope</h1>

          <Button onClick={back}>Return to transactions</Button>
        </div>
      </>
    );

  const { internal, store, go } = o;
  const liveCore = Boolean(o.core?.active);
  const core = outcome(record, store);
  const reviewed = labelFor(record, store);
  const isBlocked = record.dispatch === "NOT_FORWARDED";
  const laterOutcome = record.id === "Q-03" && store.reconciled;
  const caseLinks = canSee(o.person, "Cases")
    ? (liveCore ? o.core!.cases : store.cases).filter(
        (item) => item.member === record.member && item.links.includes(record.id),
      )
    : [];
  const linkedAlert = liveCore
    ? o.core!.alerts.find((a) => a.requestId === record.id)
    : undefined;
  const alertId = liveCore
    ? (linkedAlert?.id ?? "")
    : record.id === "Q-01"
      ? "AL-01"
      : record.id === "Q-03"
        ? "AL-03"
        : "";
  const matchedRules =
    record.matchedRules && record.matchedRules.length > 0
      ? record.matchedRules
      : linkedAlert?.title
        ? linkedAlert.title.split(",").map((s) => s.trim()).filter(Boolean)
        : [];
  const reasonCodes = (record.reasonCodes ?? []).filter((rc) => !rc.startsWith("FACT:"));
  const ruleCatalogMap = new Map(
    (liveCore ? o.core!.rules : []).map(([rId, rName, rDesc]) => [rId, { name: rName, desc: rDesc }]),
  );
  const riskEvidenceItems =
    matchedRules.length > 0
      ? matchedRules.map((rId) => {
          const plain = RULE_PLAIN_EXPLANATIONS[rId];
          const info = ruleCatalogMap.get(rId);
          const matchingReasons = reasonCodes.filter((rc) => rc.startsWith(`${rId}_`));
          return {
            key: rId,
            translatable: Boolean(plain),
            headline: plain ? plain.title : info ? `${rId} · ${info.name}` : rId,
            why: plain ? plain.why : (info?.desc ?? ""),
            code: matchingReasons.join(", "),
          };
        })
      : reasonCodes.map((rc) => ({
          key: rc,
          translatable: false,
          headline: rc,
          why: "",
          code: "",
        }));
  const isHighRisk =
    record.riskLevel === "High" || Boolean(linkedAlert) || isBlocked || record.would === "BLOCK";
  const riskLevel: "High" | "Medium" | "Low" = isHighRisk
    ? "High"
    : record.action === "MONITOR" || record.would === "MONITOR"
      ? "Medium"
      : "Low";
  const riskScore =
    typeof record.riskScore === "number"
      ? isHighRisk && record.riskScore === 0
        ? 100
        : record.riskScore
      : isHighRisk
        ? 100
        : riskLevel === "Medium"
          ? 50
          : 0;
  const currency = record.currency || "LAK";
  const routeLabel = record.toMember ? `${record.member} → ${record.toMember}` : record.member;
  const activePolicyId = liveCore
    ? (o.core!.policies[0]?.id ?? "CAND-BCEL-W2-20261225-02")
    : "P-07";
  const recordedDateLabel = record.recordedDate || (liveCore ? new Date().toISOString().slice(0, 10) : "17 Dec 2026");
  const index = siblings.findIndex((row) => row.id === record.id);
  const prev = index > 0 ? siblings[index - 1] : null;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  const policyLink = canSee(o.person, "Rules & policies") ? (
    <button className="tx-inline-link" onClick={() => go("Rules & policies")}>
      {activePolicyId}
      <Icon name="right" size={13} />
    </button>
  ) : (
    activePolicyId
  );
  const copy = async () => {
    setCopied(false);
    try {
      await navigator.clipboard.writeText(record.ref);
      setCopied(true);
      o.announce(`Reference ${record.ref} copied.`);
    } catch {
      o.announce(`Could not copy automatically. Reference: ${record.ref}.`, "error");
    }
  };
  const accountLink = (token: string) =>
    canSee(o.person, "Accounts") ? (
      <button
        className="tx-account-token"
        onClick={() => go("Accounts", accountKey(record.member, token))}
      >
        {token}
        <Icon name="right" size={14} />
      </button>
    ) : (
      <strong>{token}</strong>
    );
  const timeline = [
    {
      time: record.time,
      title: "Request recorded",
      text: `${routeLabel} · ${record.id} · ${txNumber(record.amount)} ${currency}`,
      tone: "primary",
      icon: "file",
    },
    {
      time: "",
      title: "Gateway decision recorded",
      text: `${record.action}${record.mode === "SHADOW" ? ` · SHADOW · would ${record.would.toLowerCase()}` : " · ENFORCE"}`,
      tone: isHighRisk ? "error" : record.action === "MONITOR" ? "warning" : "success",
      icon: "shield",
    },
    {
      time: "",
      title: isBlocked ? "Dispatch prevented" : "Forwarded to LMPSCore",
      text: isBlocked
        ? "NOT_FORWARDED · The blocked request did not reach the core."
        : "Dispatch recorded as Sent. Sending alone does not establish payment success.",
      tone: isBlocked ? "error" : "primary",
      icon: isBlocked ? "ban" : "arrow",
    },
    {
      time: "",
      title: "Original core outcome",
      text:
        record.outcome === "Not applicable"
          ? "Not applicable · No core submission."
          : `${record.sourceResultRaw || record.outcome} · ${core}`,
      tone:
        core === "FAILED"
          ? "error"
          : core === "UNKNOWN"
            ? "warning"
            : "success",
      icon: core === "SUCCESS" ? "check" : "clock",
    },
  ];

  return (
    <>
      <div className="tx-back-row">
        <Button onClick={back}>
          <Icon name="left" size={16} />
          Back to transactions
        </Button>
        <div className="tx-record-pager">
          <span>
            {index >= 0
              ? `${index + 1} of ${siblings.length} matching records`
              : "Direct record link"}
          </span>
          <button
            aria-label="Previous transaction"
            disabled={!prev}
            onClick={() => prev && go("Transactions", prev.id)}
          >
            <Icon name="left" size={16} />
          </button>
          <button
            aria-label="Next transaction"
            disabled={!next}
            onClick={() => next && go("Transactions", next.id)}
          >
            <Icon name="right" size={16} />
          </button>
        </div>
      </div>
      <header data-portal-reveal className="tx-detail-header">
        <div>
          <nav aria-label="Transaction location">
            <span>Operations</span>
            <Icon name="right" size={12} />
            <button onClick={back}>Transactions</button>
            <Icon name="right" size={12} />
            <span>Detail</span>
          </nav>
          <div className="tx-detail-title">
            <h1>{record.ref}</h1>
            <TransactionStatus value={core} kind="core" />
            <TransactionStatus value={riskLevel} kind="risk" />
            {internal && <TransactionMode value={record.mode} />}
          </div>
        </div>
        <Button onClick={copy}>
          <Icon name={copied ? "check" : "copy"} size={16} />
          {copied ? "Copied" : "Copy reference"}
        </Button>
      </header>

      <div
        data-portal-reveal
        className={`tx-detail-summary${!internal ? " tx-detail-summary-member" : ""}`}
      >
        <div>
          <span>Requested amount</span>
          <strong>
            {txNumber(record.amount)}
            <small>{currency}</small>
          </strong>
        </div>
        <div>
          <span>Transaction status</span>
          <TransactionStatus value={core} kind="core" />
        </div>
        <div>
          <span>Risk level</span>
          <TransactionStatus value={riskLevel} kind="risk" />
        </div>
        {internal && (
          <div>
            <span>Gateway decision</span>
            <TransactionStatus value={record.action} />
          </div>
        )}
      </div>

      {internal ? (
        <div className="tx-detail-grid">
          <div className="tx-detail-main">
            <TransactionCard
              title="Payment route"

              action={<span className="tx-quiet-tag">{routeLabel}</span>}
            >
              <div className="tx-payment-route">
                <div>
                  <span>Sender</span>
                  <div>
                    <span className="tx-account-avatar">
                      <Icon name="briefcase" size={18} />
                    </span>
                    {accountLink(record.sender)}
                  </div>
                </div>
                <span className="tx-route-arrow">
                  <Icon name="arrow" size={20} />
                </span>
                <div>
                  <span>Receiver</span>
                  <div>
                    <span className="tx-account-avatar">
                      <Icon name="briefcase" size={18} />
                    </span>
                    {accountLink(record.receiver)}
                  </div>
                </div>
              </div>
              {canSee(o.person, "Relationships") && (
                <button
                  className="tx-card-link"
                  onClick={() => go("Relationships", accountKey(record.member, record.receiver))}
                >
                  Explore relationship evidence
                  <Icon name="arrow" size={14} />
                </button>
              )}
            </TransactionCard>

            <TransactionCard
              title={isHighRisk ? "Why this transaction triggered a risk alert" : "Decision evidence"}

              action={
                <span className="tx-quiet-tag">
                  {isHighRisk ? "High risk detected" : "No risk rule triggered"}
                </span>
              }
            >
              <div className="tx-card-body">
                {record.id === "Q-01" ? (
                  <div className="tx-reasons">
                    <div>
                      <span>01</span>
                      <div>
                        <h3>Amount above the sender’s usual activity</h3>
                      </div>
                    </div>
                    <div>
                      <span>02</span>
                      <div>
                        <h3>New recipient for this sender</h3>
                      </div>
                    </div>
                  </div>
                ) : riskEvidenceItems.length > 0 ? (
                  <div className="tx-reasons">
                    {riskEvidenceItems.map((item, idx) => (
                      <div key={item.key}>
                        <span>{String(idx + 1).padStart(2, "0")}</span>
                        <div>
                          <h3 data-i18n={item.translatable ? undefined : "off"}>{item.headline}</h3>
                          {item.why && (
                            <p data-i18n={item.translatable ? undefined : "off"}>{item.why}</p>
                          )}
                          {item.code && (
                            <small className="tx-quiet-tag" data-i18n="off">
                              {item.code}
                            </small>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="tx-evidence-empty">
                    <Icon name={isHighRisk ? "bell" : "check"} size={20} />
                    <div>
                      <strong>
                        {isHighRisk ? "High risk detected" : "No risk rule triggered"}
                      </strong>
                      {!isHighRisk && (
                        <p>This transaction did not trigger any of the 41 active risk rules</p>
                      )}
                    </div>
                  </div>
                )}
                {record.mode === "SHADOW" && null}
                {isBlocked && null}
                {record.outcome === "FAILED" && null}
                <div className="tx-evidence-metadata">
                  <div>
                    <span>Policy version</span>
                    <strong>{policyLink}</strong>
                  </div>
                  <div>
                    <span>Transaction status</span>
                    <strong data-i18n="off">{record.sourceResultRaw || core}</strong>
                  </div>
                  <div>
                    <span>Triggered rules</span>
                    <strong data-i18n="off">
                      {matchedRules.length > 0 ? matchedRules.join(", ") : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Risk score</span>
                    <strong data-i18n="off">{`${riskScore} / 100`}</strong>
                  </div>
                </div>
                <details className="tx-record-metadata">
                  <summary>
                    Additional record metadata
                    <Icon name="down" size={14} />
                  </summary>
                  <DetailFacts
                    items={[
                      [
                        "Decision latency",
                        typeof record.latencyMs === "number" ? `${record.latencyMs} ms` : "Unavailable",
                      ],
                      ["Reviewed outcome", <TransactionStatus value={reviewed} kind="label" />],
                      ["Latest core outcome", <TransactionStatus value={core} kind="core" />],
                      ["Risk level", <TransactionStatus value={riskLevel} kind="risk" />],
                    ]}
                  />
                </details>
              </div>
            </TransactionCard>

            <TransactionCard title="Request-to-outcome timeline">
              <div className="tx-card-body">
                <ol className="tx-timeline">
                  {timeline.map((event) => (
                    <li key={event.title} className={`tx-status-${event.tone}`}>
                      <span className="tx-timeline-icon">
                        <Icon name={event.icon} size={15} />
                      </span>
                      <div>
                        <div className="tx-timeline-title">
                          <h3>{event.title}</h3>
                          {event.time && (
                            <time dateTime={`2026-12-17T${event.time}+07:00`}>
                              {event.time} ICT
                            </time>
                          )}
                        </div>
                        <p>{event.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="tx-later-evidence">
                  <h3>Known later</h3>
                  {laterOutcome ? (
                    <div className="tx-later-item tx-status-success">
                      <Icon name="check" size={17} />
                      <div>
                        <strong>Authoritative core outcome: Success</strong>
                      </div>
                    </div>
                  ) : (
                    <p>No later financial outcome has been recorded.</p>
                  )}
                  {record.id === "Q-01" && store.label !== "UNKNOWN" && (
                    <div className="tx-later-item">
                      <Icon name="file" size={17} />
                      <div>
                        <strong>Member feedback · {store.label}</strong>
                        <p>
                          10:15 ICT · REP-01 revision {store.labelRevision} · Recorded after the
                          gateway decision.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TransactionCard>
          </div>
          <aside className="tx-detail-aside">
            <TransactionCard title="Record information">
              <div className="tx-card-body tx-record-info">
                <DetailFacts
                  items={[
                    ["Request ID", <code>{record.id}</code>],
                    ["Member", routeLabel],
                    ["Recorded date", recordedDateLabel],
                    ["Recorded time", `${record.time} ICT`],
                    ["Currency", currency],
                    ["Transaction status", <TransactionStatus value={core} kind="core" />],
                    ["Risk level", <TransactionStatus value={riskLevel} kind="risk" />],
                    ["Gateway mode", <TransactionMode value={record.mode} />],
                    [
                      "Dispatch state",
                      record.dispatch === "NOT_FORWARDED" ? "Not forwarded" : record.dispatch,
                    ],
                  ]}
                />
              </div>
            </TransactionCard>
            <TransactionCard title="Related work">
              <div className="tx-related-work">
                {alertId && canSee(o.person, "Alerts") && (
                  <button onClick={() => go("Alerts", alertId)}>
                    <span className="tx-related-icon">
                      <Icon name="bell" size={17} />
                    </span>
                    <span>
                      <strong>
                        {`${linkedAlert ? linkedAlert.title : alertId} · ${linkedAlert || record.id === "Q-01" ? "Risk review" : "Core outcome"}`}
                      </strong>
                      <small>
                        {liveCore
                          ? (o.core!.alertStates[alertId] ?? "New")
                          : (store.alerts[alertId] ?? "Recorded")}
                      </small>
                    </span>
                    <Icon name="right" size={15} />
                  </button>
                )}
                {record.id === "Q-03" && canSee(o.person, "Reconciliation") && (
                  <button onClick={() => go("Reconciliation", record.id)}>
                    <span className="tx-related-icon">
                      <Icon name="refresh" size={17} />
                    </span>
                    <span>
                      <strong>Reconciliation</strong>
                      <small>
                        {store.reconciled
                          ? "Authoritative update received"
                          : "Awaiting core status"}
                      </small>
                    </span>
                    <Icon name="right" size={15} />
                  </button>
                )}
                {caseLinks.map((item) => (
                  <button key={item.id} onClick={() => go("Cases", item.id)}>
                    <span className="tx-related-icon">
                      <Icon name="briefcase" size={17} />
                    </span>
                    <span>
                      <strong>{item.id} · Case</strong>
                      <small>{item.status}</small>
                    </span>
                    <Icon name="right" size={15} />
                  </button>
                ))}
                {record.id === "Q-01" && store.appeal && canSee(o.person, "Appeals") && (
                  <button onClick={() => go("Appeals", "AP-01")}>
                    <span className="tx-related-icon">
                      <Icon name="file" size={17} />
                    </span>
                    <span>
                      <strong>AP-01 · Appeal</strong>
                      <small>{store.appeal.status}</small>
                    </span>
                    <Icon name="right" size={15} />
                  </button>
                )}
                {!alertId && !caseLinks.length && (
                  <p className="tx-related-empty">No linked alerts or cases in this snapshot.</p>
                )}
              </div>
              {record.id === "Q-01" && o.write && !store.appeal && canSee(o.person, "Appeals") && (
                <div className="tx-appeal-action">
                  <Button onClick={() => go("Appeals", "new")}>
                    Report possible false block
                    <Icon name="arrow" size={14} />
                  </Button>
                </div>
              )}
            </TransactionCard>
          </aside>
        </div>
      ) : (
        <TransactionCard title="Submission details">
          <div className="tx-card-body">
            <DetailFacts
              items={[
                ["Reference", record.ref],
                ["Request ID", record.id],
                ["Member", routeLabel],
                ["Recorded", `${recordedDateLabel} · ${record.time} ICT`],
                ["Requested amount", `${txNumber(record.amount)} ${currency}`],
                ["Transaction status", <TransactionStatus value={core} kind="core" />],
                ["Risk level", <TransactionStatus value={riskLevel} kind="risk" />],
                ["Gateway action", <TransactionStatus value={record.action} />],
              ]}
            />
            {laterOutcome && null}
            {record.id === "Q-01" && o.write && (
              <div className="tx-member-appeal">
                <Button onClick={() => go("Appeals", store.appeal ? "AP-01" : "new")}>
                  {store.appeal ? "View appeal" : "Report possible false block"}
                  <Icon name="arrow" size={14} />
                </Button>
              </div>
            )}
          </div>
        </TransactionCard>
      )}
    </>
  );
}
