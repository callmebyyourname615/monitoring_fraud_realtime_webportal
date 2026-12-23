import PortalChart from "./charts";
import {
  aggregateReporting,
  reportingByDay,
  reportingDate,
  type ReportingBucket,
} from "./reporting-data";

export default function ReportingChart({
  rows,
  kind,
  valueMode = false,
}: {
  rows: ReportingBucket[];
  kind: "trend" | "outcomes";
  valueMode?: boolean;
}) {
  const days = reportingByDay(rows);
  const total = aggregateReporting(rows);
  return (
    <PortalChart
      className={`ra-chart ra-chart-${kind}`}
      label={
        kind === "trend"
          ? "Reporting trend. Exact values are available in the daily breakdown."
          : "Core outcomes. Exact counts and percentages are listed beside the chart."
      }
      option={(theme) =>
        kind === "outcomes"
          ? {
              tooltip: {
                trigger: "item",
                confine: true,
                backgroundColor: theme.surface,
                borderColor: theme.line,
                textStyle: { color: theme.ink },
                valueFormatter: (value: unknown) => Number(value).toLocaleString("en-US"),
              },
              series: [
                {
                  type: "pie",
                  radius: ["64%", "82%"],
                  center: ["50%", "50%"],
                  avoidLabelOverlap: true,
                  label: { show: false },
                  labelLine: { show: false },
                  emphasis: { disabled: true },
                  padAngle: 0.2,
                  itemStyle: { borderRadius: 1 },
                  data: [
                    { name: "Successful", value: total.success, itemStyle: { color: theme.allow } },
                    { name: "Failed", value: total.failed, itemStyle: { color: theme.block } },
                    { name: "Pending", value: total.pending, itemStyle: { color: theme.monitor } },
                    { name: "Unknown", value: total.unknown, itemStyle: { color: theme.sub } },
                  ],
                },
              ],
            }
          : {
              grid: { left: 18, right: 24, top: 20, bottom: 20, containLabel: true },
              tooltip: {
                trigger: "axis",
                confine: true,
                backgroundColor: theme.surface,
                borderColor: theme.line,
                textStyle: { color: theme.ink },
                valueFormatter: (value: unknown) =>
                  `${Number(value).toLocaleString("en-US")}${valueMode ? " LAK" : ""}`,
              },
              xAxis: {
                type: "category",
                boundaryGap: days.length === 1,
                data: days.map((day) => reportingDate(day.day)),
                axisTick: { show: false },
                axisLine: { show: false },
                axisLabel: { color: theme.sub, fontSize: 11, hideOverlap: true },
              },
              yAxis: {
                type: "value",
                min: 0,
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                  color: theme.sub,
                  fontSize: 11,
                  formatter: (value: number) =>
                    Math.abs(value) >= 1e9
                      ? `${(value / 1e9).toFixed(1)}B`
                      : Math.abs(value) >= 1e6
                        ? `${(value / 1e6).toFixed(1)}M`
                        : Math.abs(value) >= 1e3
                          ? `${(value / 1e3).toFixed(0)}k`
                          : String(value),
                },
                splitLine: { lineStyle: { color: theme.line, opacity: 0.45, type: "dashed" } },
              },
              series: [
                {
                  name: valueMode ? "Requested value" : "Requests",
                  color: theme.primary,
                  values: days.map((day) => (valueMode ? day.requestedValue : day.requests)),
                  dashed: false,
                },
                {
                  name: valueMode ? "Successful value" : "Successful",
                  color: theme.allow,
                  values: days.map((day) => (valueMode ? day.successfulValue : day.success)),
                  dashed: true,
                },
              ].map((series) => ({
                name: series.name,
                type: days.length === 1 ? "bar" : "line",
                data: series.values,
                smooth: false,
                symbol: series.dashed ? "diamond" : "circle",
                symbolSize: days.length < 8 ? 5 : 3,
                lineStyle: {
                  width: 2,
                  type: series.dashed ? "dashed" : "solid",
                  color: series.color,
                },
                itemStyle: { color: series.color },
                barMaxWidth: 32,
                ...(series.dashed ? {} : { areaStyle: { color: series.color, opacity: 0.06 } }),
                emphasis: { disabled: true },
              })),
            }
      }
    />
  );
}
