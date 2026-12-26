import { lazy, Suspense, useState, type Dispatch, type SetStateAction } from "react";
import BankLogo, { liveBanks } from "./bank-logo";
import { Skeleton } from "./animation";
import type { Ops } from "./operations";
import { Button, DataTable, Dialog, Facts, Icon, field } from "./portal-ui";
import {
  ReviewHeader as Header,
  ReviewSection as Section,
  ReviewStats as Stats,
  ReviewTabs as Tabs,
  ReviewSearch as Search,
  ReviewEmpty as Empty,
  useReviewNavigation,
} from "./review-ui";
import {
  initialLatencyFilters,
  latencyBuckets,
  latencyRank,
  latencySla,
  latencySnapshot,
  latencyTime,
  latencyTone,
  latencyValue,
  latencyWindow,
  nearestRank,
  permittedLatencyRoutes,
  routeExceptions,
  routeName,
  type LatencyException,
  type LatencyFilters,
  type LatencyRoute,
  type LatencyState,
} from "./latency-data";
import "./latency.css";
const LatencyChart = lazy(() => import("./latency-chart"));
function RoutePair({ route }: { route: LatencyRoute }) {
  return (
    <span className="sl-route">
      <span aria-hidden="true" className="sl-bank-logo">
        <BankLogo bank={route.from} />
      </span>
      <Icon name="arrow" size={15} />
      <span aria-hidden="true" className="sl-bank-logo">
        <BankLogo bank={route.to} />
      </span>
      <span className="sr-only">{routeName(route)}</span>
    </span>
  );
}
function State({ state }: { state: LatencyState }) {
  return (
    <span className={`sl-state sl-tone-${latencyTone(state)}`}>
      <Icon
        size={15}
        name={
          state === "Within SLA"
            ? "check"
            : state === "Breached"
              ? "ban"
              : state === "Near limit"
                ? "clock"
                : "info"
        }
      />
      <span>{state}</span>
    </span>
  );
}
function Range({
  filters,
  setFilters,
}: {
  filters: LatencyFilters;
  setFilters: Dispatch<SetStateAction<LatencyFilters>>;
}) {
  return (
    <label className="rv-field">
      <span>Observation range</span>
      <select
        className={field}
        value={filters.range}
        onChange={(event) => setFilters((previous) => ({ ...previous, range: event.target.value }))}
      >
        {["15 minutes", "30 minutes"].map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  );
}
function Chart({
  routes,
  range,
  kind,
}: {
  routes: LatencyRoute[];
  range: string;
  kind: "p95" | "timeouts" | "trend";
}) {
  return (
    <Suspense fallback={<Skeleton className="sl-chart" />}>
      <LatencyChart routes={routes} range={range} kind={kind} />
    </Suspense>
  );
}
function Samples({ route, range }: { route: LatencyRoute; range: string }) {
  return (
    <details className="sl-samples">
      <summary>View latency samples</summary>
      <div className="sl-sample-scroll">
        <table>
          <caption className="sr-only">Route latency samples</caption>
          <thead>
            <tr>
              {[
                "Time · ICT",
                "Responses",
                "p50 (ms)",
                "p95 (ms)",
                "p99 (ms)",
                "Response timeouts",
              ].map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {latencyBuckets(route, range).map((bucket) => (
              <tr key={bucket.time}>
                {[
                  bucket.time,
                  latencyValue(bucket.responses?.length ?? null),
                  ...[0.5, 0.95, 0.99].map((percentile) =>
                    latencyValue(
                      bucket.responses === null ? null : nearestRank(bucket.responses, percentile),
                    ),
                  ),
                  latencyValue(bucket.timeouts),
                ].map((value, index) => (
                  <td key={index}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
function Detail({
  o,
  route,
  filters,
  setFilters,
}: {
  o: Ops;
  route: LatencyRoute;
  filters: LatencyFilters;
  setFilters: Dispatch<SetStateAction<LatencyFilters>>;
}) {
  const [tab, setTab] = useState("Latency"),
    [request, setRequest] = useState<LatencyException | null>(null);
  const metrics = latencyWindow(route, filters.range),
    exceptions = routeExceptions(route, filters.range);
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("SLA & Latency Monitoring")}>
        <Icon name="left" size={16} />
        Back to latency monitoring
      </Button>
      <Header title={routeName(route)} action={<State state={metrics.state} />} />
      <div className="sl-detail-toolbar">
        <RoutePair route={route} />
        <Range filters={filters} setFilters={setFilters} />
      </div>
      <Stats
        items={[
          { label: "p50 (ms)", value: latencyValue(metrics.p50) },
          { label: "p95 (ms)", value: latencyValue(metrics.p95) },
          { label: "p99 (ms)", value: latencyValue(metrics.p99) },
          { label: "Timeouts (%)", value: latencyValue(metrics.timeoutRate) },
        ]}
      />
      <Tabs
        label="Route latency views"
        values={["Latency", "Request exceptions", "SLA & source"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Latency" && (
        <>
          <Section
            title="Response latency (ms)"
            action={<span className="sl-limit">Mock p95 SLA: {latencySla.p95} ms</span>}
          >
            <div className="sl-legend">
              {["p50", "p95", "p99"].map((value) => (
                <span key={value}>
                  <i className={`sl-line-${value}`} />
                  {value}
                </span>
              ))}
            </div>
            <Chart routes={[route]} range={filters.range} kind="trend" />
          </Section>
          <Samples route={route} range={filters.range} />
          <div className="rv-detail-grid">
            <Section title="Window totals">
              <div className="rv-body">
                <Facts
                  items={[
                    ["Responses measured", latencyValue(metrics.completed)],
                    ["Response timeouts", latencyValue(metrics.timeouts)],
                    ["Pending requests", latencyValue(metrics.pending)],
                    ["Pending over SLA", latencyValue(metrics.overdue)],
                  ]}
                />
              </div>
            </Section>
            <Section title="Observation">
              <div className="rv-body">
                <Facts
                  items={[
                    ["Snapshot", latencySnapshot],
                    ["Last telemetry", `${route.observed} ICT`],
                    ["SLA state", <State state={metrics.state} />],
                    ["Source", "Independent synthetic fixture"],
                  ]}
                />
              </div>
            </Section>
          </div>
        </>
      )}
      {tab === "Request exceptions" && (
        <Section title="Request exceptions">
          {exceptions === null ? (
            <div className="sl-empty">
              <Icon name="info" size={24} />
              <span>No telemetry</span>
            </div>
          ) : (
            <DataTable
              columns={["Request ID", "Observation", "Received · ICT", "Elapsed (ms)"]}
              rows={exceptions.map((item) => ({
                id: item.id,
                cells: [
                  <button className="rv-reference" onClick={() => setRequest(item)}>
                    {item.id}
                    <Icon name="arrow" size={13} />
                  </button>,
                  item.kind,
                  latencyTime(item.received),
                  latencyValue(item.elapsedMs),
                ],
              }))}
            />
          )}
        </Section>
      )}
      {tab === "SLA & source" && (
        <div className="rv-detail-grid">
          <Section title="Mock SLA settings">
            <div className="rv-body">
              <Facts
                items={[
                  ["p95 target (ms)", latencySla.p95],
                  ["p99 target (ms)", latencySla.p99],
                  ["Response timeout (ms)", latencySla.timeoutMs],
                  ["Timeout budget (%)", latencySla.timeoutPercent],
                  ["Warning threshold (%)", latencySla.warningRatio * 100],
                  ["Scope", "Illustrative thresholds"],
                ]}
              />
            </div>
          </Section>
          <Section title="Measurement source">
            <div className="rv-body">
              <Facts
                items={[
                  ["Dataset", "Independent synthetic fixture"],
                  ["Snapshot", latencySnapshot],
                  ["Window", filters.range],
                  ["Percentile method", "Nearest rank · Pooled response samples"],
                  ["Timeout denominator", "Measured responses + response timeouts"],
                  ["Pending denominator", "Excluded from timeout rate"],
                  ["Financial outcome", "Not supplied"],
                ]}
              />
            </div>
          </Section>
        </div>
      )}
      {request && (
        <Dialog title="Request observation" close={() => setRequest(null)}>
          <div className="grid gap-4">
            <Facts
              items={[
                ["Request ID", request.id],
                ["Bank route", routeName(route)],
                ["Observation", request.kind],
                ["Received · ICT", latencyTime(request.received)],
                ["Observed · ICT", latencyTime(request.observed)],
                ["Elapsed (ms)", latencyValue(request.elapsedMs)],
                ["Core outcome", "Not supplied"],
                ["Source", "Independent synthetic fixture"],
              ]}
            />
            <Button onClick={() => setRequest(null)}>Close</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
export default function LatencyMonitor({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: LatencyFilters;
  setFilters: Dispatch<SetStateAction<LatencyFilters>>;
}) {
  const { root, reference } = useReviewNavigation(o),
    bank = o.person.id === "MB-03" ? (o.core?.active ? "BCEL" : "TEST_A") : filters.bank;
  const authorized = o.core?.active ? o.core.latencyRoutes : permittedLatencyRoutes(o.person),
    record = authorized.find((route) => route.id === o.id);
  const scoped = authorized.filter(
    (route) =>
      (bank === "All permitted members" || route.from === bank || route.to === bank) &&
      (bank === "All permitted members" ||
        filters.direction === "All directions" ||
        (filters.direction === "Incoming" ? route.to === bank : route.from === bank)),
  );
  const query = o.search.trim().toLowerCase();
  const matches = scoped
    .map((route) => ({ route, metrics: latencyWindow(route, filters.range) }))
    .filter(
      ({ route, metrics }) =>
        (filters.state === "All states" || filters.state === metrics.state) &&
        [routeName(route), route.id, metrics.state].some((value) =>
          value.toLowerCase().includes(query),
        ),
    )
    .sort((a, b) =>
      filters.sort === "p95"
        ? (b.metrics.p95 ?? -1) - (a.metrics.p95 ?? -1)
        : filters.sort === "name"
          ? routeName(a.route).localeCompare(routeName(b.route))
          : latencyRank(a.metrics.state) - latencyRank(b.metrics.state),
    );
  const update = (key: keyof LatencyFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const reset = () => {
    o.setSearch("");
    setFilters({ ...initialLatencyFilters, bank, range: filters.range });
  };
  return (
    <div ref={root} className="rv-page sl-page">
      {o.id ? (
        record ? (
          <Detail key={record.id} o={o} route={record} filters={filters} setFilters={setFilters} />
        ) : (
          <Empty
            title="Record unavailable in this scope"
            back={() => o.go("SLA & Latency Monitoring")}
          />
        )
      ) : (
        <>
          <Header
            title="SLA & Latency Monitoring"
            action={<Range filters={filters} setFilters={setFilters} />}
          />
          <Stats
            items={[
              { label: "Routes in scope", value: scoped.length },
              {
                label: "SLA breaches",
                value: scoped.filter(
                  (route) => latencyWindow(route, filters.range).state === "Breached",
                ).length,
              },
              {
                label: "Near limit",
                value: scoped.filter(
                  (route) => latencyWindow(route, filters.range).state === "Near limit",
                ).length,
              },
              {
                label: "No telemetry",
                value: scoped.filter(
                  (route) => latencyWindow(route, filters.range).state === "No telemetry",
                ).length,
              },
            ]}
          />
          <Section title="Bank routes" action={<span className="sl-limit">Mock SLA</span>}>
            <div className="sl-filters">
              <Search o={o} label="Search routes" placeholder="Bank route or SLA state" />
              {o.internal ? (
                <label className="rv-field">
                  <span>Member bank</span>
                  <select
                    className={field}
                    value={bank}
                    onChange={(event) =>
                      setFilters((previous) => ({
                        ...previous,
                        bank: event.target.value,
                        direction: "All directions",
                      }))
                    }
                  >
                    <option value="All permitted members">All permitted members</option>
                    {Object.entries(liveBanks).map(([id, info]) => (
                      <option key={id} value={id}>
                        {info.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="sl-own-bank">
                  <span>Your bank</span>
                  <strong>BCEL</strong>
                </div>
              )}
              <label className="rv-field">
                <span>Direction</span>
                <select
                  className={field}
                  disabled={bank === "All permitted members"}
                  value={bank === "All permitted members" ? "All directions" : filters.direction}
                  onChange={(event) => update("direction", event.target.value)}
                >
                  {["All directions", "Incoming", "Outgoing"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>SLA state</span>
                <select
                  className={field}
                  value={filters.state}
                  onChange={(event) => update("state", event.target.value)}
                >
                  {[
                    "All states",
                    "Within SLA",
                    "Near limit",
                    "Breached",
                    "No telemetry",
                    "No traffic",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="sl-results">
              <span>{matches.length} matching routes</span>
              <div>
                <label className="sl-sort">
                  <span className="sr-only">Sort routes</span>
                  <select
                    className={field}
                    value={filters.sort}
                    onChange={(event) => update("sort", event.target.value)}
                  >
                    <option value="attention">Attention first</option>
                    <option value="p95">Highest p95</option>
                    <option value="name">Route name</option>
                  </select>
                </label>
                <Button onClick={reset}>Reset filters</Button>
              </div>
            </div>
            <DataTable
              compactAt="wide"
              columns={[
                "Bank route",
                "SLA state",
                "p95 (ms)",
                "p99 (ms)",
                "Timeouts (%)",
                "Pending over SLA",
                "Observed · ICT",
              ]}
              rows={matches.map(({ route, metrics }) => ({
                id: route.id,
                cells: [
                  <div className="sl-route-link">
                    {reference(route.id, <RoutePair route={route} />)}
                  </div>,
                  <State state={metrics.state} />,
                  <strong className={`sl-value sl-tone-${latencyTone(metrics.state)}`}>
                    {latencyValue(metrics.p95)}
                  </strong>,
                  latencyValue(metrics.p99),
                  latencyValue(metrics.timeoutRate),
                  latencyValue(metrics.overdue),
                  <time>{route.observed}</time>,
                ],
              }))}
            />
          </Section>
          {!!matches.length && (
            <div className="sl-charts">
              <Section
                title="p95 by route (ms)"
                action={<span className="sl-limit">Mock p95 SLA: {latencySla.p95} ms</span>}
              >
                <Chart
                  routes={matches.map((item) => item.route)}
                  range={filters.range}
                  kind="p95"
                />
              </Section>
              <Section title="Timeout rate by route (%)">
                <Chart
                  routes={matches.map((item) => item.route)}
                  range={filters.range}
                  kind="timeouts"
                />
              </Section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
