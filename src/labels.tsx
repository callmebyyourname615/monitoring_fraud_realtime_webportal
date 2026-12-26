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
  canProposeLabel,
  initialLabelFilters,
  labelRecords,
  labelReviewDenial,
  labelTone,
  type LabelAction,
  type LabelFilters,
  type LabelRecord,
} from "./label-data";
import LabelDialog from "./label-dialog";
import "./labels.css";
import { listDate } from "./list-data";
import "./lists.css";
import type { Ops } from "./operations";
import { Button, DataTable, Facts, Icon, PageTitle } from "./portal-ui";

const source = (r: LabelRecord) => (r.archived ? "Archived scenario" : "Current payment review");
const date = (value: string) => (value ? listDate(value, true) : "Not recorded");
const status = (r: LabelRecord) => (
  <Pill
    tone={labelTone(r.status)}
    icon={r.status === "Verified" ? "check" : r.status === "Withdrawn" ? "ban" : "clock"}
  >
    {r.status}
  </Pill>
);
const outcome = (value: string) => <Pill tone={labelTone(value)}>{value}</Pill>;
const mayWithdraw = (r: LabelRecord, o: Ops) =>
  r.status === "Verified" &&
  o.person.id === "SUP-02" &&
  o.person.role === "Supervisor" &&
  r.author !== o.person.id;

function Detail({
  o,
  record: r,
  action,
}: {
  o: Ops;
  record: LabelRecord;
  action: (kind: LabelAction) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const pending = ["Pending review", "Correction pending"].includes(r.status);
  const denial = labelReviewDenial(r, o.person);
  const effective =
    r.status === "Correction pending"
      ? r.revision - 1
      : r.status === "Verified"
        ? r.revision
        : null;
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Labels")}>
        <Icon name="left" size={16} />
        Back to labels
      </Button>
      <header className="ls-detail-header" data-portal-reveal>
        <div>
          <nav aria-label="Label location">
            <span>Learning</span>
            <Icon name="right" size={12} />
            <button onClick={() => o.go("Labels")}>Labels & Feedback</button>
          </nav>
          <div className="ls-detail-title">
            <h1>{r.id}</h1>
            {status(r)}
          </div>
          <h2>{r.title}</h2>
        </div>
        <div className="ls-header-actions">
          {r.status === "Verified" && canProposeLabel(o.person) && (
            <Button onClick={() => action("correct")}>
              <Icon name="file" size={15} />
              Preview correction
            </Button>
          )}
          {mayWithdraw(r, o) && (
            <Button onClick={() => action("withdraw")}>
              <Icon name="ban" size={15} />
              Preview withdrawal
            </Button>
          )}
          {pending && (
            <Button
              primary
              disabled={!!denial}

              onClick={() => action("verify")}
            >
              <Icon name="check" size={15} />
              Preview verification
            </Button>
          )}
        </div>
      </header>
      <div className="ls-detail-strip" data-portal-reveal>
        <div>
          <span>Current reviewed outcome</span>
          <strong>{r.current}</strong>
        </div>
        <div>
          <span>Candidate disposition</span>
          <strong>{r.candidate}</strong>
        </div>
        <div>
          <span>Proposer</span>
          <strong>{ownerName(r.author)}</strong>
        </div>
        <div>
          <span>Independent reviewer</span>
          <strong>{ownerName(r.reviewer)}</strong>
        </div>
      </div>

      <nav className="ls-tabs" aria-label="Label detail views">
        {["Overview", "Evidence", "Revision history"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </nav>
      <div className="lb-detail-grid">
        <div className="lb-detail-main">
          {tab === "Overview" && (
            <>
              <Card title="Outcome review">
                <div className="lb-card-body">
                  <div className="lb-outcomes">
                    <div>
                      <span>Current reviewed outcome</span>
                      {outcome(r.current)}
                    </div>
                    <Icon name="arrow" size={18} />
                    <div>
                      <span>Candidate disposition</span>
                      {outcome(r.candidate)}
                    </div>
                  </div>
                  <p className="lb-prose">{r.reason}</p>
                  <Facts
                    items={[
                      ["Review state", status(r)],
                      ["Source", source(r)],
                      ["Member scope", r.member],
                      ["Updated", date(r.updated)],
                    ]}
                  />
                </div>
              </Card>
              <Card title="Source trace">
                <div className="lb-card-body">
                  {r.archived ? null : (
                    <>
                      <Facts
                        items={[
                          [
                            "Original request",
                            o.link(r.requestId ?? "Not supplied", "Transactions", r.requestId),
                          ],
                          [
                            "Member report batch",
                            o.link(r.batchId ?? "Not supplied", "Member reports", r.batchId),
                          ],
                          ["Report row", r.reportRow ?? "Not supplied"],
                          ["Reported disposition", "LEGITIMATE"],
                        ]}
                      />
                    </>
                  )}
                </div>
              </Card>
            </>
          )}
          {tab === "Evidence" && (
            <Card title="Supporting evidence">
              <div className="lb-evidence">
                {r.evidence.map((e) => (
                  <article key={e.id}>
                    <Icon name="file" size={20} />
                    <div>
                      <h3>{e.title}</h3>
                      <small>{e.id}</small>
                      <p>{e.note}</p>
                    </div>
                  </article>
                ))}
              </div>
              <div className="lb-card-body">
                <Pill
                  tone={r.evidenceReady ? "success" : "warning"}
                  icon={r.evidenceReady ? "check" : "clock"}
                >
                  {r.evidenceReady ? "Evidence ready · Mock" : "Evidence incomplete"}
                </Pill>
              </div>
            </Card>
          )}
          {tab === "Revision history" && (
            <Card title="Revision history">
              <ol className="lb-history">
                {[...r.history].reverse().map((h, index) => (
                  <li key={`${h.revision}:${index}`}>
                    <span className="lb-history-marker">
                      <Icon
                        name={
                          h.state === "Verified"
                            ? "check"
                            : h.state === "Withdrawn"
                              ? "ban"
                              : "file"
                        }
                        size={17}
                      />
                    </span>
                    <article>
                      <div>
                        <h3>
                          <span>Revision {h.revision}</span>
                        </h3>
                        <Pill tone={labelTone(h.state)}>{h.state}</Pill>
                        {outcome(h.outcome)}
                      </div>
                      <small>
                        <span>{date(h.at)}</span>
                        <span> · </span>
                        <span>{h.actor}</span>
                      </small>
                      <p>{h.text}</p>
                    </article>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
        <aside className="lb-detail-aside">
          <Card title="Dataset eligibility">
            <div className="lb-card-body">
              <Pill tone={r.status === "Verified" ? "warning" : "neutral"} icon="layers">
                {r.status === "Verified"
                  ? "Separate dataset review required"
                  : "Excluded from new selection"}
              </Pill>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}

export default function Labels({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: LabelFilters;
  setFilters: Dispatch<SetStateAction<LabelFilters>>;
}) {
  const root = useRef<HTMLDivElement>(null),
    previous = useRef(o.id),
    returning = useRef<{ id: string; scroll: number } | null>(null);
  const [dialog, setDialog] = useState<LabelAction | null>(null);
  const coreActive = Boolean(o.core?.active);
  const records = (coreActive ? (o.core?.labels ?? []) : labelRecords(o.store)).filter(
    (r) => o.scope === "All permitted members" || r.member === o.scope,
  );
  const record = records.find((r) => r.id === o.id),
    q = o.search.trim().toLowerCase();
  const matches = records
    .filter(
      (r) =>
        (filters.status === "All states" || r.status === filters.status) &&
        (filters.source === "All sources" || source(r) === filters.source) &&
        [
          r.id,
          r.title,
          r.member,
          r.author,
          r.reviewer,
          r.current,
          r.candidate,
          r.requestId ?? "",
        ].some((value) => value.toLowerCase().includes(q)),
    )
    .sort((a, b) =>
      filters.sort === "oldest"
        ? a.updated.localeCompare(b.updated)
        : b.updated.localeCompare(a.updated),
    );
  const update = (key: keyof LabelFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  useEffect(() => setDialog(null), [o.id, o.scope, o.person.id, o.person.role]);
  useLayoutEffect(() => {
    const saved = previous.current && !o.id ? returning.current : null;
    previous.current = o.id;
    if (!saved) return;
    let frame = 0,
      attempts = 0;
    const restore = () => {
      const target = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-label-link]") ?? []),
      ].find((el) => el.dataset.labelLink === saved.id && el.getClientRects().length);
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
  const allowed = (kind: LabelAction) =>
    kind === "propose"
      ? canProposeLabel(o.person)
      : !!record &&
        (kind === "verify"
          ? !labelReviewDenial(record, o.person)
          : kind === "correct"
            ? record.status === "Verified" && canProposeLabel(o.person)
            : mayWithdraw(record, o));
  const open = (kind: LabelAction) => {
    if (allowed(kind)) setDialog(kind);
  };
  const link = (r: LabelRecord) => (
    <a
      href={`#labels/${r.id}`}
      className="ls-reference"
      data-label-link={r.id}
      onClick={(event) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        returning.current = { id: r.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
        o.go("Labels", r.id);
      }}
    >
      {r.id}
      <Icon name="arrow" size={14} />
    </a>
  );
  return (
    <div ref={root} className="al-page ls-page lb-page workspace-minimal">
      {o.id ? (
        record ? (
          <Detail key={record.id} o={o} record={record} action={open} />
        ) : (
          <div className="al-card al-unavailable">
            <Icon name="shield" size={28} />
            <h1>Record unavailable in this scope</h1>
            <Button onClick={() => o.go("Labels")}>Back to labels</Button>
          </div>
        )
      ) : (
        <>
          <PageTitle
            title="Labels & Feedback"

            action={
              canProposeLabel(o.person) && (
                <Button primary onClick={() => open("propose")}>
                  <Icon name="file" size={16} />
                  Preview label proposal
                </Button>
              )
            }
          />

          <div className="al-metrics" data-portal-reveal>
            {["Pending review", "Verified", "Correction pending", "Withdrawn"].map((state) => (
              <button
                key={state}
                className={`al-metric al-tone-${labelTone(state)}`}
                aria-pressed={filters.status === state}
                onClick={() => {
                  o.setSearch("");
                  setFilters({ ...initialLabelFilters, status: state });
                }}
              >
                <span>
                  {state}
                  <Icon
                    name={state === "Verified" ? "check" : state === "Withdrawn" ? "ban" : "clock"}
                    size={18}
                  />
                </span>
                <strong>{records.filter((r) => r.status === state).length}</strong>
              </button>
            ))}
          </div>

          <Card title="Outcome review queue">
            <div className="lb-filters">
              <label className="al-field ls-search">
                <span>Search labels</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    value={o.search}
                    onChange={(event) => o.setSearch(event.target.value)}
                    placeholder="Label, request, outcome or reviewer"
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
                <span>Review state</span>
                <select
                  aria-label="Review state"
                  value={filters.status}
                  onChange={(event) => update("status", event.target.value)}
                >
                  {[
                    "All states",
                    "Pending review",
                    "Verified",
                    "Correction pending",
                    "Withdrawn",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Review source</span>
                <select
                  aria-label="Review source"
                  value={filters.source}
                  onChange={(event) => update("source", event.target.value)}
                >
                  {["All sources", "Current payment review", "Archived scenario"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="lb-result">
              <span>{matches.length} matching reviews</span>
              <label className="al-field">
                <span className="sr-only">Sort labels</span>
                <select
                  aria-label="Sort labels"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="updated">Recently updated</option>
                  <option value="oldest">Oldest updated</option>
                </select>
              </label>
              <Button
                onClick={() => {
                  o.setSearch("");
                  setFilters({ ...initialLabelFilters });
                }}
              >
                Reset filters
              </Button>
            </div>
            {matches.length ? (
              <DataTable
                compactAt="wide"
                columns={[
                  "Review / source",
                  "Review state",
                  "Current → candidate",
                  "Member",
                  "Proposer / reviewer",
                  "Updated",
                ]}
                rows={matches.map((r) => ({
                  id: r.id,
                  cells: [
                    <div className="lb-record">
                      {link(r)}
                      <strong>{r.title}</strong>
                      <small>{source(r)}</small>
                    </div>,
                    status(r),
                    <div className="lb-outcome-cell">
                      {outcome(r.current)}
                      <span>
                        <Icon name="arrow" size={12} />
                        {r.candidate}
                      </span>
                      <small>Revision {r.revision}</small>
                    </div>,
                    r.member,
                    <div className="lb-people">
                      <strong>{r.author}</strong>
                      <small>{r.reviewer}</small>
                    </div>,
                    <time>{date(r.updated)}</time>,
                  ],
                }))}
              />
            ) : (
              <div className="al-empty">
                <Icon name="search" size={26} />
                <h3>No matching label reviews</h3>
              </div>
            )}
          </Card>
        </>
      )}
      {dialog && (
        <LabelDialog
          kind={dialog}
          record={dialog === "propose" ? undefined : record}
          scope={o.scope}
          close={() => setDialog(null)}
          preview={() => {
            if (!allowed(dialog)) return;
            o.announce(
              "Mock preview only. No label, revision, dataset, audit record or gateway decision was changed.",
              "info",
            );
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
