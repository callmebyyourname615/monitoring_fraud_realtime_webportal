import type { EChartsCoreOption } from "echarts/core";
import PortalChart, { type ChartTheme } from "./charts";
import { bankName, bankSamples, sampleSuccessRate, type MonitoredBank } from "./member-bank-data";
export default function MemberBankChart({
  banks,
  range,
  kind,
}: {
  banks: MonitoredBank[];
  range: string;
  kind: "tps" | "success";
}) {
  const option = (theme: ChartTheme): EChartsCoreOption => ({
    grid: {
      left: 10,
      right: 14,
      top: 16,
      bottom: 10,
      outerBoundsMode: "same",
      outerBoundsContain: "axisLabel",
    },
    tooltip: {
      trigger: "axis",
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.line,
      textStyle: { color: theme.ink },
      valueFormatter: (v: unknown) =>
        v == null
          ? "Unavailable"
          : `${Number(v).toFixed(kind === "success" ? 2 : 0)} ${kind === "success" ? "%" : "TPS"}`,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: bankSamples(banks[0], range).map((s) => s.time),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: theme.sub, fontSize: 11, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      min: 0,
      ...(kind === "success" ? { max: 100 } : {}),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: theme.sub, fontSize: 11 },
      splitLine: { lineStyle: { color: theme.line, opacity: 0.4, type: "dashed" } },
    },
    series: banks.map((bank) => ({
      type: "line",
      name: bankName(bank),
      data: bankSamples(bank, range).map((s) => (kind === "tps" ? s.tps : sampleSuccessRate(s))),
      connectNulls: false,
      showSymbol: true,
      symbolSize: 4,
      lineStyle: {
        width: 2,
        color:
          bank.id === "TEST_A" ? theme.primary : bank.id === "TEST_B" ? theme.monitor : theme.sub,
        type: bank.id === "TEST_B" ? "dashed" : bank.id === "TEST_C" ? "dotted" : "solid",
      },
      itemStyle: {
        color:
          bank.id === "TEST_A" ? theme.primary : bank.id === "TEST_B" ? theme.monitor : theme.sub,
      },
      emphasis: { disabled: true },
    })),
  });
  return (
    <PortalChart
      label={
        kind === "tps"
          ? "Per-bank synthetic TPS samples. Exact values are available in the sample table."
          : "Known-outcome success rates. Missing or zero-denominator samples remain unavailable."
      }
      option={option}
      className="bm-chart"
    />
  );
}
