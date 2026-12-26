import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import {
  approvalReady,
  approvalRecords,
  approvalTone,
  initialApprovalFilters,
  reviewEligibility,
  type ApprovalAction,
  type ApprovalFilters,
  type ApprovalRecord,
} from "./approval-data";
import ApprovalDialog from "./approval-dialog";
import "./approvals.css";
import { listDate } from "./list-data";
import "./lists.css";
import type { Ops } from "./operations";
import { Button, Facts, Icon, PageTitle } from "./portal-ui";
const date = (value: string) => (value ? listDate(value, true) : "Not supplied");
function Changes({ record }: { record: ApprovalRecord }) {
  return (
    <div className="av-changes">
      {record.changes.map(([field, before, after]) => (
        <article key={field}>
          <h3>{field}</h3>
          <div>
            <small>Before</small>
            <p>{before}</p>
          </div>
          <Icon name="arrow" size={16} />
          <div>
            <small>After</small>
            <p>{after}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
function Detail({
  o,
  record,
  action,
}: {
  o: Ops;
  record: ApprovalRecord;
  action: (kind: ApprovalAction) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const denial = reviewEligibility(record, o.person),
    ready = approvalReady(record);
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Approvals")}>
        <Icon name="left" size={16} />
        Back to approvals
      </Button>
      <header className="ls-detail-header" data-portal-reveal>
        <div>
          <nav aria-label="Approval location">
            <span>Governance</span>
            <Icon name="right" size={12} />
            <button onClick={() => o.go("Approvals")}>Approvals</button>
          </nav>
          <div className="ls-detail-title">
            <h1>{record.id}</h1>
            <Pill
              tone={approvalTone(record.status)}
              icon={record.status === "Approved" ? "check" : "file"}
            >
              {record.status}
            </Pill>
          </div>
          <h2>{record.title}</h2>
        </div>
        {!denial && (
          <div className="ls-header-actions">
            <Button onClick={() => action("return")}>Return for revision</Button>
            <Button onClick={() => action("reject")}>
              <Icon name="ban" size={15} />
              Reject
            </Button>
            <Button
              primary
              disabled={!ready}

              onClick={() => action("approve")}
            >
              <Icon name="check" size={15} />
              Approve
            </Button>
          </div>
        )}
      </header>
      <div className="ls-detail-strip" data-portal-reveal>
        <div>
          <span>Proposer</span>
          <strong>{ownerName(record.author)}</strong>
        </div>
        <div>
          <span>Independent reviewer</span>
          <strong>
            {record.reviewer === "Unassigned" ? "Unassigned" : ownerName(record.reviewer)}
          </strong>
        </div>
        <div>
          <span>Frozen revision</span>
          <strong>{record.version}</strong>
        </div>
        <div>
          <span>Review expiry</span>
          <strong>{date(record.expiry)}</strong>
        </div>
      </div>

      <nav className="ls-tabs" aria-label="Approval detail views">
        {["Overview", "Changes", "Evidence", "Activity"].map((value) => (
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
              <Card title="Review rationale">
                <div className="al-card-body av-prose">{record.reason}</div>
              </Card>
              <Card title="Review requirements">
                <div className="av-checks">
                  {record.checks.map((check) => (
                    <article key={check.label}>
                      <Icon name={check.blocking ? "info" : "check"} size={18} />
                      <div>
                        <h3>{check.label}</h3>
                        <p>{check.value}</p>
                      </div>
                      <Pill tone={check.blocking ? "warning" : "neutral"}>
                        {check.blocking ? "Needs attention" : "Recorded"}
                      </Pill>
                    </article>
                  ))}
                </div>
              </Card>
              <Card title="Change summary">
                <Changes record={{ ...record, changes: record.changes.slice(0, 2) }} />
                {record.changes.length > 2 && (
                  <div className="al-card-body">
                    <Button onClick={() => setTab("Changes")}>
                      View all changes
                      <Icon name="arrow" size={14} />
                    </Button>
                  </div>
                )}
              </Card>
            </>
          )}
          {tab === "Changes" && (
            <Card title="Before and after">
              <Changes record={record} />
            </Card>
          )}
          {tab === "Evidence" && (
            <Card title="Review evidence">
              <div className="av-evidence">
                {record.evidence.map((item) => (
                  <article key={item.id}>
                    <Icon name="file" size={19} />
                    <div>
                      <h3>{item.title}</h3>
                      <strong>{item.id}</strong>

                      {item.page && o.link("Open source record", item.page, item.target)}
                    </div>
                  </article>
                ))}
              </div>
            </Card>
          )}
          {tab === "Activity" && (
            <Card title="Review timeline">
              {record.history.length ? (
                <ol className="ls-timeline">
                  {record.history.map((event, index) => (
                    <li key={index}>
                      <time>
                        {event.at.slice(11, 16)}
                        <small>{date(event.at)}</small>
                      </time>
                      <i>
                        <Icon name="file" size={16} />
                      </i>
                      <div>
                        <h3>{event.title}</h3>
                        <p>{event.text}</p>
                        <span>{ownerName(event.actor)}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="al-card-body av-prose">
                  No timestamped history was supplied for this prototype request.
                </p>
              )}
            </Card>
          )}
        </div>
        <aside className="ls-detail-aside">
          <Card title="Review context">
            <div className="al-card-body">
              <Facts
                items={[
                  ["Request", record.id],
                  ["Type", record.type],
                  ["Member scope", record.member],
                  ["Frozen revision", record.version],
                  ["Updated", date(record.updated)],
                  ["Review expiry", date(record.expiry)],
                ]}
              />
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
export default function Approvals({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: ApprovalFilters;
  setFilters: Dispatch<SetStateAction<ApprovalFilters>>;
}) {
  const root = useRef<HTMLDivElement>(null),
    previous = useRef(o.id),
    returning = useRef<{ id: string; scroll: number } | null>(null);
  const [dialog, setDialog] = useState<ApprovalAction | null>(null);
  const liveCore = Boolean(o.core?.active);
  const records = (liveCore ? (o.core?.approvals ?? []) : approvalRecords(o.store.proposals)).filter(
    (record) => o.scope === "All permitted members" || record.member === o.scope,
  );
  const record = records.find((record) => record.id === o.id),
    q = o.search.trim().toLowerCase();
  const matches = records
    .filter(
      (r) =>
        (filters.status === "All states" || r.status === filters.status) &&
        (filters.type === "All types" || r.type === filters.type) &&
        [r.id, r.title, r.member, r.version, r.author, r.reviewer].some((value) =>
          value.toLowerCase().includes(q),
        ),
    )
    .sort((a, b) =>
      filters.sort === "expiry"
        ? (a.expiry || "9999").localeCompare(b.expiry || "9999")
        : b.updated.localeCompare(a.updated),
    );
  const types = [...new Set(records.map((r) => r.type))];
  const reset = () => {
    o.setSearch("");
    setFilters({ ...initialApprovalFilters });
  };
  const update = (key: keyof ApprovalFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const link = (r: ApprovalRecord) => (
    <a
      className="ls-reference"
      data-approval-link={r.id}
      href={`#approvals/${r.id}`}
      onClick={(event) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        returning.current = { id: r.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
        o.go("Approvals", r.id);
      }}
    >
      {r.id}
      <Icon name="arrow" size={14} />
    </a>
  );
  const badge = (r: ApprovalRecord) => (
    <Pill
      tone={approvalTone(r.status)}
      icon={r.status === "Approved" ? "check" : r.status === "Rejected" ? "ban" : "clock"}
    >
      {r.status}
    </Pill>
  );
  useEffect(() => setDialog(null), [o.id, o.scope, o.person.id, o.person.role]);
  useLayoutEffect(() => {
    const saved = previous.current && !o.id ? returning.current : null;
    previous.current = o.id;
    if (!saved) return;
    let frame = 0,
      attempts = 0;
    const restore = () => {
      const target = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-approval-link]") ?? []),
      ].find((el) => el.dataset.approvalLink === saved.id && el.getClientRects().length);
      if (
        (root.current?.closest('[aria-busy="true"]') ||
          (target && getComputedStyle(target).visibility === "hidden")) &&
        attempts++ < 180
      ) {
        frame = requestAnimationFrame(restore);
        return;
      }
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      target?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [o.id]);
  const openAction = (kind: ApprovalAction) => {
    if (
      record &&
      !reviewEligibility(record, o.person) &&
      (kind !== "approve" || approvalReady(record))
    )
      setDialog(kind);
  };
  return (
    <div ref={root} className="al-page ls-page av-page workspace-minimal">
      {o.id ? (
        record ? (
          <Detail key={record.id} o={o} record={record} action={openAction} />
        ) : (
          <div className="al-card al-unavailable">
            <Icon name="shield" size={28} />
            <h1>Record unavailable in this scope</h1>
            <Button onClick={() => o.go("Approvals")}>Back to approvals</Button>
          </div>
        )
      ) : (
        <>
          <PageTitle title="Approvals" />

          <div className="al-metrics" data-portal-reveal>
            {[
              {
                label: "Review requests",
                value: records.length,
                status: "All states",
                tone: "neutral",
                icon: "layers",
              },
              {
                label: "Pending review",
                value: records.filter((r) => r.status === "Pending review").length,
                status: "Pending review",
                tone: "warning",
                icon: "clock",
              },
              {
                label: "Approved",
                value: records.filter((r) => r.status === "Approved").length,
                status: "Approved",
                tone: "success",
                icon: "check",
              },
              {
                label: "Returned for revision",
                value: records.filter((r) => r.status === "Returned for revision").length,
                status: "Returned for revision",
                tone: "warning",
                icon: "file",
              },
            ].map((item) => (
              <button
                key={item.label}
                className={`al-metric al-tone-${item.tone}`}
                onClick={() => {
                  o.setSearch("");
                  setFilters({ ...initialApprovalFilters, status: item.status });
                }}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>

          <Card title="Approval queue">
            <div className="av-filters">
              <label className="al-field ls-search">
                <span>Search approvals</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    value={o.search}
                    onChange={(event) => o.setSearch(event.target.value)}
                    placeholder="Request, revision, proposer or member"
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member scope</span>
                <select
                  aria-label="Member scope"
                  value={o.scope}
                  onChange={(event) => o.changeScope(event.target.value)}
                >
                  {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Approval status</span>
                <select
                  aria-label="Approval status"
                  value={filters.status}
                  onChange={(event) => update("status", event.target.value)}
                >
                  {["All states", ...new Set(records.map((r) => r.status))].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Change type</span>
                <select
                  aria-label="Change type"
                  value={filters.type}
                  onChange={(event) => update("type", event.target.value)}
                >
                  {["All types", ...types].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="av-result">
              <span>{matches.length} matching requests</span>
              <label className="al-field">
                <span className="sr-only">Sort approvals</span>
                <select
                  aria-label="Sort approvals"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="updated">Recently updated</option>
                  <option value="expiry">Earliest expiry</option>
                </select>
              </label>
              <Button onClick={reset}>Reset filters</Button>
            </div>
            {matches.length ? (
              <>
                <div className="av-table-wrap">
                  <table className="av-table">
                    <thead>
                      <tr>
                        {[
                          "Request / revision",
                          "Status",
                          "Member",
                          "Proposer / reviewer",
                          "Evidence readiness",
                          "Updated",
                        ].map((label) => (
                          <th scope="col" key={label}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((r) => (
                        <tr key={r.id}>
                          <td>
                            {link(r)}
                            <strong>{r.title}</strong>
                            <small>
                              {r.type} · {r.version}
                            </small>
                          </td>
                          <td>{badge(r)}</td>
                          <td>
                            <Pill>{r.member}</Pill>
                          </td>
                          <td>
                            <strong>{ownerName(r.author)}</strong>
                            <small>
                              {r.reviewer === "Unassigned" ? "Unassigned" : ownerName(r.reviewer)}
                            </small>
                          </td>
                          <td>
                            <Pill tone={approvalReady(r) ? "neutral" : "warning"}>
                              {approvalReady(r) ? "Recorded" : "Needs attention"}
                            </Pill>
                          </td>
                          <td>
                            <time>{date(r.updated)}</time>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="av-mobile">
                  {matches.map((r) => (
                    <article key={r.id}>
                      <div>
                        {link(r)}
                        {badge(r)}
                      </div>
                      <h3>{r.title}</h3>
                      <p>
                        {r.member} · {r.version}
                      </p>
                      <p>
                        {ownerName(r.author)} →{" "}
                        {r.reviewer === "Unassigned" ? "Unassigned" : ownerName(r.reviewer)}
                      </p>
                      <small>{date(r.updated)}</small>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="al-unavailable">
                <Icon name="search" size={26} />
                <h2>No matching approvals</h2>
                <Button onClick={reset}>Reset filters</Button>
              </div>
            )}
          </Card>
        </>
      )}
      {dialog &&
        record &&
        !reviewEligibility(record, o.person) &&
        (dialog !== "approve" || approvalReady(record)) && (
          <ApprovalDialog
            record={record}
            kind={dialog}
            close={() => setDialog(null)}
            preview={() => {
              if (liveCore && record) {
                const revMatch = record.version.match(/r(\d+)$/);
                const rev = revMatch ? Number(revMatch[1]) : 1;
                void o.core?.reviewApproval(record.id, dialog, rev, "portal_review");
              }
              setDialog(null);
              o.announce(
                "Review preview only. No approval, policy or payment was changed.",
                "info",
              );
            }}
          />
        )}
    </div>
  );
}
