import { lazy, Suspense, useState, type Dispatch, type SetStateAction } from "react";
import { Skeleton } from "./animation";
import BankLogo, { liveBanks } from "./bank-logo";
import {
  bankIcon,
  bankName,
  bankRank,
  bankReversals,
  bankSampleAge,
  bankSamples,
  bankTone,
  bankValue,
  bankWindow,
  currentBankTps,
  initialBankFilters,
  permittedBanks,
  sampleSuccessRate,
  type BankConnection,
  type BankFilters,
  type MonitoredBank,
} from "./member-bank-data";
import "./member-banks.css";
import type { Ops } from "./operations";
import { Button, DataTable, Facts, field, Icon } from "./portal-ui";
import { reversalTime } from "./reversal-data";
import {
  ReviewEmpty as Empty,
  ReviewHeader as Header,
  ReviewSearch as Search,
  ReviewSection as Section,
  ReviewStats as Stats,
  ReviewTabs as Tabs,
  ReviewTimeline as Timeline,
  useReviewNavigation,
} from "./review-ui";
const MemberBankChart = lazy(() => import("./member-bank-chart"));
function Connection({ value }: { value: BankConnection }) {
  return (
    <span className={`bm-connection bm-tone-${bankTone(value)}`}>
      <Icon name={bankIcon(value)} size={15} />
      <span>{value}</span>
    </span>
  );
}
function Range({
  filters,
  setFilters,
}: {
  filters: BankFilters;
  setFilters: Dispatch<SetStateAction<BankFilters>>;
}) {
  return (
    <label className="rv-field">
      <span>Observation range</span>
      <select
        className={field}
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
function Samples({ banks, range }: { banks: MonitoredBank[]; range: string }) {
  return (
    <details className="bm-samples">
      <summary>View bank sample data</summary>

      <div className="bm-sample-scroll">
        <table>
          <caption className="sr-only">Exact synthetic bank observations</caption>
          <thead>
            <tr>
              {[
                "Bank",
                "Time · ICT",
                "TPS",
                "Succeeded",
                "Failed",
                "Pending",
                "Unknown",
                "Success rate",
              ].map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {banks.flatMap((bank) =>
              bankSamples(bank, range).map((sample) => (
                <tr key={`${bank.id}:${sample.time}`}>
                  {[
                    bankName(bank),
                    sample.time,
                    bankValue(sample.tps),
                    bankValue(sample.success),
                    bankValue(sample.failed),
                    bankValue(sample.pending),
                    bankValue(sample.unknown),
                    bankValue(sampleSuccessRate(sample), "%"),
                  ].map((value, i) => (
                    <td key={i}>{value}</td>
                  ))}
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </details>
  );
}
function Charts({ banks, range }: { banks: MonitoredBank[]; range: string }) {
  return banks.length ? (
    <>
      <div className="bm-charts">
        {(["tps", "success"] as const).map((kind) => (
          <Section key={kind} title={kind === "tps" ? "Throughput (TPS)" : "Success rate (%)"}>
            <div className="bm-legend">
              {banks.map((bank) => (
                <span key={bank.id}>
                  <i className={`bm-line-${bank.id}`} />
                  {bankName(bank)}
                </span>
              ))}
            </div>
            <Suspense fallback={<Skeleton className="bm-chart" />}>
              <MemberBankChart banks={banks} range={range} kind={kind} />
            </Suspense>
          </Section>
        ))}
      </div>
      <Samples banks={banks} range={range} />
    </>
  ) : null;
}
function Detail({
  o,
  bank,
  filters,
  setFilters,
  onOpenReversal,
}: {
  o: Ops;
  bank: MonitoredBank;
  filters: BankFilters;
  setFilters: Dispatch<SetStateAction<BankFilters>>;
  onOpenReversal: (id: string, bank: string) => void;
}) {
  const [tab, setTab] = useState("Overview"),
    metrics = bankWindow(bank, filters.range),
    reversals = bankReversals(o.person, bank);
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Member Bank Monitoring")}>
        <Icon name="left" size={16} />
        Back to member banks
      </Button>
      <div className="bm-detail-header" data-portal-reveal>
        <span className="bm-logo" aria-hidden="true">
          <BankLogo bank={bank.id} />
        </span>
        <Header
          title={bankName(bank)}

          action={<Connection value={bank.connection} />}
        />
      </div>

      <Stats
        items={[
          {
            label: "Latest TPS",
            value: bankValue(currentBankTps(bank)),
            note: "Current synthetic rate sample",
          },
          {
            label: "Known-outcome success rate",
            value: bankValue(metrics.rate, "%"),
            note: filters.range,
          },
          {
            label: "Pending requests",
            value: bankValue(metrics.pending),
            note: "Selected observation window",
          },
          {
            label: "Open reversal follow-ups",
            value: reversals.length,
            note: "Separate reversal snapshot",
          },
        ]}
      />
      <div className="rv-toolbar">
        <Tabs
          label="Bank detail views"
          values={["Overview", "Connection timeline", "Source evidence"]}
          value={tab}
          onChange={setTab}
        />
        <Range filters={filters} setFilters={setFilters} />
      </div>
      {tab === "Overview" && (
        <>
          <Charts banks={[bank]} range={filters.range} />
          <div className="rv-detail-grid">
            <Section title="Reversal follow-ups">
              {reversals.length ? (
                <DataTable
                  columns={["Reference / reversal", "Reversal status", "Updated"]}
                  rows={reversals.map((r) => ({
                    id: r.id,
                    cells: [
                      <div className="rv-record">
                        <button
                          className="rv-reference"
                          onClick={() => onOpenReversal(r.id, bank.id)}
                        >
                          {r.reference}
                          <Icon name="arrow" size={13} />
                        </button>
                        <small>{r.id}</small>
                      </div>,
                      r.state,
                      <time className="rv-date">{reversalTime(r.updated)}</time>,
                    ],
                  }))}
                />
              ) : (
                <div className="rv-body">
                  <p>No open reversal fixture involves this bank.</p>
                </div>
              )}
            </Section>
            <Section title="Outcome coverage">
              <div className="rv-body">
                <Facts
                  items={[
                    ["Successful outcomes", bankValue(metrics.success)],
                    ["Failed outcomes", bankValue(metrics.failed)],
                    ["Pending requests", bankValue(metrics.pending)],
                    ["Unknown outcomes", bankValue(metrics.unknown)],
                    ["Known final outcomes", bankValue(metrics.known)],
                    ["Total observed requests", bankValue(metrics.total)],
                  ]}
                />
              </div>
            </Section>
          </div>
        </>
      )}
      {tab === "Connection timeline" && (
        <Section title="Connection observation history">
          <Timeline items={bank.history} />
        </Section>
      )}
      {tab === "Source evidence" && (
        <div className="rv-detail-grid">
          <Section title="Connection evidence">
            <div className="rv-body">
              <Facts
                items={[
                  ["Member bank", bankName(bank)],
                  ["Current connection state", <Connection value={bank.connection} />],
                  ["Last telemetry", `${bank.observed} ICT`],
                  ["Last recorded probe", `${bank.lastProbe} ICT`],
                  ["Last known probe result", <Connection value={bank.lastKnown} />],
                  ["Source", "Independent synthetic bank telemetry"],
                  ["Snapshot", "17 Dec 2026 · 10:15 ICT"],
                ]}
              />
            </div>
          </Section>
        </div>
      )}
    </>
  );
}
export default function MemberBanks({
  o,
  filters,
  setFilters,
  onOpenReversal,
}: {
  o: Ops;
  filters: BankFilters;
  setFilters: Dispatch<SetStateAction<BankFilters>>;
  onOpenReversal: (id: string, bank: string) => void;
}) {
  const { root, reference } = useReviewNavigation(o),
    bank = o.person.id === "MB-03" ? (o.core?.active ? "BCEL" : "TEST_A") : filters.bank,
    records = o.core?.active
      ? o.core.monitoredBanks.filter((b) => bank === "All permitted members" || b.id === bank)
      : permittedBanks(o.person, bank),
    record = records.find((r) => r.id === o.id),
    q = o.search.trim().toLowerCase();
  const matches = records
    .filter(
      (r) =>
        (filters.connection === "All states" || r.connection === filters.connection) &&
        [bankName(r), r.id, r.connection].some((value) => value.toLowerCase().includes(q)),
    )
    .sort((a, b) =>
      filters.sort === "name"
        ? bankName(a).localeCompare(bankName(b))
        : filters.sort === "oldest"
          ? a.observed.localeCompare(b.observed)
          : bankRank(a) - bankRank(b),
    );
  const update = (key: keyof BankFilters, value: string) =>
    setFilters((p) => ({ ...p, [key]: value }));
  return (
    <div ref={root} className="rv-page bm-page">
      {o.id ? (
        record ? (
          <Detail
            key={record.id}
            o={o}
            bank={record}
            filters={filters}
            setFilters={setFilters}
            onOpenReversal={onOpenReversal}
          />
        ) : (
          <Empty
            title="Record unavailable in this scope"
            back={() => o.go("Member Bank Monitoring")}
          />
        )
      ) : (
        <>
          <Header
            title="Member Bank Monitoring"

            action={<Range filters={filters} setFilters={setFilters} />}
          />

          <Stats
            items={[
              { label: "Banks in scope", value: records.length },
              {
                label: "Online observations",
                value: records.filter((r) => r.connection === "Online").length,
              },
              {
                label: "Connection needs attention",
                value: records.filter(
                  (r) => r.connection === "Offline" || r.connection === "Degraded",
                ).length,
              },
              {
                label: "Without current telemetry",
                value: records.filter((r) => r.connection === "No telemetry").length,
              },
            ]}
          />
          <Section title="Member bank observations">
            <div className="bm-filters">
              <Search
                o={o}
                label="Search member banks"
                placeholder="Bank name or connection state"
              />
              {o.internal ? (
                <label className="rv-field">
                  <span>Bank filter</span>
                  <select
                    aria-label="Bank filter"
                    className={field}
                    value={bank}
                    onChange={(e) => update("bank", e.target.value)}
                  >
                    <option value="All permitted members">All permitted members</option>
                    {Object.entries(liveBanks).map(([id, info]) => (
                      <option value={id} key={id}>
                        {info.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="bm-own-bank">
                  <span>Your bank</span>
                  <strong>BCEL</strong>
                </div>
              )}
              <label className="rv-field">
                <span>Connection state</span>
                <select
                  aria-label="Connection state"
                  className={field}
                  value={filters.connection}
                  onChange={(e) => update("connection", e.target.value)}
                >
                  {["All states", "Online", "Degraded", "Offline", "No telemetry"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Sort banks</span>
                <select
                  aria-label="Sort banks"
                  className={field}
                  value={filters.sort}
                  onChange={(e) => update("sort", e.target.value)}
                >
                  <option value="attention">Attention first</option>
                  <option value="name">Bank name</option>
                  <option value="oldest">Oldest observation</option>
                </select>
              </label>
            </div>
            <div className="bm-result">
              <span>{matches.length} matching banks</span>
              <Button
                onClick={() => {
                  o.setSearch("");
                  setFilters({ ...initialBankFilters, bank, range: filters.range });
                }}
              >
                Reset table filters
              </Button>
            </div>
            <DataTable
              compactAt="wide"
              columns={[
                "Member bank",
                "Connection state",
                "Latest TPS",
                "Success rate",
                "Pending requests",
                "Open reversals",
                "Last telemetry",
              ]}
              rows={matches.map((r) => {
                const metrics = bankWindow(r, filters.range);
                return {
                  id: r.id,
                  cells: [
                    <div className="bm-bank">
                      <span className="bm-logo" aria-hidden="true">
                        <BankLogo bank={r.id} />
                      </span>
                      {reference(r.id, bankName(r))}
                    </div>,
                    <Connection value={r.connection} />,
                    <strong className="bm-value">{bankValue(currentBankTps(r))}</strong>,
                    <div className="rv-record">
                      <strong className="bm-value">{bankValue(metrics.rate, "%")}</strong>
                    </div>,
                    bankValue(metrics.pending),
                    bankReversals(o.person, r).length,
                    <div className="rv-record">
                      <time className="rv-date">{r.observed} ICT</time>
                      <small>
                        <span>Sample age</span>
                        <span> {bankSampleAge(r.observed)}</span>
                      </small>
                    </div>,
                  ],
                };
              })}
            />
          </Section>
          <Charts banks={matches} range={filters.range} />
        </>
      )}
    </div>
  );
}
