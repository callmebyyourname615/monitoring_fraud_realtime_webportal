import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import { canSee } from "./demo-data";
import { listDate } from "./list-data";
import "./lists.css";
import "./member-reports.css";
import type { Ops } from "./operations";
import { Button, Dialog, Facts, Icon, PageTitle } from "./portal-ui";
import ReportChart from "./report-chart";
import {
  canPreviewReports,
  initialReportFilters,
  reportCounts,
  reportRequest,
  reportTone,
  scopedReportBatches,
  validationStates,
  type ReportBatch,
  type ReportFilters,
} from "./report-data";
const date = (value: string) => listDate(value, true);
function Preview({ o, batch, close }: { o: Ops; batch?: ReportBatch; close: () => void }) {
  const [member, setMember] = useState(
    batch?.member ?? (o.scope === "All permitted members" ? "TEST_A" : o.scope),
  );
  const [error, setError] = useState(false);
  const errorId = useId();
  return (
    <Dialog title={batch ? "Preview report context" : "Preview batch submission"} close={close}>
      <form
        className="al-action-form"
        onSubmit={(event) => {
          event.preventDefault();
          const context = event.currentTarget.querySelector("textarea")!;
          if (!context.value.trim()) {
            setError(true);
            context.focus();
            return;
          }
          close();
          o.announce(
            "Report preview only. No batch, review, audit record or payment was changed.",
            "info",
          );
        }}
      >
        <label>
          <span>Member scope</span>
          <select
            value={member}
            disabled={!!batch || !o.internal}
            onChange={(event) => setMember(event.target.value)}
          >
            {(batch
              ? [batch.member]
              : o.scope === "All permitted members"
                ? ["TEST_A", "TEST_B"]
                : [o.scope]
            ).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <Facts
          items={[
            ["Batch", batch?.id ?? "New batch preview"],
            ["Sample filename", batch?.file ?? "member-report-demo.csv"],
            ["Source", "Synthetic metadata only"],
          ]}
        />
        <label>
          <span>Supporting context</span>
          <textarea
            required
            rows={4}
            maxLength={1500}
            aria-invalid={error}
            aria-describedby={error ? errorId : undefined}
            onChange={() => setError(false)}
          />
        </label>
        {error && (
          <p id={errorId} role="alert" className="text-block">
            Enter supporting context.
          </p>
        )}

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit">
            Preview action
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
function BatchDetail({ o, batch, preview }: { o: Ops; batch: ReportBatch; preview: () => void }) {
  const [tab, setTab] = useState("Records"),
    [status, setStatus] = useState("All states"),
    [selected, setSelected] = useState(batch.rows[0]?.id ?? "");
  const inspector = useRef<HTMLElement>(null),
    rowsRoot = useRef<HTMLDivElement>(null);
  const rows = batch.rows.filter((row) => status === "All states" || row.status === status);
  const row = rows.find((row) => row.id === selected) ?? rows[0];
  const source = row && canSee(o.person, "Transactions") ? reportRequest(batch, row) : undefined;
  const history = batch.history.filter((event) => o.internal || event.visibility === "shared");
  const inspect = (id: string) => {
    setSelected(id);
    requestAnimationFrame(() => {
      if (matchMedia("(max-width:1100px)").matches) {
        inspector.current?.scrollIntoView({ block: "start" });
        inspector.current?.focus({ preventScroll: true });
      }
    });
  };
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Member reports")}>
        <Icon name="left" size={16} />
        Back to report batches
      </Button>
      <header className="ls-detail-header" data-portal-reveal>
        <div>
          <nav aria-label="Report location">
            <span>Learning</span>
            <Icon name="right" size={12} />
            <button onClick={() => o.go("Member reports")}>Member reports</button>
          </nav>
          <div className="ls-detail-title">
            <h1>{batch.id}</h1>
            <Pill
              tone={reportTone(batch.status)}
              icon={batch.status === "Review complete" ? "check" : "info"}
            >
              {batch.status}
            </Pill>
          </div>
          <h2>{batch.title}</h2>
        </div>
        {canPreviewReports(o.person) && (
          <Button onClick={preview}>
            Preview report context
            <Icon name="file" size={16} />
          </Button>
        )}
      </header>
      <div className="ls-detail-strip" data-portal-reveal>
        <div>
          <span>Reporting member</span>
          <strong>{batch.member}</strong>
        </div>
        <div>
          <span>Received</span>
          <strong>{date(batch.received)}</strong>
        </div>
        <div>
          <span>Received rows</span>
          <strong>{batch.rows.length}</strong>
        </div>
        <div>
          <span>Verified labels</span>
          <strong>Not supplied</strong>
        </div>
      </div>

      <nav className="ls-tabs" aria-label="Batch detail views">
        {["Records", "Validation", "History"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </nav>
      {tab === "Records" && (
        <div className="ls-detail-layout rp-detail-layout">
          <div className="ls-detail-main" ref={rowsRoot}>
            <Card title="Reported rows">
              <div className="rp-row-filter">
                <label className="al-field">
                  <span>Validation status</span>
                  <select
                    aria-label="Validation status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                  >
                    {["All states", ...validationStates].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <span>{rows.length} matching rows</span>
              </div>
              <div className="rp-rows">
                {rows.map((item) => (
                  <article key={item.id} className={item.id === row?.id ? "rp-selected" : ""}>
                    <div>
                      <button
                        className="ls-reference"
                        data-report-row={item.id}
                        aria-pressed={item.id === row?.id}
                        onClick={() => inspect(item.id)}
                      >
                        {item.id}
                        <Icon name="arrow" size={14} />
                      </button>
                      <Pill tone={reportTone(item.status)}>{item.status}</Pill>
                    </div>
                    <h3>{item.ref || "Not supplied"}</h3>
                    <p>
                      {item.requestId || "Request ID missing"} ·{" "}
                      {item.amount === null
                        ? "Amount missing"
                        : `${item.amount.toLocaleString("en-GB")} ${item.currency}`}
                    </p>
                    <small>{item.claim}</small>
                  </article>
                ))}
              </div>
              {!rows.length && <p className="al-unavailable">No rows in this category</p>}
            </Card>
          </div>
          <aside
            className="ls-detail-aside rp-inspector"
            tabIndex={-1}
            ref={inspector}
            aria-label="Selected report row"
          >
            {row ? (
              <>
                <Card title="Selected report row">
                  <div className="al-card-body">
                    <Pill tone={reportTone(row.status)}>{row.status}</Pill>
                    <Facts
                      items={[
                        ["Reporting member", batch.member],
                        ["Submitted request ID", row.requestId || "Not supplied"],
                        ["Submitted reference", row.ref],
                        ["Submitted time", row.time ? `${row.time} ICT` : "Not supplied"],
                        [
                          "Submitted amount",
                          row.amount === null
                            ? "Not supplied"
                            : `${row.amount.toLocaleString("en-GB")} ${row.currency}`,
                        ],
                        ["Member claim", row.claim],
                        ["Verified disposition", "Not supplied"],
                        ...(row.duplicateOf
                          ? [["Duplicate of", row.duplicateOf] as [string, string]]
                          : []),
                      ]}
                    />
                    <p className="rp-prose mt-4">{row.note}</p>
                    <Button
                      className="mt-3"
                      onClick={() => {
                        const target = rowsRoot.current?.querySelector<HTMLButtonElement>(
                          `[data-report-row="${row.id}"]`,
                        );
                        target?.scrollIntoView({ block: "center" });
                        target?.focus({ preventScroll: true });
                      }}
                    >
                      Back to report rows
                    </Button>
                  </div>
                </Card>
                {source ? (
                  <Card title="Stored gateway context">
                    <div className="al-card-body">
                      <Facts
                        items={[
                          ["Scoped identity", `${source.member} / ${source.id}`],
                          ["Gateway action", source.action],
                          ["Core outcome", source.outcome],
                        ]}
                      />
                      {o.link("Open transaction", "Transactions", source.id)}
                    </div>
                  </Card>
                ) : null}
              </>
            ) : (
              <Card title="Selected report row">
                <p className="al-card-body">No rows in this category</p>
              </Card>
            )}
          </aside>
        </div>
      )}
      {tab === "Validation" && (
        <div className="ls-detail-layout">
          <ReportChart rows={batch.rows} />
        </div>
      )}
      {tab === "History" && (
        <Card title="Batch review history">
          <ol className="ls-timeline">
            {history.map((event, index) => (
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
                  <Pill>{event.visibility === "internal" ? "Internal" : "Shared"}</Pill>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}
      <Card title="Batch provenance">
        <div className="al-card-body">
          <Facts
            items={[
              ["Sample filename", batch.file],
              ["Revision", String(batch.revision)],
              ["Checksum", batch.digest],
              ["Reporter", o.internal ? ownerName(batch.reporter) : batch.member],
              ["Reviewer", o.internal ? ownerName(batch.reviewer) : "LAPNET review team"],
              ["Data type", "Synthetic metadata only"],
            ]}
          />
        </div>
      </Card>
    </>
  );
}
export default function MemberReports({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: ReportFilters;
  setFilters: Dispatch<SetStateAction<ReportFilters>>;
}) {
  const root = useRef<HTMLDivElement>(null),
    previous = useRef(o.id),
    returning = useRef<{ id: string; scroll: number } | null>(null);
  const [dialog, setDialog] = useState(false);
  const coreActive = Boolean(o.core?.active);
  const permitted = coreActive
    ? (o.core?.memberReports ?? []).filter(
        (batch) => o.scope === "All permitted members" || batch.member === o.scope,
      )
    : scopedReportBatches(o.scope),
    batch = permitted.find((batch) => batch.id === o.id),
    q = o.search.trim().toLowerCase();
  const matches = permitted
    .filter(
      (batch) =>
        (filters.status === "All states" || batch.status === filters.status) &&
        [batch.id, batch.title, batch.file, batch.member].some((value) =>
          value.toLowerCase().includes(q),
        ),
    )
    .sort((a, b) =>
      filters.sort === "oldest"
        ? a.received.localeCompare(b.received)
        : b.received.localeCompare(a.received),
    );
  const rows = matches.flatMap((batch) => batch.rows),
    counts = reportCounts(rows);
  const reset = () => {
    o.setSearch("");
    setFilters({ ...initialReportFilters });
  };
  const link = (batch: ReportBatch) => (
    <a
      href={`#member-reports/${batch.id}`}
      className="ls-reference"
      data-report-link={batch.id}
      onClick={(event) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        returning.current = { id: batch.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
        o.go("Member reports", batch.id);
      }}
    >
      {batch.id}
      <Icon name="arrow" size={14} />
    </a>
  );
  useEffect(() => setDialog(false), [o.id, o.scope, o.person.id]);
  useLayoutEffect(() => {
    const saved = previous.current && !o.id ? returning.current : null;
    previous.current = o.id;
    if (!saved) return;
    let frame = 0,
      attempts = 0;
    const restore = () => {
      const target = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-report-link]") ?? []),
      ].find((el) => el.dataset.reportLink === saved.id && el.getClientRects().length);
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
  return (
    <div ref={root} className="al-page ls-page rp-page workspace-minimal">
      {o.id ? (
        batch ? (
          <BatchDetail key={batch.id} o={o} batch={batch} preview={() => setDialog(true)} />
        ) : (
          <div className="al-card al-unavailable">
            <Icon name="shield" size={28} />
            <h1>Record unavailable in this scope</h1>
            <Button onClick={() => o.go("Member reports")}>Back to report batches</Button>
          </div>
        )
      ) : (
        <>
          <PageTitle
            title="Member reports"

            action={
              canPreviewReports(o.person) && (
                <Button primary onClick={() => setDialog(true)}>
                  <Icon name="file" size={16} />
                  Preview batch submission
                </Button>
              )
            }
          />

          <div className="al-metrics" data-portal-reveal>
            {[
              { label: "Report batches", value: matches.length, icon: "layers", tone: "primary" },
              { label: "Received rows", value: rows.length, icon: "file", tone: "neutral" },
              {
                label: "Matched rows",
                value: counts.find((item) => item.state === "Matched")?.count ?? 0,
                icon: "check",
                tone: "success",
              },
              {
                label: "Rows needing follow-up",
                value: rows.filter((row) =>
                  ["Unmatched", "Conflicting", "Incomplete"].includes(row.status),
                ).length,
                icon: "info",
                tone: "warning",
              },
            ].map((item) => (
              <div key={item.label} className={`al-metric al-tone-${item.tone}`}>
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>

          <Card title="Report batch library">
            <div className="rp-filters">
              <label className="al-field ls-search">
                <span>Search report batches</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    value={o.search}
                    onChange={(event) => o.setSearch(event.target.value)}
                    placeholder="Batch ID, member or sample filename"
                  />
                </div>
              </label>
              {o.internal ? (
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
              ) : (
                <div className="rp-scope">
                  <strong>{o.scope}</strong>
                </div>
              )}
              <label className="al-field">
                <span>Batch status</span>
                <select
                  aria-label="Batch status"
                  value={filters.status}
                  onChange={(event) =>
                    setFilters((previous) => ({ ...previous, status: event.target.value }))
                  }
                >
                  {["All states", "Needs attention", "Review complete"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Sort batches</span>
                <select
                  aria-label="Sort batches"
                  value={filters.sort}
                  onChange={(event) =>
                    setFilters((previous) => ({ ...previous, sort: event.target.value }))
                  }
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </label>
            </div>
            <div className="rp-results">
              <span>{matches.length} matching batches</span>
              <Button onClick={reset}>Reset filters</Button>
            </div>
            {matches.length ? (
              <>
                <div className="rp-table-wrap">
                  <table className="rp-table">
                    <thead>
                      <tr>
                        {[
                          "Batch / source",
                          "Member",
                          "Status",
                          "Received rows",
                          "Matched / total",
                          "Received",
                        ].map((label) => (
                          <th scope="col" key={label}>
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((batch) => (
                        <tr key={batch.id}>
                          <td>
                            {link(batch)}
                            <strong>{batch.title}</strong>
                            <small>
                              {batch.file} · r{batch.revision}
                            </small>
                          </td>
                          <td>
                            <Pill>{batch.member}</Pill>
                          </td>
                          <td>
                            <Pill tone={reportTone(batch.status)}>{batch.status}</Pill>
                          </td>
                          <td>{batch.rows.length}</td>
                          <td>
                            {batch.rows.filter((row) => row.status === "Matched").length} /{" "}
                            {batch.rows.length}
                          </td>
                          <td>
                            <time>{date(batch.received)}</time>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="rp-mobile">
                  {matches.map((batch) => (
                    <article key={batch.id}>
                      <div>
                        {link(batch)}
                        <Pill tone={reportTone(batch.status)}>{batch.status}</Pill>
                      </div>
                      <h3>{batch.title}</h3>
                      <p>
                        {batch.member} · Revision {batch.revision}
                      </p>
                      <p>{batch.rows.length} received rows</p>
                      <small>{date(batch.received)}</small>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="al-unavailable">
                <Icon name="search" size={26} />
                <h2>No matching batches</h2>
                <Button onClick={reset}>Reset filters</Button>
              </div>
            )}
          </Card>
          <ReportChart rows={rows} />
        </>
      )}
      {dialog && canPreviewReports(o.person) && (!o.id || batch) && (
        <Preview o={o} batch={batch} close={() => setDialog(false)} />
      )}
    </div>
  );
}
