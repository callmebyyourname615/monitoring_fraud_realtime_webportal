import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import BankLogo, { liveBanks } from "./bank-logo";
import type { Ops } from "./operations";
import { Button, DataTable, Facts, Icon, field, fmt, lak } from "./portal-ui";
import {
  initialReversalFilters,
  permittedReversals,
  reversalAge,
  reversalDirection,
  reversalIcon,
  reversalMatch,
  reversalOpen,
  reversalRank,
  reversalStates,
  reversalTime,
  reversalTone,
  type ReversalFilters,
  type ReversalRecord,
} from "./reversal-data";
import "./reversals.css";
import {
  ReviewEmpty as Empty,
  ReviewHeader as Header,
  ReviewPreview as Preview,
  ReviewSearch as Search,
  ReviewSection as Section,
  ReviewStats as Stats,
  ReviewTabs as Tabs,
  ReviewTimeline as Timeline,
  useReviewNavigation,
} from "./review-ui";
function State({ value }: { value: string }) {
  return (
    <span className={`rs-state rs-tone-${reversalTone(value)}`}>
      <Icon name={reversalIcon(value)} size={15} />
      <span>{value}</span>
    </span>
  );
}
function Route({ r }: { r: ReversalRecord }) {
  return (
    <span className="rs-banks">
      <BankLogo bank={r.from} />
      <Icon name="arrow" size={14} />
      <BankLogo bank={r.to} />
    </span>
  );
}
function Flag({ value }: { value: 0 | 1 }) {
  return <span className={`rs-flag${value === 1 ? " rs-flag-one" : ""}`}>{value}</span>;
}
function Detail({
  o,
  r,
  bank,
  follow,
}: {
  o: Ops;
  r: ReversalRecord;
  bank: string;
  follow: () => void;
}) {
  const [tab, setTab] = useState("Overview");
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Reversal Monitoring")}>
        <Icon name="left" size={16} />
        Back to reversals
      </Button>
      <Header
        title={r.id}

        action={<State value={r.state} />}
      />
      <div className="rs-detail-route" data-portal-reveal>
        <Route r={r} />
        <div>
          <strong>{r.reference}</strong>
          <small>
            {r.requestId}
            <span> · </span>
            <span>{reversalDirection(r, bank)}</span>
          </small>
        </div>
        <div className="rs-detail-amount">
          <span>Original amount</span>
          <strong>{lak(r.amount)}</strong>
        </div>
      </div>

      <Tabs
        label="Reversal detail views"
        values={["Overview", "Timeline", "Original evidence"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Overview" && (
        <div className="rv-detail-grid">
          <div className="rv-stack">
            <Section title="Reversal evidence">
              <div className="rv-body">
                <Facts
                  items={[
                    ["Reversal status", <State value={r.state} />],
                    ["Should revert", <Flag value={r.shouldRevert} />],
                    ["Reversal reference", r.reversalReference ?? "Not supplied"],
                    [
                      "Confirmed returned amount",
                      r.confirmedAmount === null ? "Not confirmed" : lak(r.confirmedAmount),
                    ],
                    ["Confirmed at", reversalTime(r.confirmedAt)],
                    ["Last updated", reversalTime(r.updated)],
                    ["Waiting age", reversalAge(r) === null ? "Closed" : `${reversalAge(r)} min`],
                  ]}
                />
              </div>
            </Section>
            <Section title="Original payment">
              <div className="rv-body">
                <Facts
                  items={[
                    ["Original request", r.requestId],
                    ["Original reference", r.reference],
                    ["Original amount", lak(r.amount)],
                    ["Original Core outcome", <State value={r.core} />],
                    [
                      "Original dispatch",
                      r.dispatch === "NOT_FORWARDED" ? "Not forwarded" : r.dispatch,
                    ],
                    [
                      "Observed original debit",
                      r.debitAmount === null ? "Not confirmed" : lak(r.debitAmount),
                    ],
                  ]}
                />
              </div>
            </Section>
          </div>
          <aside className="rv-stack">
            <Section title="Source and freshness">
              <div className="rv-body">
                <Facts
                  items={[
                    ["Source", "Independent synthetic fixture"],
                    ["Snapshot", "17 Dec 2026 · 10:15 ICT"],
                    ["Bank filter", bank === "All permitted members" ? bank : (liveBanks[bank]?.name ?? bank)],
                    ["Source flag", "Illustrative 0 / 1 values"],
                  ]}
                />
              </div>
            </Section>
            {o.internal && (
              <Section title="Internal follow-up">
                <div className="rv-body">
                  <Facts items={[["Coordination owner", r.owner]]} />
                  <p>{r.internalNote}</p>
                  {reversalOpen(r) && (
                    <Button onClick={follow}>
                      <Icon name="eye" size={15} />
                      Preview follow-up note
                    </Button>
                  )}
                </div>
              </Section>
            )}
          </aside>
        </div>
      )}
      {tab === "Timeline" && (
        <Section title="Request-to-reversal timeline">
          <Timeline
            items={r.events.map((e) => ({
              at: reversalTime(e.at),
              title: e.title,
              text: e.text,
              actor: e.actor,
            }))}
          />
        </Section>
      )}
      {tab === "Original evidence" && (
        <Section title="Immutable original evidence">
          <div className="rv-body">
            <Facts
              items={[
                ["Original request", r.requestId],
                ["Original reference", r.reference],
                ["Received", reversalTime(r.originalAt)],
                ["Sending bank", liveBanks[r.from]?.name ?? r.from],
                ["Receiving bank", liveBanks[r.to]?.name ?? r.to],
                ["Original amount", lak(r.amount)],
                ["Gateway action", r.gateway],
                ["Core outcome", r.core],
                ["Dispatch", r.dispatch === "NOT_FORWARDED" ? "Not forwarded" : r.dispatch],
                [
                  "Observed original debit",
                  r.debitAmount === null ? "Not confirmed" : lak(r.debitAmount),
                ],
              ]}
            />
          </div>
        </Section>
      )}
    </>
  );
}
export default function Reversals({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: ReversalFilters;
  setFilters: Dispatch<SetStateAction<ReversalFilters>>;
}) {
  const { root, reference } = useReviewNavigation(o),
    [preview, setPreview] = useState(false);
  const bank = o.person.id === "MB-03" ? (o.core?.active ? "BCEL" : "TEST_A") : filters.bank,
    records = o.core?.active
      ? o.core.reversals.filter(
          (r) => bank === "All permitted members" || r.from === bank || r.to === bank,
        )
      : permittedReversals(o.person, bank),
    record = records.find((r) => r.id === o.id),
    q = o.search.trim().toLowerCase();
  const matches = records
    .filter(
      (r) =>
        (filters.state === "All states" ||
          (filters.state === "Needs follow-up" && reversalOpen(r)) ||
          r.state === filters.state) &&
        (filters.flag === "All flags" || String(r.shouldRevert) === filters.flag) &&
        (bank === "All permitted members" ||
          filters.direction === "All directions" ||
          reversalDirection(r, bank) === filters.direction) &&
        reversalMatch(r, q),
    )
    .sort((a, b) =>
      filters.sort === "updated"
        ? b.updated.localeCompare(a.updated)
        : filters.sort === "oldest"
          ? (reversalAge(b) ?? -1) - (reversalAge(a) ?? -1)
          : reversalRank(a) - reversalRank(b) || b.updated.localeCompare(a.updated),
    );
  const open = records.filter(reversalOpen),
    completed = records.filter((r) => r.state === "Completed"),
    confirmed = completed.reduce((sum, r) => sum + (r.confirmedAmount ?? 0), 0),
    oldest = open.length ? Math.max(...open.map((r) => reversalAge(r) ?? 0)) : null;
  const update = (key: keyof ReversalFilters, value: string) =>
    setFilters((p) => ({ ...p, [key]: value }));
  useEffect(() => setPreview(false), [o.id, bank, o.person.id, o.person.role]);
  return (
    <div className="rv-page rs-page" ref={root}>
      {o.id ? (
        record ? (
          <Detail
            key={record.id}
            o={o}
            r={record}
            bank={bank}
            follow={() => {
              if (o.internal) setPreview(true);
            }}
          />
        ) : (
          <Empty
            title="Record unavailable in this scope"
            back={() => o.go("Reversal Monitoring")}
          />
        )
      ) : (
        <>
          <Header title="Reversal Monitoring" />

          <Stats
            items={[
              {
                label: "Needs follow-up",
                value: open.length,
                note: "Pending, processing, failed or unknown",
              },
              {
                label: "Completed reversals",
                value: completed.length,
                note: "Confirmed source observations",
              },
              {
                label: "Confirmed returned · LAK",
                value: fmt(confirmed),
                note: "Completed observations only",
              },
              {
                label: "Oldest open item",
                value: oldest === null ? "None" : `${oldest} min`,
                note: "At the fixed demo snapshot",
              },
            ]}
          />

          <Section title="Reversal queue">
            <div className="rs-filters">
              <Search o={o} label="Search reversals" placeholder="Reference, reversal ID or bank" />
              {o.internal ? (
                <label className="rv-field">
                  <span>Bank filter</span>
                  <select
                    aria-label="Bank filter"
                    className={field}
                    value={bank}
                    onChange={(e) =>
                      setFilters((p) => ({
                        ...p,
                        bank: e.target.value,
                        direction: "All directions",
                      }))
                    }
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
                <div className="rs-own-bank">
                  <span>Your bank</span>
                  <BankLogo bank="TEST_A" />
                </div>
              )}
              <label className="rv-field">
                <span>Reversal status</span>
                <select
                  aria-label="Reversal status"
                  className={field}
                  value={filters.state}
                  onChange={(e) => update("state", e.target.value)}
                >
                  {["All states", "Needs follow-up", ...reversalStates].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Should revert</span>
                <select
                  aria-label="Should revert"
                  className={field}
                  value={filters.flag}
                  onChange={(e) => update("flag", e.target.value)}
                >
                  {["All flags", "0", "1"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="rs-result">
              <span>{matches.length} matching reversal observations</span>
              <div>
                {bank !== "All permitted members" && (
                  <label className="rv-field">
                    <span className="sr-only">Direction</span>
                    <select
                      aria-label="Direction"
                      className={field}
                      value={filters.direction}
                      onChange={(e) => update("direction", e.target.value)}
                    >
                      {["All directions", "Incoming", "Outgoing"].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="rv-field">
                  <span className="sr-only">Sort reversals</span>
                  <select
                    aria-label="Sort reversals"
                    className={field}
                    value={filters.sort}
                    onChange={(e) => update("sort", e.target.value)}
                  >
                    <option value="attention">Attention first</option>
                    <option value="updated">Recently updated</option>
                    <option value="oldest">Longest waiting</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    o.setSearch("");
                    setFilters({ ...initialReversalFilters, bank });
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </div>
            <DataTable
              compactAt="wide"
              columns={[
                "Transaction / reversal",
                "Bank route",
                { label: "Original amount · LAK", right: true },
                "Original Core outcome",
                "Should revert",
                "Reversal status",
                "Updated / waiting",
              ]}
              rows={matches.map((r) => ({
                id: r.id,
                cells: [
                  <div className="rv-record">
                    {reference(r.id, r.reference)}
                    <small>{r.id}</small>
                  </div>,
                  <Route r={r} />,
                  <span className="rs-amount">{fmt(r.amount)}</span>,
                  <State value={r.core} />,
                  <Flag value={r.shouldRevert} />,
                  <State value={r.state} />,
                  <div className="rv-record">
                    <time className="rv-date">{reversalTime(r.updated)}</time>
                    <small>{reversalAge(r) === null ? "Closed" : `${reversalAge(r)} min`}</small>
                  </div>,
                ],
              }))}
            />
          </Section>
        </>
      )}
      {preview && record && o.internal && reversalOpen(record) && (
        <Preview
          title="Preview follow-up note"
          notice="Mock preview only. No reversal or payment will be submitted."
          close={() => setPreview(false)}
          complete={() => {
            if (!o.internal) return;
            setPreview(false);
            o.announce(
              "Mock follow-up only. No reversal, payment, note or audit record was changed.",
              "info",
            );
          }}
        >
          <Facts
            items={[
              ["Reversal", record.id],
              ["Original reference", record.reference],
              ["Reversal status", record.state],
              ["Bank route", `${liveBanks[record.from]?.name ?? record.from} → ${liveBanks[record.to]?.name ?? record.to}`],
            ]}
          />
        </Preview>
      )}
    </div>
  );
}
