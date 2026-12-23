import { useLocale } from "./i18n/core";
import { chartNameMap, localizeChart } from "./i18n/chart";
import { useEffect, useRef } from "react";
import { init, use, type EChartsCoreOption, type EChartsType } from "echarts/core";
import { BarChart, LineChart, PieChart } from "echarts/charts";
import { AriaComponent, GridComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { motion } from "./animation";

use([BarChart, LineChart, PieChart, GridComponent, TooltipComponent, AriaComponent, SVGRenderer]);

export type ChartTheme = {
  ink: string;
  sub: string;
  line: string;
  surface: string;
  primary: string;
  allow: string;
  monitor: string;
  block: string;
  font: string;
};
export type GraphSelection = { kind: "node" | "edge"; id: string };

function readTheme(element: HTMLElement): ChartTheme {
  const css = getComputedStyle(element);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return {
    ink: token("--color-text-primary"),
    sub: token("--color-text-secondary"),
    line: token("--color-surface-raised"),
    surface: token("--color-surface"),
    primary: token("--color-primary-hover"),
    allow: token("--status-success"),
    monitor: token("--status-monitor"),
    block: token("--status-block"),
    font: css.fontFamily,
  };
}

export default function PortalChart({
  label,
  option,
  onSelect,
  onGraphSelect,
  mergeUpdates = false,
  className = "",
}: {
  label: string;
  option: (theme: ChartTheme) => EChartsCoreOption;
  onSelect?: (name: string) => void;
  onGraphSelect?: (selection: GraphSelection) => void;
  mergeUpdates?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  const names = useRef(new Map<string, string>());
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<EChartsType | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const graphSelect = useRef(onGraphSelect);
  graphSelect.current = onGraphSelect;

  useEffect(() => {
    if (!host.current) return;
    const chart = init(host.current, undefined, { renderer: "svg" });
    instance.current = chart;
    chart.on("click", (params) => {
      if (params.componentType === "series" && params.seriesType === "graph") {
        const data = params.data as { id?: string } | undefined;
        if (data?.id && (params.dataType === "node" || params.dataType === "edge"))
          graphSelect.current?.({ kind: params.dataType, id: data.id });
        return;
      }
      if (params.componentType === "series") {
        const name = params.seriesType === "pie" ? params.name : (params.seriesName ?? "");
        select.current?.(names.current.get(name) ?? name);
      }
    });
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => chart.resize());
    });
    observer.observe(host.current);
    let disposed = false;
    document.fonts.ready.then(() => {
      if (!disposed) chart.resize();
    });
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      chart.dispose();
      instance.current = null;
    };
  }, []);

  useEffect(() => {
    const preference = matchMedia(motion.media.reduce);
    const render = () => {
      if (!host.current) return;
      const theme = readTheme(host.current);
      const source = option(theme);
      names.current = chartNameMap(source, locale);
      instance.current?.setOption(
        {
          ...(localizeChart(source, locale) as EChartsCoreOption),
          textStyle: { fontFamily: theme.font },
          aria: { enabled: true, label: { description: label } },
          animation: !preference.matches,
          animationDuration: motion.presets.content.to.duration * 1000,
          animationDurationUpdate: motion.interaction.duration * 1000,
        },
        { notMerge: !mergeUpdates },
      );
    };
    render();
    preference.addEventListener("change", render);
    return () => preference.removeEventListener("change", render);
  }, [option, label, locale, mergeUpdates]);

  return <div ref={host} role="img" aria-label={label} className={`portal-chart ${className}`} />;
}
