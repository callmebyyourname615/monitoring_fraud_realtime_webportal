import { use, type EChartsCoreOption } from "echarts/core";
import { MarkLineComponent } from "echarts/components";
import PortalChart, { type ChartTheme } from "./charts";
import {
  latencyBuckets,
  latencySla,
  latencyTone,
  latencyValue,
  latencyWindow,
  nearestRank,
  routeName,
  type LatencyRoute,
} from "./latency-data";
use([MarkLineComponent]);
export default function LatencyChart({
  routes,
  range,
  kind,
}: {
  routes: LatencyRoute[];
  range: string;
  kind: "p95" | "timeouts" | "trend";
}) {
  const option = (theme: ChartTheme): EChartsCoreOption => {
    const common = {
      grid: {
        left: 12,
        right: 25,
        top: 24,
        bottom: 12,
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
          typeof value === "number"
            ? latencyValue(value, kind === "timeouts" ? "%" : " ms")
            : "Unavailable",
      },
    };
    if (kind === "trend") {
      const buckets = latencyBuckets(routes[0], range);
      return {
        ...common,
        xAxis: {
          type: "category",
          boundaryGap: false,
          data: buckets.map((bucket) => bucket.time),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: theme.sub, fontSize: 11, hideOverlap: true },
        },
        yAxis: {
          type: "value",
          min: 0,
          axisLabel: { color: theme.sub, fontSize: 11 },
          splitLine: { lineStyle: { color: theme.line, type: "dashed", opacity: 0.4 } },
        },
        series: (["p50", "p95", "p99"] as const).map((name, index) => ({
          name,
          type: "line",
          showSymbol: true,
          symbolSize: 4,
          connectNulls: false,
          data: buckets.map((bucket) =>
            bucket.responses === null
              ? null
              : nearestRank(bucket.responses, [0.5, 0.95, 0.99][index]),
          ),
          lineStyle: {
            width: 2,
            type: index === 1 ? "dashed" : index === 2 ? "dotted" : "solid",
            color: [theme.primary, theme.monitor, theme.block][index],
          },
          itemStyle: { color: [theme.primary, theme.monitor, theme.block][index] },
          ...(index === 1
            ? {
                markLine: {
                  silent: true,
                  symbol: "none",
                  label: { show: false },
                  lineStyle: { color: theme.sub, type: "dashed", opacity: 0.65 },
                  data: [{ yAxis: latencySla.p95 }],
                },
              }
            : {}),
          emphasis: { disabled: true },
        })),
      };
    }
    const rows = routes.map((route) => ({ route, metrics: latencyWindow(route, range) }));
    return {
      ...common,
      xAxis: {
        type: "value",
        min: 0,
        axisLabel: { color: theme.sub, fontSize: 11 },
        splitLine: { lineStyle: { color: theme.line, opacity: 0.4, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: rows.map(({ route }) => routeName(route)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: theme.sub, fontSize: 11, width: 120, overflow: "truncate" },
      },
      series: [
        {
          name: kind === "p95" ? "p95 (ms)" : "Timeouts (%)",
          type: "bar",
          barMaxWidth: 14,
          data: rows.map(({ metrics }) => ({
            value: kind === "p95" ? metrics.p95 : metrics.timeoutRate,
            itemStyle: {
              color:
                latencyTone(metrics.state) === "error"
                  ? theme.block
                  : latencyTone(metrics.state) === "warning"
                    ? theme.monitor
                    : theme.allow,
              borderRadius: [0, 3, 3, 0],
            },
          })),
          ...(kind === "p95"
            ? {
                markLine: {
                  silent: true,
                  symbol: "none",
                  label: { show: false },
                  lineStyle: { color: theme.sub, type: "dashed" },
                  data: [{ xAxis: latencySla.p95 }],
                },
              }
            : {}),
          emphasis: { disabled: true },
        },
      ],
    };
  };
  return (
    <PortalChart
      className="sl-chart"
      label={
        kind === "trend"
          ? "Route latency percentiles in milliseconds. Exact samples are in the data table."
          : kind === "p95"
            ? "Route p95 comparison in milliseconds. Exact values are in the route table."
            : "Route response timeout rates. Exact values are in the route table."
      }
      option={option}
    />
  );
}
