import { lazy, Suspense, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { canSee } from "./demo-data";
import BankLogo, { liveBanks } from "./bank-logo";
import { Skeleton } from "./animation";
import { message, translateText, useLocale } from "./i18n/core";
import type { Ops } from "./operations";
import { Button, DataTable, Dialog, Facts, Icon, field } from "./portal-ui";
import {
  ReviewHeader as Header,
  ReviewSection as Section,
  ReviewStats as Stats,
  ReviewTabs as Tabs,
  ReviewSearch as Search,
  ReviewEmpty as Empty,
  useReviewNavigation,
} from "./review-ui";
import {
  aggregateReporting,
  buildLiveReportingBuckets,
  buildLiveReportingSnapshots,
  buildReportingCsv,
  canReadReportingSnapshot,
  filterReportingBuckets,
  initialReportingFilters,
  knownOutcomeRate,
  outstandingReversals,
  reportingAllBanks,
  reportingBounds,
  reportingByDay,
  reportingByRoute,
  reportingDate,
  reportingNumber as num,
  reportingPercent as percent,
  reportingSnapshotCriteria,
  reportingSnapshots,
  selectReportingBuckets,
  shiftIsoDate,
  todayIctDate,
  validReportingRange,
  type ReportingAccess,
  type ReportingBucket,
  type ReportingCriteria,
  type ReportingFilters,
  type ReportingSnapshot,
} from "./reporting-data";
import "./reports-analytics.css";
const ReportingChart = lazy(() => import("./reporting-chart"));
const bankName = (bank: string) => liveBanks[bank]?.name ?? bank;
const reportStatusName = (status: string) =>
  status === "Processing" ? "Generating report" : status;
const period = (from: string, to: string) =>
  from === to ? reportingDate(from) : `${reportingDate(from)} – ${reportingDate(to)}`;
function Bank({ bank }: { bank: string }) {
  return bank === reportingAllBanks ? (
    <span>All permitted members</span>
  ) : (
    <span className="ra-bank">
      <span aria-hidden="true" className="ra-logo">
        <BankLogo bank={bank} />
      </span>
      {bankName(bank)}
    </span>
  );
}
function Route({ from, to }: { from: string; to: string }) {
  return (
    <span className="ra-route">
      <Bank bank={from} />
      <Icon name="arrow" size={14} />
      <Bank bank={to} />
    </span>
  );
}
function ReportState({ status }: { status: ReportingSnapshot["status"] }) {
  return (
    <span
      className={`ra-state ra-tone-${status === "Ready" ? "success" : status === "Failed" ? "error" : "warning"}`}
    >
      <Icon name={status === "Ready" ? "check" : status === "Failed" ? "ban" : "clock"} size={15} />
      <span>{reportStatusName(status)}</span>
    </span>
  );
}
function Chart({
  rows,
  kind,
  valueMode,
}: {
  rows: ReportingBucket[];
  kind: "trend" | "outcomes";
  valueMode?: boolean;
}) {
  return (
    <Suspense fallback={<Skeleton className={`ra-chart ra-chart-${kind}`} />}>
      <ReportingChart rows={rows} kind={kind} valueMode={valueMode} />
    </Suspense>
  );
}
function Summary({ rows }: { rows: ReportingBucket[] }) {
  const total = aggregateReporting(rows);
  return (
    <Stats
      items={[
        { label: "Requests", value: num(total.requests) },
        { label: "Requested value (LAK)", value: num(total.requestedValue) },
        { label: "Known-outcome success rate", value: percent(knownOutcomeRate(total)) },
        { label: "Outstanding reversals", value: num(outstandingReversals(total)) },
      ]}
    />
  );
}
function DailyTable({ rows }: { rows: ReportingBucket[] }) {
  const [page, setPage] = useState(0),
    [measure, setMeasure] = useState("Requests");
  const valueMode = measure === "Value (LAK)";
  const days = reportingByDay(rows),
    pages = Math.max(1, Math.ceil(days.length / 7));
  const current = Math.min(page, pages - 1);
  return (
    <Section
      title="Daily breakdown"
      action={
        <div className="ra-measure" role="group" aria-label="Daily measure">
          {["Requests", "Value (LAK)"].map((value) => (
            <button key={value} aria-pressed={measure === value} onClick={() => setMeasure(value)}>
              {value}
            </button>
          ))}
        </div>
      }
    >
      <DataTable
        compactAt="wide"
        caption="Daily reporting values"
        columns={
          valueMode
            ? ["Date", "Requested value (LAK)", "Successful value (LAK)", "Reversed value (LAK)"]
            : [
                "Date",
                "Requests",
                "Successful",
                "Failed",
                "Pending",
                "Unknown",
                "Blocked",
                "Outstanding reversals",
              ]
        }
        rows={days.slice(current * 7, current * 7 + 7).map((day) => ({
          id: day.day,
          cells: valueMode
            ? [
                <time>{reportingDate(day.day)}</time>,
                num(day.requestedValue),
                num(day.successfulValue),
                num(day.reversedValue),
              ]
            : [
                <time>{reportingDate(day.day)}</time>,
                num(day.requests),
                num(day.success),
                num(day.failed),
                num(day.pending),
                num(day.unknown),
                num(day.block),
                num(outstandingReversals(day)),
              ],
        }))}
      />
      {pages > 1 && (
        <div className="ra-pagination">
          <Button disabled={current === 0} onClick={() => setPage(current - 1)}>
            <Icon name="left" size={14} />
            Previous
          </Button>
          <span>
            {current + 1} / {pages}
          </span>
          <Button disabled={current === pages - 1} onClick={() => setPage(current + 1)}>
            Next
            <Icon name="right" size={14} />
          </Button>
        </div>
      )}
    </Section>
  );
}
function Analytics({ rows }: { rows: ReportingBucket[] }) {
  const [measure, setMeasure] = useState("Requests");
  const total = aggregateReporting(rows),
    forwarded = total.requests - total.block;
  const outcomes = [
    { name: "Successful", value: total.success, tone: "success", icon: "check" },
    { name: "Failed", value: total.failed, tone: "error", icon: "ban" },
    { name: "Pending", value: total.pending, tone: "warning", icon: "clock" },
    { name: "Unknown", value: total.unknown, tone: "neutral", icon: "info" },
  ];
  return (
    <>
      <div className="ra-charts">
        <Section
          title="Transaction trend"
          action={
            <div className="ra-measure" role="group" aria-label="Trend measure">
              {["Requests", "Value (LAK)"].map((value) => (
                <button
                  key={value}
                  aria-pressed={measure === value}
                  onClick={() => setMeasure(value)}
                >
                  {value}
                </button>
              ))}
            </div>
          }
        >
          <div className="ra-legend">
            <span>
              <i className="ra-line-request" />
              {measure === "Requests" ? "Requests" : "Requested value"}
            </span>
            <span>
              <i className="ra-line-success" />
              {measure === "Requests" ? "Successful" : "Successful value"}
            </span>
          </div>
          <Chart rows={rows} kind="trend" valueMode={measure !== "Requests"} />
        </Section>
        <Section title="Core outcomes">
          <div className="ra-donut">
            {forwarded ? (
              <Chart rows={rows} kind="outcomes" />
            ) : (
              <div className="ra-chart ra-zero">
                <span>No forwarded requests</span>
              </div>
            )}
            {!!forwarded && (
              <div className="ra-donut-center">
                <strong>{num(forwarded)}</strong>
                <span>Forwarded</span>
              </div>
            )}
          </div>
          <dl className="ra-outcomes">
            {outcomes.map((item) => (
              <div key={item.name}>
                <dt className={`ra-state ra-tone-${item.tone}`}>
                  <Icon name={item.icon} size={14} />
                  {item.name}
                </dt>
                <dd>{num(item.value)}</dd>
                <dd>{forwarded ? percent((item.value / forwarded) * 100) : "—"}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
      <div className="ra-pair">
        <Section title="Gateway decisions">
          <DataTable
            columns={["Effective action", "Requests", "Share (%)"]}
            rows={[
              { name: "Allow", value: total.allow, tone: "success", icon: "check" },
              { name: "Monitor", value: total.monitor, tone: "warning", icon: "eye" },
              { name: "Block", value: total.block, tone: "error", icon: "ban" },
            ].map((item) => ({
              id: item.name,
              cells: [
                <span className={`ra-state ra-tone-${item.tone}`}>
                  <Icon name={item.icon} size={15} />
                  {item.name}
                </span>,
                num(item.value),
                total.requests ? percent((item.value / total.requests) * 100) : "—",
              ],
            }))}
          />
        </Section>
        <Section title="Reversal summary">
          <div className="rv-body">
            <Facts
              items={[
                ["Required reversals", num(total.reversalRequired)],
                ["Completed reversals", num(total.reversalCompleted)],
                ["Pending reversals", num(total.reversalPending)],
                ["Failed reversals", num(total.reversalFailed)],
                ["Reversed value (LAK)", num(total.reversedValue)],
              ]}
            />
          </div>
        </Section>
      </div>
      <Section title="Bank route breakdown">
        <DataTable
          compactAt="wide"
          caption="Reporting by directed bank route"
          columns={[
            { label: "Bank route", width: 27 },
            { label: "Requests", right: true },
            { label: "Requested value (LAK)", width: 22, right: true },
            { label: "Known-outcome success rate", right: true },
            { label: "Unknown", right: true },
            { label: "Outstanding reversals", right: true },
          ]}
          rows={reportingByRoute(rows).map((route) => ({
            id: `${route.from}-${route.to}`,
            cells: [
              <Route from={route.from} to={route.to} />,
              num(route.requests),
              num(route.requestedValue),
              percent(knownOutcomeRate(route)),
              num(route.unknown),
              num(outstandingReversals(route)),
            ],
          }))}
        />
      </Section>
    </>
  );
}
function ExportPreview({
  criteria,
  rows,
  close,
  o,
}: {
  criteria: ReportingCriteria;
  rows: ReportingBucket[];
  close: () => void;
  o: Ops;
}) {
  const [format, setFormat] = useState("CSV");
  const coreActive = Boolean(o.core?.active);
  const runExport = () => {
    if (format === "CSV") {
      const csv = buildReportingCsv(criteria, rows);
      const csvMime = ["text/csv", "charset=utf-8"].join(";");
      const blob = new Blob([csv], { type: csvMime });
      const url = URL.createObjectURL(blob);
      const bankSlug =
        criteria.bank === reportingAllBanks
          ? "all-members"
          : criteria.bank.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const a = document.createElement("a");
      a.href = url;
      a.download = `lmps-report-${bankSlug}-${criteria.from}-to-${criteria.to}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      close();
      o.announce("Report downloaded.", "success");
      return;
    }
    close();
    window.setTimeout(() => window.print(), 150);
    o.announce(coreActive ? "Report downloaded." : "Export preview complete. No file was created.", "info");
  };
  return (
    <Dialog title={coreActive ? "Export report" : "Export preview"} close={close}>
      <div className="ra-export">
        <Facts
          items={[
            ["Member bank", bankName(criteria.bank)],
            ["Report period", period(criteria.from, criteria.to)],
            ["Direction", criteria.direction],
            ["Requests", num(aggregateReporting(rows).requests)],
          ]}
        />
        <label className="rv-field">
          <span>File format</span>
          <select
            aria-label="File format"
            className={field}
            value={format}
            onChange={(event) => setFormat(event.target.value)}
          >
            <option>CSV</option>
            <option>PDF</option>
          </select>
        </label>
        <div className="rv-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary onClick={runExport}>
            {coreActive ? "Download report" : "Preview export"}
            <Icon name="file" size={15} />
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
function ReportDetail({
  report,
  o,
  access,
  liveBuckets,
}: {
  report: ReportingSnapshot;
  o: Ops;
  access: ReportingAccess;
  liveBuckets: ReportingBucket[] | null;
}) {
  const [tab, setTab] = useState("Overview"),
    [exporting, setExporting] = useState(false);
  const criteria = reportingSnapshotCriteria(report);
  const rows =
    report.status === "Ready"
      ? liveBuckets
        ? filterReportingBuckets(liveBuckets, access, criteria)
        : selectReportingBuckets(access, criteria)
      : [];
  const coreActive = Boolean(liveBuckets);
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Reports & Analytics")}>
        <Icon name="left" size={15} />
        Back to reports
      </Button>
      <Header
        title={report.id}
        action={
          <div className="ra-detail-actions">
            <ReportState status={report.status} />
            <Button
              disabled={report.status !== "Ready"}
              title={report.status !== "Ready" ? "Report not ready" : undefined}
              onClick={() => setExporting(true)}
            >
              <Icon name="file" size={15} />
              {coreActive ? "Export report" : "Export preview"}
            </Button>
          </div>
        }
      />
      <div className="ra-context">
        <span>{report.type}</span>
        <Bank bank={report.bank} />
        <span>All directions</span>
        <time>{period(report.from, report.to)}</time>
      </div>
      {report.status === "Ready" && (
        <>
          <Summary rows={rows} />
          <Tabs
            label="Report detail views"
            values={["Overview", "Daily breakdown", "Report information"]}
            value={tab}
            onChange={setTab}
          />
        </>
      )}
      {report.status !== "Ready" && (
        <div className={`ra-job-state ra-tone-${report.status === "Failed" ? "error" : "warning"}`}>
          <Icon name={report.status === "Failed" ? "ban" : "clock"} size={24} />
          <span>{report.status === "Failed" ? report.failure : "Report is still processing."}</span>
        </div>
      )}
      {report.status === "Ready" && tab === "Overview" && <Analytics rows={rows} />}
      {report.status === "Ready" && tab === "Daily breakdown" && <DailyTable rows={rows} />}
      {(tab === "Report information" || report.status !== "Ready") && (
        <div className="ra-pair">
          <Section title="Report information">
            <div className="rv-body">
              <Facts
                items={[
                  ["Report ID", report.id],
                  ["Report type", report.type],
                  ["Report status", <ReportState status={report.status} />],
                  ["Member bank", bankName(report.bank)],
                  ["Direction", "All directions"],
                  ["Report period", period(report.from, report.to)],
                  ["Generated · ICT", report.generated ?? "Not generated"],
                  ["Currency", "LAK"],
                ]}
              />
            </div>
          </Section>
          <Section title="Source & methodology">
            <div className="rv-body">
              <Facts
                items={[
                  ["Data source", coreActive ? "Live Core observation ledger" : "Independent synthetic reporting ledger"],
                  ["Aggregation", "Daily cross-bank aggregates"],
                  ["Counting basis", "Each directed transfer is counted once"],
                  ["Success rate basis", "Successful / (Successful + Failed)"],
                  ["Outstanding reversal basis", "Pending reversals + Failed reversals"],
                  ["Gateway basis", "Effective gateway action"],
                ]}
              />
            </div>
          </Section>
        </div>
      )}
      {exporting && report.status === "Ready" && (
        <ExportPreview criteria={criteria} rows={rows} o={o} close={() => setExporting(false)} />
      )}
    </>
  );
}
export default function ReportsAnalytics({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: ReportingFilters;
  setFilters: Dispatch<SetStateAction<ReportingFilters>>;
}) {
  const locale = useLocale();
  const tab = o.search.trim() ? "Reports" : filters.tab;
  const { root, reference } = useReviewNavigation(o);
  const [exporting, setExporting] = useState(false);
  const lockedBank =
    o.person.id === "MB-03" ? "TEST_A" : o.scope !== reportingAllBanks ? o.scope : null;
  const bank = lockedBank ?? filters.bank;
  const access: ReportingAccess = {
    allowed: canSee(o.person, "Reports & Analytics"),
    bank: lockedBank ?? reportingAllBanks,
  };
  const coreActive = Boolean(o.core?.active);
  const liveBuckets = useMemo(
    () => (coreActive ? buildLiveReportingBuckets(o.core?.transactions ?? []) : null),
    [coreActive, o.core?.transactions],
  );
  const liveBounds = useMemo(() => {
    if (!coreActive) return reportingBounds;
    const today = todayIctDate();
    const days = liveBuckets?.map((b) => b.day).sort() ?? [];
    const maxDay = days.length ? (days[days.length - 1] > today ? days[days.length - 1] : today) : today;
    const minFrom30 = shiftIsoDate(maxDay, -29);
    const minDay = days.length && days[0] < minFrom30 ? days[0] : minFrom30;
    return { from: minDay, to: maxDay };
  }, [coreActive, liveBuckets]);
  useEffect(() => {
    if (!coreActive) return;
    if (filters.from === initialReportingFilters.from && filters.to === initialReportingFilters.to) {
      setFilters((prev) => ({
        ...prev,
        from: shiftIsoDate(liveBounds.to, -6) < liveBounds.from ? liveBounds.from : shiftIsoDate(liveBounds.to, -6),
        to: liveBounds.to,
      }));
    }
  }, [coreActive, liveBounds.from, liveBounds.to, filters.from, filters.to, setFilters]);
  const effectiveFrom =
    coreActive && filters.from === initialReportingFilters.from && filters.to === initialReportingFilters.to
      ? shiftIsoDate(liveBounds.to, -6) < liveBounds.from
        ? liveBounds.from
        : shiftIsoDate(liveBounds.to, -6)
      : filters.from;
  const effectiveTo =
    coreActive && filters.from === initialReportingFilters.from && filters.to === initialReportingFilters.to
      ? liveBounds.to
      : filters.to;
  const criteria: ReportingCriteria = {
    from: effectiveFrom,
    to: effectiveTo,
    bank,
    direction:
      bank === reportingAllBanks || tab === "Reports" ? "All directions" : filters.direction,
  };
  const activeBounds = coreActive ? liveBounds : reportingBounds;
  const valid =
    validReportingRange(criteria) &&
    criteria.from >= activeBounds.from &&
    criteria.to <= activeBounds.to;
  const rows = valid
    ? liveBuckets
      ? filterReportingBuckets(liveBuckets, access, criteria)
      : selectReportingBuckets(access, criteria)
    : [];
  const snapshotPool = useMemo(
    () =>
      liveBuckets
        ? buildLiveReportingSnapshots(liveBuckets, activeBounds.to)
        : reportingSnapshots,
    [liveBuckets, activeBounds.to],
  );
  const bankOptions = useMemo(() => {
    const map = new Map<string, string>(
      Object.entries(liveBanks).map(([code, info]) => [code, info.name]),
    );
    if (coreActive) {
      for (const code of o.core?.members ?? []) {
        if (code && !map.has(code)) map.set(code, code);
      }
      for (const b of liveBuckets ?? []) {
        if (b.from && !map.has(b.from)) map.set(b.from, b.from);
        if (b.to && !map.has(b.to)) map.set(b.to, b.to);
      }
    }
    return [...map.entries()];
  }, [coreActive, o.core?.members, liveBuckets]);
  const record = snapshotPool.find(
    (report) => report.id === o.id && (coreActive || canReadReportingSnapshot(report, access)),
  );
  const query = o.search.trim().toLowerCase();
  const reports = snapshotPool
    .filter(
      (report) =>
        (coreActive || canReadReportingSnapshot(report, access)) &&
        (bank === reportingAllBanks || report.bank === bank) &&
        (coreActive || (report.to >= criteria.from && report.from <= criteria.to)) &&
        (filters.status === "All states" || filters.status === report.status) &&
        (filters.type === "All report types" || filters.type === report.type) &&
        [
          report.id,
          report.type,
          report.status,
          reportStatusName(report.status),
          bankName(report.bank),
        ].some(
          (value) =>
            value.toLowerCase().includes(query) ||
            translateText(value, locale).toLowerCase().includes(query),
        ),
    )
    .sort((a, b) =>
      filters.sort === "oldest"
        ? a.to.localeCompare(b.to) || a.id.localeCompare(b.id)
        : b.to.localeCompare(a.to) || a.id.localeCompare(b.id),
    );
  const update = (key: keyof ReportingFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  return (
    <div ref={root} className="rv-page ra-page">
      {o.id ? (
        record ? (
          <ReportDetail
            key={record.id}
            report={record}
            o={o}
            access={access}
            liveBuckets={liveBuckets}
          />
        ) : (
          <Empty
            title="Record unavailable in this scope"
            back={() => o.go("Reports & Analytics")}
          />
        )
      ) : (
        <>
          <Header
            title="Reports & Analytics"
            action={
              tab === "Analytics" ? (
                <Button disabled={!valid || !rows.length} onClick={() => setExporting(true)}>
                  <Icon name="file" size={16} />
                  {coreActive ? "Export report" : "Export preview"}
                </Button>
              ) : undefined
            }
          />
          <div className="ra-filters" data-portal-reveal>
            <label className="rv-field">
              <span>From date</span>
              <input
                aria-label="From date"
                type="date"
                className={field}
                min={activeBounds.from}
                max={activeBounds.to}
                value={effectiveFrom}
                aria-invalid={!valid}
                aria-describedby={!valid ? "reporting-range-error" : undefined}
                onChange={(event) => update("from", event.target.value)}
              />
            </label>
            <label className="rv-field">
              <span>To date</span>
              <input
                aria-label="To date"
                type="date"
                className={field}
                min={activeBounds.from}
                max={activeBounds.to}
                value={effectiveTo}
                aria-invalid={!valid}
                aria-describedby={!valid ? "reporting-range-error" : undefined}
                onChange={(event) => update("to", event.target.value)}
              />
            </label>
            <label className="rv-field">
              <span>Member bank</span>
              <select
                aria-label="Member bank"
                className={field}
                value={bank}
                disabled={!!lockedBank}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    bank: event.target.value,
                    direction: "All directions",
                  }))
                }
              >
                <option value={reportingAllBanks}>All permitted members</option>
                {bankOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {tab === "Analytics" && (
              <label className="rv-field">
                <span>Direction</span>
                <select
                  aria-label="Direction"
                  className={field}
                  value={criteria.direction}
                  disabled={bank === reportingAllBanks}
                  onChange={(event) => update("direction", event.target.value)}
                >
                  {["All directions", "Incoming", "Outgoing"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="ra-period-actions">
            {valid && <span>{period(criteria.from, criteria.to)}</span>}
            <div>
              <Button
                onClick={() =>
                  setFilters((previous) => ({
                    ...previous,
                    from:
                      shiftIsoDate(activeBounds.to, -6) < activeBounds.from
                        ? activeBounds.from
                        : shiftIsoDate(activeBounds.to, -6),
                    to: activeBounds.to,
                  }))
                }
              >
                Last 7 days
              </Button>
              <Button
                onClick={() => setFilters((previous) => ({ ...previous, ...activeBounds }))}
              >
                Last 30 days
              </Button>
            </div>
          </div>
          <Tabs
            label="Reporting views"
            values={["Analytics", "Reports"]}
            value={tab}
            onChange={(value) => {
              update("tab", value);
              if (value === "Analytics") o.setSearch("");
            }}
          />
          {!valid ? (
            <div id="reporting-range-error" className="ra-range-error" role="alert">
              Select dates within available history.
            </div>
          ) : tab === "Analytics" ? (
            rows.length ? (
              <>
                <Summary rows={rows} />
                <Analytics rows={rows} />
                <DailyTable
                  key={`${criteria.from}-${criteria.to}-${criteria.bank}-${criteria.direction}`}
                  rows={rows}
                />
              </>
            ) : (
              <Empty title="No reporting data for this period" />
            )
          ) : (
            <Section title="Report library">
              <div className="ra-report-filters">
                <Search o={o} label="Search reports" placeholder="Report ID, type or status" />
                <label className="rv-field">
                  <span>Report type</span>
                  <select
                    aria-label="Report type"
                    className={field}
                    value={filters.type}
                    onChange={(event) => update("type", event.target.value)}
                  >
                    {["All report types", "Daily summary", "Weekly summary", "30-day summary"].map(
                      (value) => (
                        <option key={value}>{value}</option>
                      ),
                    )}
                  </select>
                </label>
                <label className="rv-field">
                  <span>Report status</span>
                  <select
                    aria-label="Report status"
                    className={field}
                    value={filters.status}
                    onChange={(event) => update("status", event.target.value)}
                  >
                    {["All states", "Ready", "Processing", "Failed"].map((value) => (
                      <option key={value} value={value}>
                        {reportStatusName(value)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="ra-results">
                <span role="status" aria-live="polite">
                  {message("{count} reports", locale, { count: reports.length })}
                </span>
                <div>
                  <select
                    className={field}
                    aria-label="Sort reports"
                    value={filters.sort}
                    onChange={(event) => update("sort", event.target.value)}
                  >
                    <option value="newest">Newest period</option>
                    <option value="oldest">Oldest period</option>
                  </select>
                  <Button
                    onClick={() => {
                      o.setSearch("");
                      setFilters((previous) => ({
                        ...initialReportingFilters,
                        bank: previous.bank,
                        tab: "Reports",
                      }));
                    }}
                  >
                    Reset filters
                  </Button>
                </div>
              </div>
              <DataTable
                compactAt="wide"
                caption="Report snapshots"
                columns={[
                  { label: "Report ID", width: 23 },
                  "Report type",
                  { label: "Report period", width: 24 },
                  "Member bank",
                  "Report status",
                  "Generated · ICT",
                ]}
                rows={reports.map((report) => ({
                  id: report.id,
                  cells: [
                    reference(report.id),
                    report.type,
                    <time>{period(report.from, report.to)}</time>,
                    <Bank bank={report.bank} />,
                    <ReportState status={report.status} />,
                    report.generated ?? "Not generated",
                  ],
                }))}
              />
            </Section>
          )}
        </>
      )}
      {exporting && !o.id && valid && rows.length > 0 && (
        <ExportPreview criteria={criteria} rows={rows} o={o} close={() => setExporting(false)} />
      )}
    </div>
  );
}
