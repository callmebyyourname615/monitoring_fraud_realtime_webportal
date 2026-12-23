import { useEffect, useState } from "react";
import { Skeleton } from "./animation";
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Facts,
  Icon,
  Metrics,
  PageTitle,
  Panel,
  Tabs,
  field,
  fmt,
  lak,
  linkStyle,
} from "./portal-ui";
import fixture from "./replay.synthetic.json";

const decisions = ["ALLOW", "MONITOR", "BLOCK"] as const;
export type ReplayRow = Omit<(typeof fixture.rows)[number], "action"> & {
  action: (typeof decisions)[number];
};
export function parseReplay(value: unknown): ReplayRow[] | null {
  const batch = value as { mode?: string; rows?: unknown[] } | null;
  if (batch?.mode !== "SYNTHETIC" || !Array.isArray(batch.rows)) return null;
  const ids = new Set<string>();
  for (const entry of batch.rows) {
    const r = entry as ReplayRow | null;
    if (
      !r ||
      !["reference", "time", "sender", "receiver"].every(
        (k) => typeof r[k as keyof ReplayRow] === "string" && r[k as keyof ReplayRow],
      ) ||
      !Number.isFinite(Date.parse(r.time)) ||
      !decisions.includes(r.action) ||
      ids.has(r.reference) ||
      !["amountLak", "medianLak", "attempts5m", "amountPoints", "frequencyPoints", "score"].every(
        (k) => Number.isFinite(r[k as keyof ReplayRow]) && Number(r[k as keyof ReplayRow]) >= 0,
      ) ||
      r.score > 100
    )
      return null;
    ids.add(r.reference);
  }
  return [...(batch.rows as ReplayRow[])].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
}
const source = parseReplay(fixture);
export const replaySource = source ?? [];
const time = (r: ReplayRow) => r.time.slice(11, 19);
const tones = ["text-allow bg-allow/10", "text-monitor bg-monitor/10", "text-block bg-block/10"];
const bars = ["bg-allow", "bg-monitor", "bg-block"];
const captions = ["Allow", "Monitor", "Block"];
const icons = ["check", "eye", "ban"];

export default function Replay({
  search,
  setSearch,
}: {
  search: string;
  setSearch: (x: string) => void;
}) {
  const [limit, setLimit] = useState(replaySource.length);
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState("All decisions");
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<ReplayRow | null>(null);
  const [scenario, setScenario] = useState("Full batch");
  const [loading, setLoading] = useState(false);
  const [controls, setControls] = useState(false);
  const batch = scenario === "Full batch" ? replaySource : [];
  useEffect(() => {
    if (!playing || limit >= batch.length) return;
    const id = window.setTimeout(() => {
      setLimit(limit + 1);
      if (limit + 1 >= batch.length) setPlaying(false);
    }, 160);
    return () => window.clearTimeout(id);
  }, [playing, limit, batch.length]);
  useEffect(() => {
    if (!loading) return;
    const id = window.setTimeout(() => setLoading(false), 300);
    return () => window.clearTimeout(id);
  }, [loading]);
  useEffect(() => {
    setPage(0);
  }, [search]);
  const changeTab = (value: string) => {
    setTab(value);
    setPage(0);
  };
  const clear = () => {
    setSearch("");
    changeTab("All decisions");
  };
  const seen = batch.slice(0, limit);
  const counts = decisions.map((action) => seen.filter((r) => r.action === action).length);
  const total = seen.reduce((sum, r) => sum + r.amountLak, 0);
  const q = search.trim().toLowerCase();
  const filtered = [...seen]
    .reverse()
    .filter(
      (r) =>
        (tab === "All decisions" || r.action === tab.toUpperCase()) &&
        [r.reference, r.sender, r.receiver].some((v) => v.toLowerCase().includes(q)),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const current = Math.min(page, pages - 1);
  const invalid = !source || scenario === "Invalid payload";
  const failed = scenario === "Gateway unavailable";
  const available = !invalid && !failed && !loading;
  return (
    <div className="grid gap-[var(--layout-grid-gap)]">
      <PageTitle
        title="Transaction monitor"
        action={
          <Button
            primary
            disabled={!available || !batch.length}
            onClick={() => {
              if (playing) {
                setLimit(batch.length);
                setPlaying(false);
              } else {
                setPage(0);
                setLimit(1);
                setPlaying(batch.length > 1);
              }
            }}
          >
            <Icon name={playing ? "stop" : "play"} size={17} />
            {playing ? "End replay" : "Replay batch"}
          </Button>
        }
      />

      {available && (
        <>
          <Metrics
            items={[
              {
                label: "Total transactions",
                value: fmt(seen.length),
                icon: "activity",
                note: playing ? `${seen.length} of ${batch.length} replayed` : "Records in batch",
                action: () => {
                  setSearch("");
                  changeTab("All decisions");
                },
              },
              ...captions.map((label, i) => ({
                label,
                value: fmt(counts[i]),
                note: `${seen.length ? ((counts[i] / seen.length) * 100).toFixed(1) : "0.0"}% of batch`,
                icon: icons[i],
                tone: tones[i],
                action: () => {
                  setSearch("");
                  changeTab(label);
                },
              })),
            ]}
          />
          <Panel>
            <div className="px-4 py-3.5 sm:px-5">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
                <div>
                  <h2 className="text-section font-bold">Decision distribution</h2>
                </div>
                <div className="sm:text-right">
                  <span className="text-label text-sub">Total attempted value</span>
                  <p className="text-section font-black">{lak(total)}</p>
                </div>
              </div>
              <div
                className="mt-3 flex h-2.5 gap-1 overflow-hidden rounded-full bg-line"
                role="img"
                aria-label={captions.map((x, i) => `${x}: ${counts[i]}`).join(", ")}
              >
                {counts.map(
                  (n, i) =>
                    n > 0 && (
                      <span
                        key={i}
                        className={`${bars[i]} min-w-0 rounded-[3px]`}
                        style={{ flexGrow: n, flexBasis: 0 }}
                      />
                    ),
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-label text-sub">
                {captions.map((x, i) => (
                  <span key={x} className="inline-flex items-center gap-2">
                    <span className={`size-2 rounded-full ${bars[i]}`} />
                    {x} <strong className="text-ink">{counts[i]}</strong>
                  </span>
                ))}
              </div>
            </div>
          </Panel>
        </>
      )}
      <Panel>
        <div className="px-4 pt-3.5 pb-2 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div>
              <h2 className="text-section font-bold">Transactions</h2>
            </div>
            <Badge value={available ? `${filtered.length} results` : "Replay status"} />
          </div>
          {available && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <Tabs values={["All decisions", ...captions]} value={tab} onChange={changeTab} />
              <label className="relative w-full min-[650px]:w-64">
                <Icon
                  name="search"
                  size={16}
                  className="pointer-events-none absolute top-3.5 left-3 text-sub"
                />
                <input
                  className={`${field} pl-9`}
                  placeholder="Search replay records"
                  aria-label="Search replay records"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
          )}
        </div>
        {loading ? (
          <div role="status" aria-busy="true" className="space-y-3 p-5">
            <p>Loading replay batch…</p>
            {[1, 2, 3].map((x) => (
              <Skeleton key={x} className="h-10 rounded-control" />
            ))}
          </div>
        ) : failed || invalid ? (
          <div className="grid justify-items-center gap-3 p-8 text-center">
            <Icon name="info" className="text-monitor" />
            <strong>{failed ? "Replay gateway unavailable" : "Invalid replay payload"}</strong>
            <Button onClick={() => setLoading(true)}>Retry read-only batch</Button>
            <Button
              onClick={() => {
                setScenario("Full batch");
                setLimit(replaySource.length);
              }}
            >
              Restore attached batch
            </Button>
          </div>
        ) : (
          <>
            <DataTable
              columns={[
                "Reference",
                "Time (ICT)",
                "Sender",
                "Receiver",
                { label: "Amount", right: true },
                { label: "Score", right: true },
                "Decision",
              ]}
              rows={filtered.slice(current * 8, current * 8 + 8).map((r) => ({
                id: r.reference,
                cells: [
                  <button className={linkStyle} onClick={() => setDetail(r)}>
                    {r.reference}
                  </button>,
                  <span className="text-sub">{time(r)}</span>,
                  r.sender,
                  r.receiver,
                  <span className="font-bold">
                    {fmt(r.amountLak)} <span className="font-normal text-sub">LAK</span>
                  </span>,
                  <span className="font-bold">{r.score}</span>,
                  <Badge value={r.action} />,
                ],
              }))}
              empty={
                batch.length
                  ? "No matching transactions."
                  : "The selected replay batch has no records."
              }
            />
            {!filtered.length && batch.length > 0 && (
              <div className="pb-4 text-center">
                <Button onClick={clear}>Clear filters</Button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-label text-sub sm:px-5">
              <span>
                {filtered.length
                  ? `Showing ${current * 8 + 1}–${Math.min((current + 1) * 8, filtered.length)} of ${filtered.length}`
                  : "Showing 0 results"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  aria-label="Previous page"
                  disabled={current === 0}
                  onClick={() => setPage(current - 1)}
                  className="px-2.5"
                >
                  <Icon name="left" size={16} />
                </Button>
                <span>
                  Page {current + 1} of {pages}
                </span>
                <Button
                  aria-label="Next page"
                  disabled={current >= pages - 1}
                  onClick={() => setPage(current + 1)}
                  className="px-2.5"
                >
                  <Icon name="right" size={16} />
                </Button>
              </div>
            </div>
          </>
        )}
      </Panel>
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-label text-sub">
        <button className={`${linkStyle} text-sub`} onClick={() => setControls(true)}>
          Replay test states
        </button>
      </div>
      {controls && (
        <Dialog title="Replay test states" close={() => setControls(false)}>
          <div className="grid gap-2">
            {["Full batch", "Empty batch", "Invalid payload", "Gateway unavailable"].map((x) => (
              <Button
                key={x}
                onClick={() => {
                  setScenario(x);
                  setControls(false);
                  setPlaying(false);
                  setPage(0);
                  setLimit(replaySource.length);
                  setLoading(true);
                }}
              >
                {x}
              </Button>
            ))}
          </div>
        </Dialog>
      )}
      {detail && (
        <Dialog title="Simulated decision" close={() => setDetail(null)}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <strong className="text-title">{detail.reference}</strong>
            <Badge value={detail.action} />
          </div>
          <Facts
            items={[
              ["Date and time", `17 Dec 2026 · ${time(detail)} ICT`],
              ["Route", `${detail.sender} → ${detail.receiver}`],
              ["Amount", lak(detail.amountLak)],
              ["Sender median", lak(detail.medianLak)],
              [
                "Amount / median",
                detail.medianLak
                  ? `${(detail.amountLak / detail.medianLak).toFixed(2)}×`
                  : "Unavailable",
              ],
              ["Attempts in five minutes", detail.attempts5m],
              ["Amount points", detail.amountPoints],
              ["Frequency points", detail.frequencyPoints],
              [
                "Risk score",
                `${detail.amountPoints} + ${detail.frequencyPoints} = ${detail.score}`,
              ],
            ]}
          />
          <Button className="mt-4 w-full" onClick={() => setDetail(null)}>
            Close
          </Button>
        </Dialog>
      )}
    </div>
  );
}
