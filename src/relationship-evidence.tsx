import type { ReactNode } from "react";
import { accountKey } from "./account-data";
import { alertRecords } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { canSee, outcome, type Request } from "./demo-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon, lak } from "./portal-ui";
import { relationshipStatus } from "./relationship-data";

export default function RelationshipEvidence({ o, row }: { o: Ops; row?: Request }) {
  if (!row)
    return (
      <Card title="Request evidence">
        <div className="rl-no-selection">
          <Icon name="eye" size={28} />
        </div>
      </Card>
    );
  const financial = outcome(row, o.store);
  const status = relationshipStatus(row, o.store);
  const alert = alertRecords.find(
    (item) => item.requestId === row.id && item.member === row.member,
  );
  const cases = canSee(o.person, "Cases")
    ? o.store.cases.filter((item) => item.member === row.member && item.links.includes(row.id))
    : [];
  return (
    <Card
      title="Request evidence"

      action={
        <Pill
          tone={status.tone}
          icon={status.label === "Blocked" ? "ban" : status.label === "Success" ? "check" : "info"}
        >
          {status.label}
        </Pill>
      }
    >
      <div className="al-card-body">
        <div className="rl-evidence-id">
          <strong>{row.id}</strong>
          <span role="status">Selected request</span>
        </div>
        <p className="rl-evidence-ref">
          {row.ref} · {row.member}
        </p>
        <div className="rl-evidence-route">
          <button
            aria-label={`Open sender ${row.sender}`}
            onClick={() => o.go("Accounts", accountKey(row.member, row.sender))}
          >
            <small>Sender</small>
            <strong>{row.sender}</strong>
          </button>
          <Icon name="arrow" size={18} />
          <button
            aria-label={`Open recipient ${row.receiver}`}
            onClick={() => o.go("Accounts", accountKey(row.member, row.receiver))}
          >
            <small>Recipient</small>
            <strong>{row.receiver}</strong>
          </button>
        </div>
        <div className="rl-evidence-value">
          <span>Request value</span>
          <strong>{lak(row.amount)}</strong>
        </div>
        <Facts
          items={[
            [
              "Gateway action",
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
              </Pill>,
            ],
            [
              "Core outcome",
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
              </Pill>,
            ],
            ["Dispatch", row.dispatch === "NOT_FORWARDED" ? "Not forwarded" : "Sent"],
            ["Execution mode", row.mode],
            ...(row.mode === "SHADOW"
              ? ([
                  [
                    "Shadow signal",
                    <Pill tone="primary" icon="eye">
                      Would {row.would.toLowerCase()}
                    </Pill>,
                  ],
                ] as [string, ReactNode][])
              : []),
          ]}
        />

        <Button
          primary
          className="rl-open-transaction"
          onClick={() => o.go("Transactions", row.id)}
        >
          Open transaction
          <Icon name="arrow" size={16} />
        </Button>
        {(alert || cases.length > 0) && (
          <div className="rl-related">
            <h3>Related follow-up</h3>
            {alert && canSee(o.person, "Alerts") && (
              <button onClick={() => o.go("Alerts", alert.id)}>
                <Icon name="bell" size={17} />
                <span>
                  {alert.id}
                  <small>{alert.category} · Alert</small>
                </span>
                <Icon name="right" size={14} />
              </button>
            )}
            {cases.map((item) => (
              <button key={item.id} onClick={() => o.go("Cases", item.id)}>
                <Icon name="briefcase" size={17} />
                <span>
                  {item.id}
                  <small>{item.status} · Case</small>
                </span>
                <Icon name="right" size={14} />
              </button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
