import { BarChart } from "echarts/charts";
import { use, type EChartsCoreOption } from "echarts/core";
import { useCallback } from "react";
import { requestValue, successfulRequests } from "./account-data";
import PortalChart, { type ChartTheme } from "./charts";
import type { Request, Store } from "./demo-data";
import { lak } from "./portal-ui";

use([BarChart]);

export default function AccountVolume({
  token,
  rows,
  store,
}: {
  token: string;
  rows: Request[];
  store: Store;
}) {
  const directions = [
    rows.filter((row) => row.sender === token),
    rows.filter((row) => row.receiver === token),
  ];
  const values = directions.map((group) => requestValue(group));
  const confirmed = directions.map((group) => requestValue(successfulRequests(group, store)));
  const option = useCallback(
    (theme: ChartTheme): EChartsCoreOption => ({
      grid: { top: 20, bottom: 34, left: 66, right: 12 },
      tooltip: {
        trigger: "axis",
        confine: true,
        renderMode: "richText",
        backgroundColor: theme.surface,
        borderColor: theme.line,
        textStyle: { color: theme.ink },
        valueFormatter: (value: unknown) => `${Number(value).toLocaleString("en-US")} LAK`,
      },
      xAxis: {
        type: "category",
        data: ["As sender", "As recipient"],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: theme.sub, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        min: 0,
        axisLabel: {
          color: theme.sub,
          fontSize: 11,
          formatter: (value: number) =>
            value >= 1000000
              ? `${+(value / 1000000).toFixed(2)}m`
              : value >= 1000
                ? `${+(value / 1000).toFixed(1)}k`
                : String(value),
        },
        splitLine: { lineStyle: { color: theme.line, opacity: 0.5, type: "dashed" } },
      },
      series: [
        {
          name: "Request value",
          type: "bar",
          data: values,
          barMaxWidth: 32,
          itemStyle: { color: theme.primary, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: "Known successful value",
          type: "bar",
          data: confirmed,
          barMaxWidth: 32,
          itemStyle: { color: theme.allow, borderRadius: [4, 4, 0, 0] },
        },
      ],
    }),
    [values.join(","), confirmed.join(",")],
  );
  return (
    <div className="ac-volume">
      <div className="ac-chart-legend">
        <span>
          <i />
          Request value
        </span>
        <span>
          <i />
          Known successful value
        </span>
        <small>LAK</small>
      </div>
      <PortalChart
        className="ac-volume-chart"
        option={option}
        label={`Request values, not account balances. As sender: ${lak(values[0])} in requests, ${lak(confirmed[0])} known successful. As recipient: ${lak(values[1])} in requests, ${lak(confirmed[1])} known successful. Exact values are listed below.`}
      />
      <table className="ac-volume-values">
        <caption className="sr-only">Exact observed request values by direction</caption>
        <thead>
          <tr>
            <th scope="col">Direction</th>
            <th scope="col">Request value</th>
            <th scope="col">Known successful</th>
          </tr>
        </thead>
        <tbody>
          {["As sender", "As recipient"].map((label, i) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{lak(values[i])}</td>
              <td>{lak(confirmed[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
