import { useState } from "react";
import { buildAccounts } from "./account-data";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import { canSee } from "./demo-data";
import { listDate, listStateTone, type ListAction, type ListEntry } from "./list-data";
import type { Ops } from "./operations";
import { Button, Facts, Icon } from "./portal-ui";

export default function ListDetail({
  o,
  entry,
  siblings,
  manage,
  action,
}: {
  o: Ops;
  entry: ListEntry;
  siblings: ListEntry[];
  manage: boolean;
  action: (kind: ListAction) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const watch = entry.kind === "Watchlist";
  const index = siblings.findIndex((item) => item.id === entry.id);
  const previous = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 ? siblings[index + 1] : undefined;
  const account = buildAccounts(o.allRows).find(
    (item) => item.member === entry.member && item.token === entry.token,
  );
  return (
    <>
      <div className="ls-detail-back">
        <Button onClick={() => o.go("Lists")}>
          <Icon name="left" size={16} />
          Back to lists
        </Button>
        <div className="ls-pager">
          <span>
            {index < 0
              ? "Direct entry link"
              : `${index + 1} of ${siblings.length} matching entries`}
          </span>
          <Button
            aria-label="Previous list entry"
            disabled={!previous}
            onClick={() => previous && o.go("Lists", previous.id)}
          >
            <Icon name="left" size={16} />
          </Button>
          <Button
            aria-label="Next list entry"
            disabled={!next}
            onClick={() => next && o.go("Lists", next.id)}
          >
            <Icon name="right" size={16} />
          </Button>
        </div>
      </div>
      <header data-portal-reveal className="ls-detail-header">
        <div>
          <nav aria-label="List entry location">
            <span>Intelligence</span>
            <Icon name="right" size={12} />
            <button onClick={() => o.go("Lists")}>Lists</button>
            <Icon name="right" size={12} />
            <span>{entry.id}</span>
          </nav>
          <div className="ls-detail-title">
            <h1>{entry.id}</h1>
            <Pill tone={watch ? "warning" : "error"} icon={watch ? "eye" : "shield"}>
              {entry.kind}
            </Pill>
            <Pill
              tone={listStateTone(entry.status)}
              icon={
                entry.status === "Active" ? "check" : entry.status === "Revoked" ? "ban" : "clock"
              }
            >
              {entry.status}
            </Pill>
          </div>
          <h2>
            {entry.token} · {entry.member} scope
          </h2>
        </div>
        {manage && (
          <div className="ls-header-actions">
            {["Active", "Expired"].includes(entry.status) && (
              <Button onClick={() => action("renew")}>
                <Icon name="refresh" size={16} />
                Propose renewal
              </Button>
            )}
            {entry.status === "Active" && (
              <Button onClick={() => action("revoke")}>
                <Icon name="ban" size={16} />
                Propose revocation
              </Button>
            )}
          </div>
        )}
      </header>
      <div data-portal-reveal className="ls-detail-strip">
        <div>
          <span>Account token</span>
          <strong>{entry.token}</strong>
        </div>
        <div>
          <span>Proposer</span>
          <strong>{ownerName(entry.proposer)}</strong>
        </div>
        <div>
          <span>Independent reviewer</span>
          <strong>
            {entry.reviewer === "Unassigned" ? "Awaiting review" : ownerName(entry.reviewer)}
          </strong>
        </div>
        <div>
          <span>{entry.status === "Pending" ? "Proposed expiry" : "Valid until"}</span>
          <strong>{listDate(entry.validUntil)}</strong>
        </div>
      </div>
      <nav className="ls-tabs" aria-label="List entry views">
        {["Overview", "Activity", "Evidence"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
            {value === "Activity" && <span>{entry.history.length}</span>}
            {value === "Evidence" && <span>{entry.evidence.length}</span>}
          </button>
        ))}
      </nav>
      <div className="ls-detail-layout">
        <div className="ls-detail-main">
          {tab === "Overview" && (
            <>
              <Card title="Purpose and authority">
                <div className="al-card-body">
                  <div className={`ls-purpose al-tone-${watch ? "warning" : "error"}`}>
                    <Icon name={watch ? "eye" : "shield"} size={23} />
                    <div>
                      <h3>
                        {watch
                          ? "Watch only · No blocking authority"
                          : "Restriction authority · Illustrative only"}
                      </h3>
                    </div>
                  </div>
                  <p className="ls-reason">{entry.reason}</p>
                  <Facts
                    items={[
                      ["Entry scope", `${entry.member} · ${entry.token}`],
                      ["Direction", entry.direction],
                      ["Authority reference", entry.authority || "Not applicable · Watch only"],
                      ["Source", entry.issuer],
                    ]}
                  />
                </div>
              </Card>
              <Card title="Validity and lifecycle">
                <div className="al-card-body">
                  <Facts
                    items={[
                      [
                        entry.status === "Pending" ? "Proposed start" : "Valid from",
                        listDate(entry.validFrom, true),
                      ],
                      [
                        entry.status === "Pending" ? "Proposed end" : "Valid until",
                        listDate(entry.validUntil, true),
                      ],
                      ...(entry.revokedAt
                        ? ([["Revoked at", listDate(entry.revokedAt, true)]] as [string, string][])
                        : []),
                    ]}
                  />
                </div>
              </Card>
            </>
          )}
          {tab === "Activity" && (
            <Card title="Entry activity">
              <ol className="ls-timeline">
                {entry.history.map((event, i) => (
                  <li key={`${event.at}-${i}`}>
                    <time>
                      {event.at.slice(11, 16)}
                      <small>{listDate(event.at)}</small>
                    </time>
                    <i>
                      <Icon
                        name={
                          i === entry.history.length - 1 && entry.status === "Revoked"
                            ? "ban"
                            : event.title.includes("review")
                              ? "shield"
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
          {tab === "Evidence" && (
            <Card title="Evidence references">
              <div className="ls-evidence-list">
                {entry.evidence.map((item) => (
                  <article key={item.id}>
                    <i>
                      <Icon name="file" size={21} />
                    </i>
                    <div>
                      <strong>{item.id}</strong>
                      <h3>{item.title}</h3>
                      <p>{item.source}</p>
                    </div>
                    <Pill icon="shield">Internal</Pill>
                  </article>
                ))}
              </div>
            </Card>
          )}
        </div>
        <aside className="ls-detail-aside">
          <Card title="Review provenance">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Proposer", `${ownerName(entry.proposer)} · ${entry.proposer}`],
                  [
                    "Reviewer",
                    entry.reviewer === "Unassigned"
                      ? "Pending independent review"
                      : `${ownerName(entry.reviewer)} · ${entry.reviewer}`,
                  ],
                  ["Approval reference", entry.approvalRef || "Not recorded"],
                  ["Created", listDate(entry.createdAt, true)],
                ]}
              />
            </div>
          </Card>
          <Card title="Observed account context">
            <div className="al-card-body">
              <strong className="ls-context-token">{entry.token}</strong>

              {account && canSee(o.person, "Accounts") && (
                <Button className="ls-full-button" onClick={() => o.go("Accounts", account.id)}>
                  Open account profile
                  <Icon name="arrow" size={15} />
                </Button>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
