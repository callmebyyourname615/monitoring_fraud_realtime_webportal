import type { EChartsCoreOption } from "echarts/core";
import { useCallback } from "react";
import { AlertCard as Card } from "./alert-ui";
import PortalChart, { type ChartTheme } from "./charts";
import type { simulationResults } from "./simulation-data";

export default function SimulationChart({ rows }: { rows: ReturnType<typeof simulationResults> }) {
  const actions = ["ALLOW", "MONITOR", "BLOCK"];
  const counts = (key: "baseline" | "candidate") =>
    actions.map((action) => rows.filter((row) => row[key] === action).length);
  const baseline = counts("baseline"),
    candidate = counts("candidate");
  const option = useCallback(
    (theme: ChartTheme): EChartsCoreOption => {
      const colors = [theme.allow, theme.monitor, theme.block];
      return {
        grid: {
          left: 14,
          right: 38,
          top: 18,
          bottom: 14,
          outerBoundsMode: "same",
          outerBoundsContain: "axisLabel",
        },
        tooltip: {
          trigger: "item",
          confine: true,
          backgroundColor: theme.surface,
          borderColor: theme.line,
          textStyle: { color: theme.ink },
          formatter: "{a}<br/>{b}: {c}",
        },
        xAxis: {
          type: "value",
          min: 0,
          max: Math.max(rows.length, 1),
          minInterval: 1,
          axisLabel: { color: theme.sub },
          splitLine: { lineStyle: { color: theme.line, type: "dashed" } },
          axisLine: { show: false },
          axisTick: { show: false },
        },
        yAxis: {
          type: "category",
          inverse: true,
          data: ["Allow", "Monitor", "Block"],
          axisLabel: { color: theme.ink, fontWeight: 700, margin: 16 },
          axisTick: { show: false },
          axisLine: { show: false },
        },
        series: [
          {
            name: "Baseline",
            type: "bar",
            barWidth: 15,
            barGap: "45%",
            data: baseline.map((value, index) => ({
              value,
              itemStyle: {
                color: colors[index],
                opacity: 0.42,
                borderColor: colors[index],
                borderWidth: 1,
                borderRadius: [0, 4, 4, 0],
              },
            })),
            label: { show: true, position: "right", color: theme.ink },
            emphasis: { disabled: true },
          },
          {
            name: "Candidate",
            type: "bar",
            barWidth: 15,
            data: candidate.map((value, index) => ({
              value,
              itemStyle: { color: colors[index], borderRadius: [0, 4, 4, 0] },
            })),
            label: { show: true, position: "right", color: theme.ink },
            emphasis: { disabled: true },
          },
        ],
      };
    },
    [rows, baseline.join(","), candidate.join(",")],
  );
  return (
    <Card title="Hypothetical action comparison">
      <div className="sm-chart-legend">
        <span>
          <i className="sm-baseline-key" />
          Baseline · P-07
        </span>
        <span>
          <i />
          Candidate · P-08
        </span>
      </div>
      <PortalChart
        label="Baseline and candidate action counts. The table below provides equivalent values."
        option={option}
        className="sm-chart"
      />
      <div className="sm-count-table">
        <table>
          <caption>Comparable requests only</caption>
          <thead>
            <tr>
              <th scope="col">Hypothetical action</th>
              <th scope="col">Baseline</th>
              <th scope="col">Candidate</th>
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {actions.map((action, index) => (
              <tr key={action}>
                <th scope="row">{action}</th>
                <td>{baseline[index]}</td>
                <td>{candidate[index]}</td>
                <td>
                  {candidate[index] - baseline[index] > 0 ? "+" : ""}
                  {candidate[index] - baseline[index]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
