import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { Skeleton } from "./animation";
import { canSee } from "./demo-data";
import {
  healthAge,
  healthDrills,
  healthIcon,
  healthRank,
  healthServices,
  healthTone,
  healthTrend,
  healthValue,
  inHealthScope,
  initialHealthFilters,
  rolloutChecks,
  serviceTrend,
  type HealthFilters,
  type HealthSample,
  type HealthService,
} from "./health-data";
import "./health.css";
import type { Ops } from "./operations";
import { Button, DataTable, Dialog, Facts, Icon } from "./portal-ui";
import { liveBanks } from "./bank-logo";
const HealthChart = lazy(() => import("./health-charts"));
function State({ value }: { value: string }) {
  return (
    <span className={`hl-state hl-tone-${healthTone(value)}`}>
      <Icon name={healthIcon(value)} size={15} />
      <span>{value === "Unavailable" ? "Service unavailable" : value}</span>
    </span>
  );
}
function Section({
  title,
  children,
  action,
  className = "",
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`hl-section ${className}`} data-portal-reveal>
      <header>
        <div>
          <h2>{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
function Stats({
  items,
}: {
  items: { label: string; value: string; note: string; tone?: string }[];
}) {
  return (
    <dl className={`hl-metrics hl-metrics-${items.length}`} data-portal-reveal>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd className={item.tone ? `hl-number-${item.tone}` : undefined}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
function SampleTable({ samples }: { samples: HealthSample[] }) {
  return (
    <details className="hl-samples">
      <summary>
        <Icon name="down" size={14} />
        View sample data
      </summary>
      <DataTable
        compactAt="wide"
        caption="Exact synthetic observations for the selected time window"
        columns={[
          { label: "Time · ICT", width: 14 },
          { label: "Throughput · TPS", width: 16, right: true },
          { label: "p95 · ms", width: 14, right: true },
          { label: "p99 · ms", width: 14, right: true },
          { label: "Error rate · %", width: 14, right: true },
          { label: "Queue lag · s", width: 14, right: true },
          { label: "Pending events", width: 14, right: true },
        ]}
        rows={samples.map((s) => ({
          id: s.time,
          cells: [
            <time className="hl-time">{s.time}</time>,
            ...[s.tps, s.p95, s.p99, s.error, s.lag, s.pending].map((value) => (
              <span className="hl-value">{healthValue(value)}</span>
            )),
          ],
        }))}
      />
    </details>
  );
}
function Chart({
  samples,
  kind,
}: {
  samples: HealthSample[];
  kind: "throughput" | "latency" | "lag";
}) {
  return (
    <Suspense fallback={<Skeleton className="hl-chart" />}>
      <HealthChart samples={samples} kind={kind} />
    </Suspense>
  );
}
function Range({
  filters,
  setFilters,
}: {
  filters: HealthFilters;
  setFilters: Dispatch<SetStateAction<HealthFilters>>;
}) {
  return (
    <label className="hl-field">
      <span>Observation range</span>
      <select
        aria-label="Observation range"
        value={filters.range}
        onChange={(e) => setFilters((p) => ({ ...p, range: e.target.value }))}
      >
        {["15 minutes", "6 minutes"].map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  );
}

function ServiceDetail({
  o,
  record: r,
  filters,
  setFilters,
}: {
  o: Ops;
  record: HealthService;
  filters: HealthFilters;
  setFilters: Dispatch<SetStateAction<HealthFilters>>;
}) {
  const [tab, setTab] = useState("Overview");
  const samples = serviceTrend(r, filters.range),
    queue = r.latest.lag !== null;
  const items = queue
    ? [
        {
          label: "Pending events",
          value: healthValue(r.latest.pending),
          note: "Synthetic event backlog",
        },
        {
          label: "Queue lag",
          value: healthValue(r.latest.lag, "s"),
          note: "Latest stored observation",
          tone: healthTone(r.state),
        },
        { label: "Sample age", value: healthAge(r.observed), note: "At the fixed demo snapshot" },
      ]
    : [
        {
          label: "Latency p95",
          value: healthValue(r.latest.p95, "ms"),
          note: "Latest stored observation",
        },
        {
          label: "Latency p99",
          value: healthValue(r.latest.p99, "ms"),
          note: "Latest stored observation",
        },
        {
          label: "Error rate",
          value: healthValue(r.latest.error, "%"),
          note:
            r.state === "No telemetry" ? "Missing coverage is not zero" : "Synthetic service probe",
        },
      ];
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Health & rollout")}>
        <Icon name="left" size={16} />
        Back to service health
      </Button>
      <header className="hl-title" data-portal-reveal>
        <div>
          <div className="hl-title-line">
            <h1>{r.name}</h1>
            <State value={r.state} />
          </div>

          <small>
            {r.id}
            <span> · </span>
            {r.member}
            <span> · </span>
            {r.owner}
          </small>
        </div>
        <Range filters={filters} setFilters={setFilters} />
      </header>

      <Stats items={items} />
      <nav className="hl-tabs" aria-label="Service detail views">
        {["Overview", "Timeline", "Dependencies"].map((value) => (
          <button
            key={value}
            aria-current={tab === value ? "page" : undefined}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </nav>
      {tab === "Overview" && (
        <div className="hl-detail-grid">
          <div className="hl-stack">
            <Section title={queue ? "Queue lag history" : "Response latency history"}>
              {r.state === "No telemetry" ? (
                <div className="hl-empty">
                  <Icon name="info" size={24} />
                  <h3>No current observations</h3>
                </div>
              ) : (
                <>
                  <div className="hl-chart-legend">
                    {queue ? (
                      <span>
                        <i className="hl-legend-amber" />
                        Queue lag · s
                      </span>
                    ) : (
                      <>
                        <span>
                          <i className="hl-legend-amber" />
                          p95 · ms
                        </span>
                        <span>
                          <i className="hl-legend-red hl-legend-dashed" />
                          p99 · ms
                        </span>
                      </>
                    )}
                  </div>
                  <Chart samples={samples} kind={queue ? "lag" : "latency"} />
                </>
              )}
              <SampleTable samples={samples} />
            </Section>
            <Section title="Recommended follow-up">
              <div className="hl-body">
                <p>{r.next}</p>
                {r.id === "SVC-RECON" &&
                  canSee(o.person, "Reconciliation") &&
                  o.link("Open reconciliation", "Reconciliation")}
              </div>
            </Section>
          </div>
          <aside className="hl-stack">
            <Section title="Service evidence">
              <div className="hl-body">
                <Facts
                  items={[
                    ["Service ID", r.id],
                    ["Member scope", r.member],
                    ["Owner", r.owner],
                    ["Observed version", r.version],
                    ["Observation mode", r.mode],
                    ["Last observed", `${r.observed} ICT`],
                    ["Snapshot", "17 Dec 2026 · 10:15 ICT"],
                  ]}
                />
              </div>
            </Section>
          </aside>
        </div>
      )}
      {tab === "Timeline" && (
        <Section title="Service timeline">
          <ol className="hl-timeline">
            {r.history.map((event) => (
              <li key={event.time}>
                <time>
                  {event.time}
                  <small>ICT · 17 Dec 2026</small>
                </time>
                <article>
                  <State value={event.state} />
                  <p>{event.text}</p>
                </article>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {tab === "Dependencies" && (
        <Section title="Related service observations">
          {r.dependencies.length ? (
            <ul className="hl-dependencies">
              {r.dependencies.map((id) => {
                const dep = healthServices.find((s) => s.id === id)!;
                return (
                  <li key={id}>
                    {inHealthScope(dep, o.scope) ? (
                      <>
                        <div>
                          <button onClick={() => o.go("Health & rollout", dep.id)}>
                            {dep.name}
                            <Icon name="arrow" size={14} />
                          </button>
                          <small>{dep.member}</small>
                        </div>
                        <State value={dep.state} />
                      </>
                    ) : (
                      <span>Dependency outside the selected scope</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="hl-body">
              <p>No upstream dependency is represented in this fixture.</p>
            </div>
          )}
        </Section>
      )}
    </>
  );
}

export default function Health({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: HealthFilters;
  setFilters: Dispatch<SetStateAction<HealthFilters>>;
}) {
  const root = useRef<HTMLDivElement>(null),
    previous = useRef(o.id),
    returning = useRef<{ id: string; scroll: number } | null>(null);
  const [preview, setPreview] = useState<"drill" | "readiness" | null>(null),
    [scenario, setScenario] = useState("Core timeout");
  const coreActive = Boolean(o.core?.active);
  const services = coreActive
    ? (o.core?.healthServices ?? [])
    : healthServices.filter((s) => inHealthScope(s, o.scope)),
    record = services.find((s) => s.id === o.id),
    q = o.search.trim().toLowerCase();
  const samples = coreActive
    ? [{ time: "00:00", tps: null, p95: null, p99: null, error: null, lag: null, pending: null }]
    : healthTrend(o.scope, filters.range),
    latest = samples[samples.length - 1];
  const drills = healthDrills.filter((item) =>
    services.some((service) => service.id === item.service),
  );
  const drill = drills.find((item) => item.name === scenario) ?? drills[0] ?? healthDrills[0];
  const drillService =
    services.find((service) => service.id === drill.service) ?? services[0] ?? healthServices[0];
  const matches = services
    .filter(
      (s) =>
        (filters.state === "All states" ||
          s.state === filters.state ||
          (filters.state === "Needs attention" &&
            (s.state === "Degraded" || s.state === "Unavailable"))) &&
        [s.id, s.name, s.member, s.owner, s.state].some((v) => v.toLowerCase().includes(q)),
    )
    .sort((a, b) =>
      filters.sort === "name"
        ? a.name.localeCompare(b.name)
        : filters.sort === "oldest"
          ? a.observed.localeCompare(b.observed)
          : healthRank(a) - healthRank(b) || a.name.localeCompare(b.name),
    );
  const incidents = services
    .flatMap((service) =>
      service.history
        .filter(
          (event) =>
            event.state !== "Healthy" &&
            event.time >= `${samples[0].time}:00` &&
            event.time <= "10:15:00" &&
            (filters.state === "All states" ||
              event.state === filters.state ||
              (filters.state === "Needs attention" &&
                (event.state === "Degraded" || event.state === "Unavailable"))) &&
            [service.id, service.name, service.member, service.owner, event.state, event.text].some(
              (value) => value.toLowerCase().includes(q),
            ),
        )
        .map((event) => ({ service, event })),
    )
    .sort((a, b) =>
      filters.sort === "name"
        ? a.service.name.localeCompare(b.service.name)
        : filters.sort === "oldest"
          ? a.event.time.localeCompare(b.event.time)
          : healthRank({ ...a.service, state: a.event.state }) -
              healthRank({ ...b.service, state: b.event.state }) ||
            b.event.time.localeCompare(a.event.time),
    );
  const attention = services.filter(
      (s) => s.state === "Unavailable" || s.state === "Degraded",
    ).length,
    missing = services.filter((s) => s.state === "No telemetry").length;
  const update = (key: keyof HealthFilters, value: string) =>
    setFilters((p) => ({ ...p, [key]: value }));
  useEffect(() => setPreview(null), [o.id, o.scope, o.person.id, o.person.role]);
  useLayoutEffect(() => {
    const saved = previous.current && !o.id ? returning.current : null;
    previous.current = o.id;
    if (!saved) return;
    let frame = 0,
      attempts = 0;
    const restore = () => {
      const target = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-health-link]") ?? []),
      ].find((el) => el.dataset.healthLink === saved.id && el.getClientRects().length);
      if (
        (root.current?.closest('[aria-busy="true"]') ||
          (target && getComputedStyle(target).visibility === "hidden")) &&
        attempts++ < 180
      ) {
        frame = requestAnimationFrame(restore);
        return;
      }
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      target?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [o.id]);
  const link = (s: HealthService, entryId = s.id) => (
    <a
      href={`#health-rollout/${s.id}`}
      data-health-link={entryId}
      onClick={(e) => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        returning.current = { id: entryId, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
        o.go("Health & rollout", s.id);
      }}
    >
      {s.name}
      <Icon name="arrow" size={14} />
    </a>
  );
  const previewDone = () => {
    setPreview(null);
    o.announce("Mock preview complete. No service, mode, rollout or payment was changed.", "info");
  };
  const filterPanel = (count: number, incidentView = false) => (
    <>
      <div className="hl-filters">
        <label className="hl-field hl-search">
          <span>Search services</span>
          <div>
            <Icon name="search" size={16} />
            <input
              value={o.search}
              onChange={(e) => o.setSearch(e.target.value)}
              placeholder="Service, owner or observation state"
            />
          </div>
        </label>
        <label className="hl-field">
          <span>Service state</span>
          <select
            aria-label="Service state"
            value={filters.state}
            onChange={(e) => update("state", e.target.value)}
          >
            {[
              "All states",
              "Needs attention",
              "Healthy",
              "Degraded",
              "Unavailable",
              "No telemetry",
            ].map((value) => (
              <option key={value} value={value}>
                {value === "Unavailable" ? "Service unavailable" : value}
              </option>
            ))}
          </select>
        </label>
        <label className="hl-field">
          <span>Sort services</span>
          <select
            aria-label="Sort services"
            value={filters.sort}
            onChange={(e) => update("sort", e.target.value)}
          >
            <option value="attention">Attention first</option>
            <option value="name">Service name</option>
            <option value="oldest">Oldest observation</option>
          </select>
        </label>
      </div>
      <div className="hl-result">
        <span role="status">
          {incidentView ? `Incident observations · ${count}` : `${count} matching services`}
        </span>
        <Button
          onClick={() => {
            o.setSearch("");
            setFilters((p) => ({ ...initialHealthFilters, tab: p.tab, range: p.range }));
          }}
        >
          Reset filters
        </Button>
      </div>
    </>
  );
  return (
    <div ref={root} className="hl-page">
      {o.id ? (
        record ? (
          <ServiceDetail
            key={record.id}
            o={o}
            record={record}
            filters={filters}
            setFilters={setFilters}
          />
        ) : (
          <div className="hl-empty">
            <Icon name="shield" size={28} />
            <h1>Record unavailable in this scope</h1>
            <Button onClick={() => o.go("Health & rollout")}>Back to service health</Button>
          </div>
        )
      ) : (
        <>
          <header className="hl-title" data-portal-reveal>
            <div>
              <h1>Health & rollout</h1>
            </div>
            {!coreActive && (
              <Button onClick={() => setPreview("drill")}>
                <Icon name="play" size={15} />
                Preview incident drill
              </Button>
            )}
          </header>

          <nav className="hl-tabs" aria-label="Health workspace views">
            {["Service health", "Incident observations", "Rollout readiness"].map((tab) => (
              <button
                key={tab}
                aria-current={filters.tab === tab ? "page" : undefined}
                onClick={() => update("tab", tab)}
              >
                {tab}
              </button>
            ))}
          </nav>
          {filters.tab !== "Rollout readiness" && (
            <div className="hl-overview-controls">
              <div>
                <State value={attention ? "Degraded" : missing ? "No telemetry" : "Healthy"} />
                <div className="hl-health-actions">
                  <button
                    onClick={() =>
                      setFilters((p) => ({ ...p, tab: "Service health", state: "Needs attention" }))
                    }
                  >
                    <Icon name="activity" size={14} />
                    <span>Needs attention</span>
                    <strong>{attention}</strong>
                  </button>
                  <button
                    onClick={() =>
                      setFilters((p) => ({ ...p, tab: "Service health", state: "No telemetry" }))
                    }
                  >
                    <Icon name="info" size={14} />
                    <span>Without current telemetry</span>
                    <strong>{missing}</strong>
                  </button>
                </div>
              </div>
              <div>
                <label className="hl-field">
                  <span>Member scope</span>
                  <select
                    aria-label="Member scope"
                    value={o.scope}
                    onChange={(e) => o.changeScope(e.target.value)}
                  >
                    {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                      <option key={value} value={value}>
                        {liveBanks[value]?.name ?? value}
                      </option>
                    ))}
                  </select>
                </label>
                <Range filters={filters} setFilters={setFilters} />
              </div>
            </div>
          )}
          {filters.tab === "Service health" ? (
            <>
              <Stats
                items={[
                  {
                    label: "Throughput",
                    value: healthValue(latest.tps, "TPS"),
                    note: "Latest synthetic decision sample",
                  },
                  {
                    label: "Decision latency · p95",
                    value: healthValue(latest.p95, "ms"),
                    note: `p99 · ${healthValue(latest.p99, "ms")}`,
                  },
                  {
                    label: "Request error rate",
                    value: healthValue(latest.error, "%"),
                    note: "Latest synthetic decision sample",
                    tone: "warning",
                  },
                  {
                    label: "Oldest observed queue lag",
                    value: healthValue(latest.lag, "s"),
                    note: "Within the selected member scope",
                    tone: "warning",
                  },
                ]}
              />
              <div className="hl-charts">
                <Section title="Decision throughput">
                  <div className="hl-chart-legend">
                    <span>
                      <i className="hl-legend-blue" />
                      Throughput · TPS
                    </span>
                  </div>
                  <Chart samples={samples} kind="throughput" />
                </Section>
                <Section title="Decision latency">
                  <div className="hl-chart-legend">
                    <span>
                      <i className="hl-legend-amber" />
                      p95 · ms
                    </span>
                    <span>
                      <i className="hl-legend-red hl-legend-dashed" />
                      p99 · ms
                    </span>
                  </div>
                  <Chart samples={samples} kind="latency" />
                </Section>
              </div>
              <SampleTable samples={samples} />
              <Section title="Service observations" className="hl-records">
                {filterPanel(matches.length)}
                <DataTable
                  compactAt="wide"
                  empty="No matching services"
                  caption="Service observations"
                  columns={[
                    { label: "Service / scope", width: 24 },
                    { label: "Observed state", width: 18 },
                    { label: "Response p95", width: 12, right: true },
                    { label: "Queue lag", width: 12, right: true },
                    { label: "Last observed", width: 20 },
                    { label: "Owner", width: 14 },
                  ]}
                  rows={matches.map((service) => ({
                    id: service.id,
                    cells: [
                      <div className="hl-record">
                        {link(service)}
                        <small>{liveBanks[service.member]?.name ?? service.member}</small>
                      </div>,
                      <State value={service.state} />,
                      <strong className="hl-value">{healthValue(service.latest.p95, "ms")}</strong>,
                      <strong className="hl-value">{healthValue(service.latest.lag, "s")}</strong>,
                      <div className="hl-record">
                        <time className="hl-time">{service.observed} ICT</time>
                        <small>
                          <span>Sample age</span> {healthAge(service.observed)}
                        </small>
                      </div>,
                      service.owner,
                    ],
                  }))}
                />
              </Section>
            </>
          ) : filters.tab === "Incident observations" ? (
            <Section title="Incident observations" className="hl-records">
              {filterPanel(incidents.length, true)}
              <DataTable
                compactAt="wide"
                caption="Stored service observations; not incident tickets."
                empty="No incident observations in this view"
                columns={[
                  { label: "Service / scope", width: 24 },
                  { label: "Observed state", width: 18 },
                  { label: "Observed event", width: 30 },
                  { label: "Time · ICT", width: 14 },
                  { label: "Owner", width: 14 },
                ]}
                rows={incidents.map(({ service, event }) => ({
                  id: `${service.id}:${event.time}`,
                  cells: [
                    <div className="hl-record">
                      {link(service, `${service.id}:${event.time}`)}
                      <small>{liveBanks[service.member]?.name ?? service.member}</small>
                    </div>,
                    <State value={event.state} />,
                    <span className="hl-event">{event.text}</span>,
                    <time className="hl-time">{event.time} ICT</time>,
                    service.owner,
                  ],
                }))}
              />
            </Section>
          ) : (
            <>
              <div className="hl-detail-grid">
                <Section
                  title="Activation checklist"

                  action={<span className="hl-tag">Not ready</span>}
                >
                  <ol className="hl-checks">
                    {rolloutChecks.map((check, i) => (
                      <li key={check.title}>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <h3>{check.title}</h3>
                          <p>{check.text}</p>
                        </div>
                        <span className="hl-tag">{check.state}</span>
                      </li>
                    ))}
                  </ol>
                </Section>
                <aside className="hl-stack">
                  <Section title="Candidate context">
                    <div className="hl-body">
                      <Facts
                        items={[
                          ["Illustrative candidate", "gw-demo-0.9.0"],
                          ["Observation mode", "SHADOW"],
                          ["Approved production scope", "None"],
                          ["Approval reference", "Not supplied"],
                          ["Expiry", "Not supplied"],
                          ["Activation", "Unavailable"],
                        ]}
                      />
                      <Button onClick={() => setPreview("readiness")}>
                        <Icon name="eye" size={15} />
                        Preview readiness review
                      </Button>
                      {canSee(o.person, "Approvals") && o.link("Review approvals", "Approvals")}
                    </div>
                  </Section>
                </aside>
              </div>
            </>
          )}
        </>
      )}
      {preview && (
        <Dialog
          title={preview === "drill" ? "Preview incident drill" : "Preview readiness review"}
          close={() => setPreview(null)}
        >
          <form
            className="hl-preview"
            onSubmit={(e) => {
              e.preventDefault();
              previewDone();
            }}
          >
            {preview === "drill" ? (
              <>
                <label className="hl-field">
                  <span>Scenario</span>
                  <select value={drill.name} onChange={(e) => setScenario(e.target.value)}>
                    {drills.map((item) => (
                      <option key={item.name}>{item.name}</option>
                    ))}
                  </select>
                </label>

                <Facts
                  items={[
                    ["Member scope", o.scope],
                    ["Service", drillService.name],
                    ["Observed state", <State value={drillService.state} />],
                    ["Source", "Stored synthetic telemetry"],
                    ["Service changes", "None"],
                  ]}
                />
                <p>{drillService.next}</p>
              </>
            ) : (
              <>
                <Facts
                  items={[
                    ["Illustrative candidate", "gw-demo-0.9.0"],
                    ["Readiness", "Not ready"],
                    ["Approved production scope", "None"],
                  ]}
                />
              </>
            )}

            <div className="hl-preview-actions">
              <Button onClick={() => setPreview(null)}>Cancel</Button>
              <Button type="submit" primary>
                Complete preview
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
