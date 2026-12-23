import { BarChart } from "echarts/charts";
import { use, type EChartsCoreOption } from "echarts/core";
import { useCallback } from "react";
import PortalChart, { type ChartTheme } from "./charts";
import type { Request } from "./demo-data";

use([BarChart]);

export default function TransactionActivity({ rows }: { rows: Request[] }) {
  const times = [...new Set(rows.map((row) => row.time.slice(0, 5)))].sort();
  const option = useCallback(
    (theme: ChartTheme): EChartsCoreOption => ({
      grid: { top: 12, bottom: 30, left: 30, right: 20 },
      tooltip: {
        trigger: "axis",
        confine: true,
        renderMode: "richText",
        backgroundColor: theme.surface,
        borderColor: theme.line,
        textStyle: { color: theme.ink },
      },
      xAxis: {
        type: "category",
        data: times,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: theme.sub, fontSize: 11, hideOverlap: true },
      },
      yAxis: {
        type: "value",
        min: 0,
        minInterval: 1,
        axisLabel: { color: theme.sub, fontSize: 11 },
        splitLine: { lineStyle: { color: theme.line, opacity: 0.5, type: "dashed" } },
      },
      series: ["ALLOW", "MONITOR", "BLOCK"].map((action, index) => ({
        name: ["Allow", "Monitor", "Block"][index],
        type: "bar",
        stack: "requests",
        barMaxWidth: 32,
        itemStyle: { color: [theme.allow, theme.monitor, theme.block][index], borderRadius: 3 },
        data: times.map(
          (time) =>
            rows.filter((row) => row.time.slice(0, 5) === time && row.action === action).length,
        ),
      })),
    }),
    [rows, times.join(",")],
  );
  return (
    <div className="tx-activity">
      <PortalChart
        option={option}
        label={`Stored requests by recorded time in ICT. ${times.map((time) => `${time}: ${rows.filter((row) => row.time.slice(0, 5) === time).length}`).join("; ")}. The transaction list below provides the same records.`}
        className="tx-activity-chart"
      />
      <div className="tx-activity-legend">
        <span>
          <i className="tx-dot tx-dot-success" />
          Allow
        </span>
        <span>
          <i className="tx-dot tx-dot-warning" />
          Monitor
        </span>
        <span>
          <i className="tx-dot tx-dot-error" />
          Block
        </span>
      </div>
    </div>
  );
}
