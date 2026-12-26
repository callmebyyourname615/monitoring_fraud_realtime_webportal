import type { EChartsCoreOption } from "echarts/core";
import { useCallback, useId, useMemo, useState, type ReactNode } from "react";
import PortalChart, { type ChartTheme } from "./charts";
import { outcome } from "./demo-data";
import type { Ops } from "./operations";
import "./overview.css";
import { Button, DataTable, Icon } from "./portal-ui";
import { ReviewHeader } from "./review-ui";
import PaymentMember from "./payment-member";
import { liveBanks } from "./bank-logo";
import "./payment-list.css";

const decisions = ["ALLOW", "MONITOR", "BLOCK"] as const;
const decisionNames = ["Allow", "Monitor", "Block"];
const decisionClasses = ["allow", "monitor", "block"];
const number = (n: number) => n.toLocaleString("en-US");
const percent = (n: number, total: number) => `${total ? ((n / total) * 100).toFixed(1) : "0.0"}%`;
const age = (time: string) =>
  Math.max(0, 10 * 60 + 15 - Number(time.slice(0, 2)) * 60 - Number(time.slice(3, 5)));
const timestamp = (time: string) => Date.parse(`2026-12-17T${time}+07:00`);
const clockLabel = (time: number) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Vientiane",
    hour: "2-digit",
    minute: "2-digit",
  }).format(time);

function Card({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      data-portal-reveal
      className={`rv-section overview-card ${className}`}
    >
      <header className="overview-card-heading">
        <div>
          <h2 id={id}>{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export default function Overview({
  o,
  timeWindow,
  setTimeWindow,
  show,
}: {
  o: Ops;
  timeWindow: string;
  setTimeWindow: (value: string) => void;
  show: (filter: string) => void;
}) {
  const { rows, scope, store, go, changeScope, announce } = o;
  const [measure, setMeasure] = useState<"Requests" | "Value">("Requests");
  const [tableOpen, setTableOpen] = useState(false);
  const tableId = useId();
  const sorted = useMemo(() => [...rows].sort((a, b) => a.time.localeCompare(b.time)), [rows]);
  const counts = decisions.map((action) => rows.filter((row) => row.action === action).length);
  const blocked = counts[2];
  const shadow = rows.filter((row) => row.would === "BLOCK").length;
  const unknown = rows.filter((row) => outcome(row, store) === "UNKNOWN");
  const oldestUnknown = [...unknown].sort((a, b) => a.time.localeCompare(b.time))[0];
  const members = [...new Set(rows.map((row) => row.member))];
  const totalValue = rows.reduce((sum, row) => sum + row.amount, 0);
  const points = useMemo(() => {
    let count = 0,
      amount = 0,
      blocks = 0,
      would = 0;
    // One point per observed timestamp. No zero-filled or invented historical intervals.
    return [...new Set(sorted.map((row) => row.time))].map((time) => {
      const batch = sorted.filter((row) => row.time === time);
      count += batch.length;
      amount += batch.reduce((sum, row) => sum + row.amount, 0);
      blocks += batch.filter((row) => row.action === "BLOCK").length;
      would += batch.filter((row) => row.would === "BLOCK").length;
      return { time, count, amount, blocks, would };
    });
  }, [sorted]);
  const activityOption = useCallback(
    (theme: ChartTheme): EChartsCoreOption => ({
      grid: { top: 24, right: 18, bottom: 30, left: measure === "Value" ? 58 : 30 },
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
        confine: true,
        backgroundColor: theme.surface,
        borderColor: theme.line,
        textStyle: { color: theme.ink, fontFamily: theme.font, fontSize: 12 },
        axisPointer: { type: "line", lineStyle: { color: theme.sub, type: "dashed" } },
        valueFormatter: (value: unknown) =>
          typeof value === "number"
            ? `${number(value)}${measure === "Value" ? " LAK" : ""}`
            : String(value),
      },
      xAxis: {
        type: "time",
        min: points.length
          ? timestamp(points[0].time) - (points.length === 1 ? 60000 : 0)
          : undefined,
        max: points.length
          ? timestamp(points[points.length - 1].time) + (points.length === 1 ? 60000 : 0)
          : undefined,
        minInterval: 60000,
        splitNumber: 5,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: theme.sub,
          fontSize: 11,
          margin: 14,
          hideOverlap: true,
          formatter: clockLabel,
        },
        axisPointer: {
          label: { formatter: (params: { value: number }) => clockLabel(params.value) },
        },
      },
      yAxis: {
        type: "value",
        min: 0,
        minInterval: 1,
        axisLabel: {
          color: theme.sub,
          fontSize: 11,
          formatter: (value: number) =>
            measure === "Value" && value >= 1e6 ? `${value / 1e6}m` : number(value),
        },
        splitLine: { lineStyle: { color: theme.line, opacity: 0.5, type: "dashed" } },
      },
      series: [
        {
          name: measure === "Requests" ? "Observed requests" : "Attempted value",
          type: "line",
          step: "end",
          data: points.map((point) => [
            timestamp(point.time),
            measure === "Requests" ? point.count : point.amount,
          ]),
          symbol: "circle",
          symbolSize: 7,
          showSymbol: true,
          lineStyle: { width: 2.5, color: theme.primary },
          itemStyle: { color: theme.primary, borderColor: theme.surface, borderWidth: 2 },
          areaStyle: { color: theme.primary, opacity: 0.08 },
          emphasis: { scale: 1.5 },
        },
        ...(measure === "Requests"
          ? [
              {
                name: "Effective blocks",
                type: "line",
                step: "end",
                data: points.map((point) => [timestamp(point.time), point.blocks]),
                symbol: "rect",
                symbolSize: 5,
                lineStyle: { width: 1.5, color: theme.block, type: "dashed" },
                itemStyle: { color: theme.block },
              },
              {
                name: "Shadow would-block",
                type: "line",
                step: "end",
                data: points.map((point) => [timestamp(point.time), point.would]),
                symbol: "diamond",
                symbolSize: 6,
                lineStyle: { width: 1.5, color: theme.monitor, type: "dotted" },
                itemStyle: { color: theme.monitor },
              },
            ]
          : []),
      ],
    }),
    [points, measure],
  );
  const mixOption = useCallback(
    (theme: ChartTheme): EChartsCoreOption => ({
      tooltip: {
        trigger: "item",
        renderMode: "richText",
        confine: true,
        formatter: "{b}: {c} ({d}%)",
        backgroundColor: theme.surface,
        borderColor: theme.line,
        textStyle: { color: theme.ink, fontFamily: theme.font },
      },
      series: [
        {
          name: "Effective gateway decisions",
          type: "pie",
          radius: ["73%", "88%"],
          center: ["50%", "50%"],
          startAngle: 90,
          padAngle: 4,
          avoidLabelOverlap: true,
          minAngle: 0,
          label: { show: false },
          labelLine: { show: false },
          itemStyle: { borderRadius: 5 },
          emphasis: { scaleSize: 3 },
          data: decisions.map((action, i) => ({
            name: decisionNames[i],
            value: rows.filter((row) => row.action === action).length,
            itemStyle: { color: [theme.allow, theme.monitor, theme.block][i] },
          })),
        },
      ],
    }),
    [rows],
  );
  const selectChart = (name: string) => {
    const filter: Record<string, string> = {
      Allow: "ALLOW",
      Monitor: "MONITOR",
      Block: "BLOCK",
      "Effective blocks": "BLOCK",
      "Shadow would-block": "Would block",
    };
    show(filter[name] ?? "All requests");
  };
  const followups: {
    id: string;
    title: string;
    note: string;
    type: string;
    icon: string;
    run: () => void;
  }[] = [];
  if (oldestUnknown)
    followups.push({
      id: "unknown",
      title: "Core outcome pending",
      note: `${oldestUnknown.ref} · ${oldestUnknown.member} · ${age(oldestUnknown.time)} min`,
      type: "monitor",
      icon: "clock",
      run: () => go("Reconciliation", oldestUnknown.id),
    });
  const alertRequest = rows.find((row) => row.id === "Q-01");
  if (alertRequest && store.alerts["AL-01"] !== "Closed")
    followups.push({
      id: "block",
      title: "Blocked payment to review",
      note: `${alertRequest.ref} · ${alertRequest.member}`,
      type: "block",
      icon: "shield",
      run: () => go("Alerts", "AL-01"),
    });
  const assignedCases = store.cases.filter(
    (item) =>
      item.status !== "Resolved" &&
      item.owner === o.person.id &&
      (scope === "All permitted members" || item.member === scope),
  );
  if (assignedCases.length)
    followups.push({
      id: "cases",
      title: `${assignedCases.length} assigned case${assignedCases.length === 1 ? "" : "s"}`,
      note: "Continue your investigations",
      type: "primary",
      icon: "briefcase",
      run: () => go("Cases"),
    });

  const metricItems = [
    {
      label: "Total requests",
      value: rows.length,
      icon: "activity",
      tone: "primary",
      note: `${members.length} member${members.length === 1 ? "" : "s"} in this snapshot`,
      filter: "All requests",
    },
    {
      label: "Effective blocks",
      value: blocked,
      icon: "ban",
      tone: "block",
      note: `${percent(blocked, rows.length)} of observed requests`,
      filter: "BLOCK",
    },
    {
      label: "Shadow would-block",
      value: shadow,
      icon: "eye",
      tone: "monitor",
      note: "Hypothetical · payments unaffected",
      filter: "Would block",
    },
    {
      label: "Unknown outcomes",
      value: unknown.length,
      icon: "clock",
      tone: "monitor",
      note: oldestUnknown
        ? `Oldest unresolved · ${age(oldestUnknown.time)} min`
        : "No unresolved outcomes",
      filter: "Unknown core",
    },
  ];

  return (
    <div className="rv-page overview-page">
      <ReviewHeader
        title="Overview"
        action={
          <div className="overview-header-actions">
            <div className="overview-filters">
              <label>
                <span>Member scope</span>
                <select
                  aria-label="Member scope"
                  value={scope}
                  onChange={(event) => changeScope(event.target.value)}
                >
                  {(o.core?.active
                    ? ["All permitted members", ...o.core.members]
                    : ["All permitted members", "TEST_A", "TEST_B"]
                  ).map((member) => (
                    <option key={member} value={member}>
                      {member === "All permitted members"
                        ? "All members"
                        : (liveBanks[member]?.name ?? member)}
                    </option>
                  ))}
                </select>
              </label>
              {!o.core?.active && (
                <label>
                  <span>Observation window</span>
                  <select
                    aria-label="Observation window"
                    value={timeWindow}
                    onChange={(event) => setTimeWindow(event.target.value)}
                  >
                    <option value="09:15–10:15 ICT">09:15–10:15 ICT</option>
                    <option value="10:04–10:15 ICT">10:04–10:15 ICT</option>
                  </select>
                </label>
              )}
              <Button
                aria-label="Refresh snapshot"
                onClick={() => {
                  if (o.core?.active) o.core.refresh();
                  else announce("Snapshot refreshed. The stored demo data is unchanged.", "info");
                }}
                className="px-3"
              >
                <Icon name="refresh" size={17} />
              </Button>
            </div>
            <Button onClick={() => show("All requests")}>
              View transactions
              <Icon name="arrow" size={16} />
            </Button>
          </div>
        }
      />

      <div data-portal-reveal className="overview-metrics">
        {metricItems.map((item) => (
          <button
            key={item.label}
            className={`overview-metric overview-tone-${item.tone}`}
            onClick={() => show(item.filter)}
          >
            <div className="overview-metric-top">
              <span>{item.label}</span>
              <span className="overview-metric-icon">
                <Icon name={item.icon} size={18} />
              </span>
            </div>
            <div className="overview-metric-value">
              {number(item.value)}
              <Icon name="right" size={16} className="overview-metric-arrow" />
            </div>
          </button>
        ))}
      </div>

      <div className="overview-charts-grid">
        <Card
          title="Transaction activity"

          className="overview-activity"
          action={
            <div className="overview-segmented" role="group" aria-label="Activity measure">
              {(["Requests", "Value"] as const).map((value) => (
                <button
                  key={value}
                  aria-pressed={measure === value}
                  onClick={() => setMeasure(value)}
                >
                  {value === "Value" ? "Value (LAK)" : value}
                </button>
              ))}
            </div>
          }
        >
          <div className="overview-chart-summary">
            <strong>{measure === "Requests" ? number(rows.length) : number(totalValue)}</strong>
            <span>{measure === "Requests" ? "requests observed" : "LAK attempted"}</span>
          </div>
          {rows.length ? (
            <PortalChart
              option={activityOption}
              onSelect={selectChart}
              label={`Cumulative ${measure === "Requests" ? "request count" : "attempted value in LAK"} at recorded times. ${points.map((point) => `${point.time}: ${measure === "Requests" ? point.count : point.amount}`).join("; ")}. Data table available below.`}
              className="overview-activity-chart"
            />
          ) : (
            <div className="overview-chart-empty">
              No stored requests in this scope and time window.
            </div>
          )}
          <div className="overview-chart-legend">
            <span>
              <i className="overview-line-key overview-key-primary" />
              {measure === "Requests" ? "Observed requests" : "Attempted value"}
            </span>
            {measure === "Requests" && (
              <>
                <span>
                  <i className="overview-line-key overview-key-block" />
                  Effective blocks
                </span>
                <span>
                  <i className="overview-line-key overview-key-monitor" />
                  Shadow would-block
                </span>
              </>
            )}
          </div>
          <div className="overview-chart-footer">
            <button
              aria-expanded={tableOpen}
              aria-controls={tableId}
              onClick={() => setTableOpen((value) => !value)}
            >
              <Icon name="list" size={14} />
              {tableOpen ? "Hide data" : "View data"}
            </button>
          </div>
          {tableOpen && (
            <div id={tableId} className="overview-data-wrap payment-list">
              <DataTable
                compactAt="wide"
                caption="Cumulative observations at recorded times"
                columns={[
                  { label: "Time (ICT)", width: 20 },
                  { label: "Requests", width: 16, right: true },
                  { label: "Value (LAK)", width: 24, right: true },
                  { label: "Blocks", width: 18, right: true },
                  { label: "Would-block", width: 22, right: true },
                ]}
                rows={points.map((point) => ({
                  id: point.time,
                  cells: [
                    <time className="payment-time">{point.time}</time>,
                    <strong className="payment-number">{number(point.count)}</strong>,
                    <strong className="payment-number">{number(point.amount)}</strong>,
                    <span className="payment-number">{point.blocks}</span>,
                    <span className="payment-number">{point.would}</span>,
                  ],
                }))}
              />
            </div>
          )}
        </Card>

        <Card title="Decision breakdown" className="overview-breakdown">
          <div className="overview-donut-wrap">
            {rows.length ? (
              <PortalChart
                option={mixOption}
                onSelect={selectChart}
                label={`Effective decisions: ${decisionNames.map((name, index) => `${name} ${counts[index]}`).join(", ")}. Equivalent filter buttons below.`}
                className="overview-donut-chart"
              />
            ) : (
              <div className="overview-donut-empty" />
            )}
            <div className="overview-donut-center">
              <strong>{number(rows.length)}</strong>
              <span>total requests</span>
            </div>
          </div>
          <div className="overview-decision-list">
            {decisions.map((action, index) => (
              <button
                key={action}
                onClick={() => show(action)}
                aria-label={`View ${decisionNames[index]} transactions: ${counts[index]}`}
              >
                <span>
                  <i className={`overview-dot overview-dot-${decisionClasses[index]}`} />
                  {decisionNames[index]}
                </span>
                <strong>{counts[index]}</strong>
                <span className="overview-decision-percent">
                  {percent(counts[index], rows.length)}
                </span>
                <Icon name="right" size={14} />
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="overview-lower-grid">
        <Card
          title="Member activity"
          className="payment-list"
          action={<span className="overview-small-tag">Policy P-07</span>}
        >
          <DataTable
            compactAt="wide"
            caption="Member activity in the current snapshot. Decision counts are Allow, Monitor, Block."
            empty="No members have stored requests in this window."
            columns={[
              { label: "Member", width: 28 },
              { label: "Requests", width: 14, right: true },
              { label: "Decision mix", width: 36 },
              { label: "Mode", width: 22 },
            ]}
            rows={members.map((member) => {
              const list = rows.filter((row) => row.member === member);
              const mix = decisions.map(
                (action) => list.filter((row) => row.action === action).length,
              );
              return {
                id: member,
                cells: [
                  <button
                    className="overview-member-link"
                    onClick={() => changeScope(member)}
                    aria-label={`Filter overview to ${member}`}
                  >
                    <PaymentMember member={member} />
                    <Icon name="arrow" size={14} />
                  </button>,
                  <strong className="payment-number">{number(list.length)}</strong>,
                  <div>
                    <div className="overview-member-mix" aria-hidden="true">
                      {mix.map(
                        (value, index) =>
                          value > 0 && (
                            <span
                              key={index}
                              className={`overview-dot-${decisionClasses[index]}`}
                              style={{ flexGrow: value }}
                            />
                          ),
                      )}
                    </div>
                    <span className="overview-mix-caption">
                      {mix[0]} allow · {mix[1]} monitor · {mix[2]} block
                    </span>
                  </div>,
                  <div className="overview-mode-list">
                    {[...new Set(list.map((row) => row.mode))].map((mode) => (
                      <span key={mode} className={mode === "SHADOW" ? "overview-mode-shadow" : ""}>
                        {mode}
                      </span>
                    ))}
                  </div>,
                ],
              };
            })}
          />
          <div className="overview-member-footer">
            <span>
              <i className="overview-dot overview-dot-allow" />
              Allow
            </span>
            <span>
              <i className="overview-dot overview-dot-monitor" />
              Monitor
            </span>
            <span>
              <i className="overview-dot overview-dot-block" />
              Block
            </span>
            <button onClick={() => show("All requests")}>
              All transactions
              <Icon name="arrow" size={14} />
            </button>
          </div>
        </Card>

        <Card
          title="Needs attention"

          action={<span className="overview-count-tag">{followups.length}</span>}
        >
          <div className="overview-followups">
            {followups.length ? (
              followups.map((item) => (
                <button
                  key={item.id}
                  className={`overview-followup overview-tone-${item.type}`}
                  onClick={item.run}
                >
                  <span className="overview-followup-icon">
                    <Icon name={item.icon} size={17} />
                  </span>
                  <span>
                    <strong>{item.title}</strong>
                  </span>
                  <Icon name="right" size={15} />
                </button>
              ))
            ) : (
              <div className="overview-clear">
                <Icon name="check" size={24} />
                <strong>No pending follow-ups</strong>
              </div>
            )}
          </div>
          <button className="overview-queue-link" onClick={() => go("Alerts")}>
            Open alert queue
            <Icon name="arrow" size={15} />
          </button>
        </Card>
      </div>

      <Card
        title="Gateway telemetry"

        action={
          <button className="overview-text-button" onClick={() => go("Health & rollout")}>
            System health
            <Icon name="arrow" size={14} />
          </button>
        }
        className="overview-telemetry-card"
      >
        <div className="overview-telemetry">
          {[
            { label: "Throughput", unit: "TPS" },
            { label: "Decision latency", unit: "p95 / p99 · ms" },
            { label: "Error rate", unit: "%" },
            { label: "Processing lag", unit: "ms" },
          ].map((item) => (
            <div key={item.label}>
              <span>{item.label}</span>
              <p>
                <strong aria-label="Unavailable">—</strong>
                <span>{item.unit}</span>
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
