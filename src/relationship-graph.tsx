import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { use, type EChartsCoreOption } from "echarts/core";
import { GraphChart } from "echarts/charts";
import PortalChart, { type ChartTheme, type GraphSelection } from "./charts";
import { outcome, type Request, type Store } from "./demo-data";
import { relationshipEnds, relationshipNodes, relationshipStatus } from "./relationship-data";
import { lak } from "./portal-ui";

use([GraphChart]);

export default function RelationshipGraph({
  rows,
  store,
  focusId,
  selectedId,
  zoom,
  onSelect,
}: {
  rows: Request[];
  store: Store;
  focusId?: string;
  selectedId: string;
  zoom: number;
  onSelect: (selection: GraphSelection) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 480 });
  useLayoutEffect(() => {
    const element = host.current!;
    const measure = () =>
      setSize((previous) => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        return width === previous.width && height === previous.height
          ? previous
          : { width, height };
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const option = useCallback(
    (theme: ChartTheme): EChartsCoreOption => {
      const colors: Record<string, string> = {
        error: theme.block,
        warning: theme.monitor,
        success: theme.allow,
        neutral: theme.sub,
      };
      const nodes = relationshipNodes(rows);
      const firstY = Math.min(...nodes.map((node) => node.y));
      const spanY = Math.max(...nodes.map((node) => node.y)) - firstY;
      const edges = rows.map((row) => {
        const status = relationshipStatus(row, store);
        const [source, target] = relationshipEnds(row);
        const parallel = rows.filter(
          (other) =>
            other.member === row.member &&
            other.sender === row.sender &&
            other.receiver === row.receiver,
        );
        return {
          id: row.id,
          source,
          target,
          name: `${row.id} · ${status.label}`,
          value: row.amount,
          lineStyle: {
            color: colors[status.tone],
            width: row.id === selectedId ? 3 : 1.8,
            opacity: row.id === selectedId ? 1 : 0.72,
            type: status.line,
            curveness:
              parallel.length > 1
                ? (parallel.findIndex((other) => other.id === row.id) - (parallel.length - 1) / 2) *
                  0.2
                : 0.025,
          },
          label: {
            show: true,
            formatter: `${row.id} · ${status.label}`,
            color: theme.ink,
            fontSize: 11,
            backgroundColor: theme.surface,
            padding: [4, 6],
            borderRadius: 4,
          },
        };
      });
      return {
        tooltip: {
          trigger: "item",
          confine: true,
          renderMode: "richText",
          backgroundColor: theme.surface,
          borderColor: theme.line,
          textStyle: { color: theme.ink },
          formatter: (raw: unknown) => {
            const params = raw as { dataType: string; data: { id: string } };
            if (params.dataType === "edge") {
              const row = rows.find((item) => item.id === params.data.id);
              return row
                ? `${row.id} · ${row.member}\n${row.sender} → ${row.receiver}\n${lak(row.amount)} · Request value\nGateway: ${row.action}\nCore: ${outcome(row, store)}\nSelect to inspect evidence`
                : "";
            }
            const node = nodes.find((item) => item.id === params.data.id);
            return node
              ? `${node.token} · ${node.member}\nObserved ${node.role.toLowerCase()}\nSelect to focus direct requests`
              : "";
          },
        },
        series: [
          {
            id: "request-network",
            name: "Directed requests",
            type: "graph",
            layout: "none",
            preserveAspect: true,
            left: "18%",
            right: "18%",
            top: "12%",
            bottom: "12%",
            roam: false,
            draggable: false,
            zoom,
            edgeSymbol: ["none", "arrow"],
            edgeSymbolSize: [0, 9],
            label: { show: true, position: "inside", color: theme.ink, fontSize: 12 },
            emphasis: { scale: false, lineStyle: { width: 4, opacity: 1 } },
            data: nodes.map((node) => ({
              id: node.id,
              name: node.token,
              x: (node.x / 1000) * size.width * 0.64,
              y: spanY ? ((node.y - firstY) / spanY) * size.height * 0.76 : 0,
              symbol: node.role === "Recipient" ? "circle" : "roundRect",
              symbolSize: node.role === "Recipient" ? 68 : [84, 56],
              itemStyle: {
                color: theme.surface,
                borderColor: node.id === focusId ? theme.primary : theme.sub,
                borderWidth: node.id === focusId ? 3 : 1.5,
              },
              label: {
                formatter: `{token|${node.token}}\n{scope|${node.member}}`,
                rich: {
                  token: { color: theme.ink, fontWeight: 700, fontSize: 12, lineHeight: 19 },
                  scope: { color: theme.sub, fontSize: 10, lineHeight: 15 },
                },
              },
            })),
            links: edges,
          },
        ],
      };
    },
    [rows, store, focusId, selectedId, zoom, size],
  );
  return (
    <div ref={host}>
      <PortalChart
        className="rl-network"
        option={option}
        onGraphSelect={onSelect}
        mergeUpdates
        label={`Directed request relationships, not account fraud classifications. ${rows.map((row) => `${row.id}: ${row.member}, ${row.sender} to ${row.receiver}, ${relationshipStatus(row, store).label}, request value ${lak(row.amount)}`).join(". ")}. Select the equivalent evidence-list buttons to inspect each request with a keyboard. Account selection is also available in the focus control.`}
      />
    </div>
  );
}
