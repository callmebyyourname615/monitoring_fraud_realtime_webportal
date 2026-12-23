import type { EChartsCoreOption } from "echarts/core";
import { AlertCard as Card } from "./alert-ui";
import PortalChart, { type ChartTheme } from "./charts";
import { reportCounts, type ReportRow } from "./report-data";
export default function ReportChart({ rows }: { rows: ReportRow[] }) {
  const counts = reportCounts(rows);
  const option = (theme: ChartTheme): EChartsCoreOption => ({
    grid: {
      left: 12,
      right: 32,
      top: 10,
      bottom: 12,
      outerBoundsMode: "same",
      outerBoundsContain: "axisLabel",
    },
    tooltip: {
      trigger: "item",
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.line,
      textStyle: { color: theme.ink },
      formatter: "{b}: {c}",
    },
    xAxis: {
      type: "value",
      min: 0,
      minInterval: 1,
      max: Math.max(...counts.map((item) => item.count), 1),
      axisLabel: { color: theme.sub },
      splitLine: { lineStyle: { color: theme.line, type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: counts.map((item) => item.state),
      axisLabel: { color: theme.ink, margin: 12 },
      axisTick: { show: false },
      axisLine: { show: false },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 18,
        data: counts.map((item) => ({
          value: item.count,
          itemStyle: {
            color:
              item.state === "Matched"
                ? theme.allow
                : item.state === "Conflicting"
                  ? theme.block
                  : item.state === "Duplicate"
                    ? theme.sub
                    : theme.monitor,
            borderRadius: [0, 4, 4, 0],
          },
        })),
        label: { show: true, position: "right", color: theme.ink },
        emphasis: { disabled: true },
      },
    ],
  });
  return (
    <Card title="Validation summary">
      <PortalChart
        label="Report validation counts. Equivalent values are listed below the chart."
        option={option}
        className="rp-chart"
      />
      <dl className="rp-counts">
        {counts.map((item) => (
          <div key={item.state}>
            <dt>{item.state}</dt>
            <dd>{item.count}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
