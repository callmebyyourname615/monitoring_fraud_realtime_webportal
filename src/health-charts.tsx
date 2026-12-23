import type { EChartsCoreOption } from "echarts/core";
import PortalChart, { type ChartTheme } from "./charts";
import type { HealthSample } from "./health-data";
export default function HealthChart({
  samples,
  kind,
}: {
  samples: HealthSample[];
  kind: "throughput" | "latency" | "lag";
}) {
  const option = (theme: ChartTheme): EChartsCoreOption => ({
    grid: {
      left: 10,
      right: 12,
      top: 16,
      bottom: 8,
      outerBoundsMode: "same",
      outerBoundsContain: "axisLabel",
    },
    tooltip: {
      trigger: "axis",
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.line,
      textStyle: { color: theme.ink },
      valueFormatter: (value: unknown) =>
        value == null
          ? "Unavailable"
          : `${value} ${kind === "throughput" ? "TPS" : kind === "lag" ? "s" : "ms"}`,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: samples.map((s) => s.time),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: theme.sub, fontSize: 11, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      min: 0,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: theme.sub, fontSize: 11 },
      splitLine: { lineStyle: { color: theme.line, opacity: 0.45, type: "dashed" } },
    },
    series: (kind === "throughput"
      ? [{ name: "Throughput", key: "tps" as const, color: theme.primary }]
      : kind === "lag"
        ? [{ name: "Queue lag", key: "lag" as const, color: theme.monitor }]
        : [
            { name: "p95", key: "p95" as const, color: theme.monitor },
            { name: "p99", key: "p99" as const, color: theme.block },
          ]
    ).map((item) => ({
      type: "line",
      name: item.name,
      data: samples.map((s) => s[item.key]),
      showSymbol: false,
      connectNulls: false,
      lineStyle: { width: 2, color: item.color, type: item.key === "p99" ? "dashed" : "solid" },
      itemStyle: { color: item.color },
      emphasis: { disabled: true },
    })),
  });
  return (
    <PortalChart
      label={
        kind === "throughput"
          ? "Illustrative throughput. Exact samples are available in the data table."
          : kind === "lag"
            ? "Illustrative queue lag. Exact samples are available in the data table."
            : "Illustrative latency percentiles. Exact samples are available in the data table."
      }
      option={option}
      className="hl-chart"
    />
  );
}
