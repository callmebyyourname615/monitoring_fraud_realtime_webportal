import { createRef, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AnimatedBeam } from "@/components/ui/honest-animated-beam";
import BankLogo from "./bank-logo";
import { createCorePortalClient } from "./core-adapter/client";
import { mapCoreStreamToRequests, mapShadowAlertToRequest } from "./core-adapter/mappers";
import type { Request } from "./demo-data";
import type { Ops } from "./operations";
import { Button, DataTable, Icon, lak } from "./portal-ui";
import { ReviewHeader as Header, ReviewSection as Section, ReviewStats as Stats } from "./review-ui";
import "./monitors-member.css";

type MemberHealth = "normal" | "high" | "warn";

type MemberStat = {
  code: string;
  outgoing: number;
  outgoingLak: number;
  incoming: number;
  incomingLak: number;
  totalTx: number;
  valueLak: number;
  success: number;
  failed: number;
  known: number;
  latencies: number[];
  alerts: number;
  health: MemberHealth;
};

type CorridorStat = {
  key: string;
  from: string;
  to: string;
  requests: number;
  valueLak: number;
  success: number;
  known: number;
  latencies: number[];
  alerts: number;
};

type ShadowRuntimeStats = {
  evaluatedTotal: number;
  openAlerts: number;
  lastObservedAt: string;
};

const MAX_SIDE_SLOTS = 32;
const MAX_BUFFER = 1000;

const HEALTH_COLOR: Record<MemberHealth, { start: string; stop: string }> = {
  normal: { start: "#22c55e", stop: "rgba(34, 197, 94, 0.08)" },
  high: { start: "#38bdf8", stop: "rgba(56, 189, 248, 0.08)" },
  warn: { start: "#f59e0b", stop: "rgba(245, 158, 11, 0.1)" },
};

function mergeById(incoming: Request[], prev: Request[]): Request[] {
  const byId = new Map<string, Request>();
  const order: string[] = [];
  for (const r of incoming) {
    if (!r.id || byId.has(r.id)) continue;
    byId.set(r.id, r);
    order.push(r.id);
  }
  for (const r of prev) {
    if (!r.id || byId.has(r.id)) continue;
    byId.set(r.id, r);
    order.push(r.id);
  }
  return order.slice(0, MAX_BUFFER).map((id) => byId.get(id)!);
}

function avgMs(values: number[]): string {
  if (!values.length) return "—";
  const sum = values.reduce((a, b) => a + b, 0);
  return `${Math.round(sum / values.length)} ms`;
}

function p95Ms(values: number[]): string {
  if (!values.length) return "—";
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  return `${Math.round(sorted[idx])} ms`;
}

function pct(success: number, known: number): string {
  return known > 0 ? `${((success / known) * 100).toFixed(1)}%` : "—";
}

export default function MonitorsMember({ o }: { o: Ops }) {
  const coreActive = Boolean(o.core?.active);
  const client = useMemo(() => createCorePortalClient("/api/portal/v1"), []);
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [healthFilter, setHealthFilter] = useState<"all" | MemberHealth>("all");
  const [pinnedCodes, setPinnedCodes] = useState<string[]>([]);
  const [liveRows, setLiveRows] = useState<Request[]>(() =>
    coreActive ? [...(o.core?.transactions ?? [])] : [],
  );
  const [shadowStats, setShadowStats] = useState<ShadowRuntimeStats | null>(null);
  const [lastSyncClock, setLastSyncClock] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const bankRefsMap = useRef<Map<string, RefObject<HTMLSpanElement | null>>>(new Map());
  const getBankRef = (code: string): RefObject<HTMLSpanElement | null> => {
    let ref = bankRefsMap.current.get(code);
    if (!ref) {
      ref = createRef<HTMLSpanElement>();
      bankRefsMap.current.set(code, ref);
    }
    return ref;
  };

  // Sync live Core rows from parent state (strictly zero mock fallback)
  useEffect(() => {
    if (!coreActive) {
      setLiveRows([]);
      return;
    }
    if (o.core?.transactions?.length) {
      setLiveRows((prev) => mergeById(o.core!.transactions, prev));
    }
  }, [coreActive, o.core?.transactions]);

  // Live 2-second Core stream poller + 6-second shadow runtime & alerts sync
  useEffect(() => {
    if (!coreActive) return;
    let alive = true;
    let tickCount = 0;

    const pull = async () => {
      if (!alive || document.hidden) return;
      tickCount += 1;
      try {
        const streamRes = await client.transactionStream();
        if (!alive) return;
        const mapped = mapCoreStreamToRequests(streamRes);
        if (mapped.requests.length > 0) {
          setLiveRows((prev) => mergeById(mapped.requests, prev));
        }
        setLastSyncClock(new Date(Date.now() + 7 * 3600_000).toISOString().slice(11, 19));

        if (tickCount === 1 || tickCount % 3 === 0) {
          const [statusRes, alertsRes] = await Promise.allSettled([
            client.shadowStatus(),
            client.alerts(undefined, 100),
          ]);
          if (!alive) return;
          if (statusRes.status === "fulfilled") {
            const rt = (statusRes.value?.runtime ?? {}) as Record<string, unknown>;
            if (typeof rt.evaluatedTotal === "number") {
              setShadowStats({
                evaluatedTotal: rt.evaluatedTotal,
                openAlerts: Number(rt.openAlerts ?? 0),
                lastObservedAt: String(rt.lastObservedAt ?? ""),
              });
            }
          }
          if (alertsRes.status === "fulfilled" && Array.isArray(alertsRes.value.alerts)) {
            const alertReqs = alertsRes.value.alerts.map(mapShadowAlertToRequest);
            if (alertReqs.length > 0) {
              setLiveRows((prev) => mergeById(alertReqs, prev));
            }
          }
        }
      } catch {
        // Keep last observed live Core snapshot on transient network hiccup
      }
    };

    void pull();
    const timer = window.setInterval(() => void pull(), 2000);
    const onVisible = () => {
      if (!document.hidden) void pull();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [coreActive, client]);

  const { memberStats, corridorStats, leftBanks, rightBanks, scopedRows, openAlerts } =
    useMemo(() => {
      const map = new Map<string, Omit<MemberStat, "health">>();
      const corridors = new Map<string, CorridorStat>();

      const ensureMember = (code: string) => {
        const clean = code.trim();
        let item = map.get(clean);
        if (!item) {
          item = {
            code: clean,
            outgoing: 0,
            outgoingLak: 0,
            incoming: 0,
            incomingLak: 0,
            totalTx: 0,
            valueLak: 0,
            success: 0,
            failed: 0,
            known: 0,
            latencies: [],
            alerts: 0,
          };
          map.set(clean, item);
        }
        return item;
      };

      const filteredRows = liveRows.filter(
        (tx) =>
          o.scope === "All permitted members" ||
          tx.member === o.scope ||
          tx.toMember === o.scope,
      );

      for (const tx of filteredRows) {
        const from = (tx.member || "").trim();
        const to = (tx.toMember || "").trim();
        if (!from || !to || from.toUpperCase() === to.toUpperCase()) continue;
        const amt = Math.max(0, Math.round(Number(tx.amount || 0)));
        const out = (tx.outcome || "").toUpperCase();
        const isSuccess = out === "SUCCESS";
        const isFailed = out === "FAILED";
        const isKnown = isSuccess || isFailed;
        const lat =
          typeof tx.latencyMs === "number" && Number.isFinite(tx.latencyMs) && tx.latencyMs >= 0
            ? tx.latencyMs
            : null;
        const isRisk = tx.riskLevel === "High";

        const s = ensureMember(from);
        s.outgoing += 1;
        s.outgoingLak += amt;
        s.totalTx += 1;
        s.valueLak += amt;
        if (isSuccess) s.success += 1;
        if (isFailed) s.failed += 1;
        if (isKnown) s.known += 1;
        if (lat !== null) s.latencies.push(lat);
        if (isRisk) s.alerts += 1;

        const r = ensureMember(to);
        r.incoming += 1;
        r.incomingLak += amt;
        r.totalTx += 1;
        r.valueLak += amt;
        if (isSuccess) r.success += 1;
        if (isFailed) r.failed += 1;
        if (isKnown) r.known += 1;
        if (lat !== null) r.latencies.push(lat);

        const cKey = [from, to].join("->");
        let c = corridors.get(cKey);
        if (!c) {
          c = {
            key: cKey,
            from,
            to,
            requests: 0,
            valueLak: 0,
            success: 0,
            known: 0,
            latencies: [],
            alerts: 0,
          };
          corridors.set(cKey, c);
        }
        c.requests += 1;
        c.valueLak += amt;
        if (isSuccess) c.success += 1;
        if (isKnown) c.known += 1;
        if (lat !== null) c.latencies.push(lat);
        if (isRisk) c.alerts += 1;
      }

      const activeAlerts = coreActive
        ? (o.core?.alerts ?? []).filter((a) => o.core!.alertStates[a.id] !== "Closed")
        : [];
      for (const al of activeAlerts) {
        if (al.member && map.has(al.member)) {
          const cur = map.get(al.member)!;
          if (cur.alerts === 0) cur.alerts += 1;
        }
      }

      const sortedRaw = [...map.values()].sort(
        (a, b) => b.totalTx - a.totalTx || b.valueLak - a.valueLak || a.code.localeCompare(b.code),
      );
      // Classify each unique member cleanly into Normal (green), High traffic (blue), or Needs attention (orange)
      const highCut = sortedRaw.length >= 4 ? Math.max(40, sortedRaw[Math.min(3, sortedRaw.length - 1)].totalTx) : 40;
      const list: MemberStat[] = sortedRaw.map((m) => {
        const failRate = m.known > 0 ? m.failed / m.known : 0;
        const health: MemberHealth =
          m.alerts > 0 || failRate > 0.05 ? "warn" : m.totalTx >= highCut ? "high" : "normal";
        return { ...m, health };
      });

      const byCode = new Map(list.map((m) => [m.code, m]));

      // Strictly NO duplicate members & FIXED permanent side/order (never swap sides or jump live)
      const fullOrder: string[] = [...pinnedCodes];
      const seenOrdered = new Set<string>(pinnedCodes);
      for (const m of list) {
        if (!seenOrdered.has(m.code)) {
          fullOrder.push(m.code);
          seenOrdered.add(m.code);
        }
      }

      const left: MemberStat[] = [];
      const right: MemberStat[] = [];
      fullOrder.slice(0, MAX_SIDE_SLOTS * 2).forEach((code, pinnedIdx) => {
        const stat = byCode.get(code);
        if (!stat) return;
        if (pinnedIdx % 2 === 0) left.push(stat);
        else right.push(stat);
      });

      const corridorList = [...corridors.values()].sort(
        (a, b) => b.requests - a.requests || b.valueLak - a.valueLak,
      );

      return {
        memberStats: list,
        corridorStats: corridorList,
        leftBanks: left,
        rightBanks: right,
        scopedRows: filteredRows,
        openAlerts: shadowStats?.openAlerts ?? activeAlerts.length,
      };
    }, [liveRows, o.scope, coreActive, o.core?.alerts, o.core?.alertStates, shadowStats, pinnedCodes]);

  // Append newly discovered member banks to the fixed slot order without ever moving existing banks
  useEffect(() => {
    if (memberStats.length === 0) return;
    setPinnedCodes((prev) => {
      const existing = new Set(prev);
      const added = memberStats.filter((m) => !existing.has(m.code)).map((m) => m.code);
      if (added.length === 0) return prev;
      return [...prev, ...added];
    });
  }, [memberStats]);

  const selectedStat = memberStats.find((m) => m.code === selectedBank) ?? null;
  const selectedCorridors = selectedStat
    ? corridorStats.filter((c) => c.from === selectedStat.code || c.to === selectedStat.code)
    : [];
  const selectedRecentTx = selectedStat
    ? scopedRows
        .filter((tx) => tx.member === selectedStat.code || tx.toMember === selectedStat.code)
        .slice(0, 6)
    : [];

  const filteredMembers = memberStats.filter(
    (m) =>
      (!selectedBank || m.code === selectedBank) &&
      (healthFilter === "all" || m.health === healthFilter),
  );
  const filteredCorridors = selectedBank
    ? corridorStats.filter((c) => c.from === selectedBank || c.to === selectedBank)
    : corridorStats.slice(0, 12);

  const beamLayoutKey = [
    leftBanks.map((b) => b.code).join(","),
    rightBanks.map((b) => b.code).join(","),
  ].join("|");

  const toggleBank = (code: string) =>
    setSelectedBank((prev) => (prev === code ? "" : code));

  const isHighlighted = (m: MemberStat) =>
    (!selectedBank || selectedBank === m.code) &&
    (healthFilter === "all" || m.health === healthFilter);

  const healthLabel = (h: MemberHealth) =>
    h === "warn" ? "Needs review" : h === "high" ? "High traffic" : "Normal";

  return (
    <div className="rv-page mm-page">
      <Header
        title="Monitors Member"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {coreActive && (
              <span className="mm-live-pill">
                <i className="mm-live-dot" />
                <span>Live Core</span>
                {lastSyncClock && <span data-i18n="off">· {lastSyncClock}</span>}
              </span>
            )}
            {(selectedBank || healthFilter !== "all") && (
              <Button
                onClick={() => {
                  setSelectedBank("");
                  setHealthFilter("all");
                }}
              >
                <Icon name="refresh" size={15} />
                Reset filters
              </Button>
            )}
          </div>
        }
      />

      <Stats
        items={[
          { label: "Active members", value: memberStats.length.toLocaleString("en-US") },
          {
            label: "Observed transfers",
            value: (shadowStats?.evaluatedTotal ?? scopedRows.length).toLocaleString("en-US"),
          },
          { label: "Active routes", value: corridorStats.length.toLocaleString("en-US") },
          { label: "High-risk alerts", value: openAlerts.toLocaleString("en-US") },
        ]}
      />

      <section className="mm-stage-card" data-portal-reveal>
        <div className="mm-stage-top">
          <div className="mm-legend" role="group" aria-label="Member status legend">
            <button
              type="button"
              className="mm-legend-btn"
              aria-pressed={healthFilter === "normal"}
              onClick={() => setHealthFilter((cur) => (cur === "normal" ? "all" : "normal"))}
            >
              <i className="mm-dot mm-dot-normal" />
              <span>Normal</span>
            </button>
            <button
              type="button"
              className="mm-legend-btn"
              aria-pressed={healthFilter === "high"}
              onClick={() => setHealthFilter((cur) => (cur === "high" ? "all" : "high"))}
            >
              <i className="mm-dot mm-dot-high" />
              <span>High traffic</span>
            </button>
            <button
              type="button"
              className="mm-legend-btn"
              aria-pressed={healthFilter === "warn"}
              onClick={() => setHealthFilter((cur) => (cur === "warn" ? "all" : "warn"))}
            >
              <i className="mm-dot mm-dot-warn" />
              <span>Needs review</span>
            </button>
          </div>
          <span className="text-xs text-sub">Select a member bank to inspect live details</span>
        </div>

        {memberStats.length === 0 ? (
          <div className="mm-empty-stage">
            <span>Waiting for live Core stream</span>
          </div>
        ) : (
          <div ref={containerRef} className="mm-beam-canvas">
            <div className="mm-col mm-col-left">
              {leftBanks.map((bank, idx) => {
                const active = selectedBank === bank.code;
                const dimmed = !isHighlighted(bank);
                return (
                  <button
                    key={bank.code}
                    type="button"
                    data-active={active}
                    data-dimmed={dimmed}
                    onClick={() => toggleBank(bank.code)}
                    className="mm-node-row"
                  >
                    <span className="mm-node-label mm-node-label-left">
                      <span className="mm-node-code" data-i18n="off">
                        {bank.code}
                      </span>
                      <span className="mm-node-sub" data-i18n="off">
                        {bank.totalTx.toLocaleString("en-US")} · {pct(bank.success, bank.known)}
                      </span>
                    </span>
                    <span ref={getBankRef(bank.code)} className="mm-circle" aria-hidden="true">
                      <span className="mm-circle-inner">
                        <BankLogo bank={bank.code} />
                      </span>
                      <i
                        className="mm-status-pip"
                        style={{ backgroundColor: HEALTH_COLOR[bank.health].start }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mm-hub-wrap">
              <div ref={hubRef} className="mm-hub" role="img" aria-label="LMPS Secure">
                <img
                  src="/favicon_io/android-chrome-512x512.png"
                  alt="LAP Net"
                  width={44}
                  height={44}
                />
              </div>
              <div className="mm-hub-caption">
                <strong>LMPS Secure</strong>
                <span data-i18n="off">
                  {scopedRows.length.toLocaleString("en-US")} / {memberStats.length}
                </span>
              </div>
            </div>

            <div className="mm-col mm-col-right">
              {rightBanks.map((bank, idx) => {
                const active = selectedBank === bank.code;
                const dimmed = !isHighlighted(bank);
                return (
                  <button
                    key={bank.code}
                    type="button"
                    data-active={active}
                    data-dimmed={dimmed}
                    onClick={() => toggleBank(bank.code)}
                    className="mm-node-row"
                  >
                    <span ref={getBankRef(bank.code)} className="mm-circle" aria-hidden="true">
                      <span className="mm-circle-inner">
                        <BankLogo bank={bank.code} />
                      </span>
                      <i
                        className="mm-status-pip"
                        style={{ backgroundColor: HEALTH_COLOR[bank.health].start }}
                      />
                    </span>
                    <span className="mm-node-label mm-node-label-right">
                      <span className="mm-node-code" data-i18n="off">
                        {bank.code}
                      </span>
                      <span className="mm-node-sub" data-i18n="off">
                        {bank.totalTx.toLocaleString("en-US")} · {pct(bank.success, bank.known)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {leftBanks.map((bank, idx) => {
              const focused = isHighlighted(bank);
              const colors = HEALTH_COLOR[bank.health];
              return (
                <AnimatedBeam
                  key={`beam-L-${bank.code}`}
                  containerRef={containerRef}
                  fromRef={getBankRef(bank.code)}
                  toRef={hubRef}
                  layoutKey={beamLayoutKey}
                  reverse={bank.incoming > bank.outgoing}
                  duration={3.8}
                  delay={idx * 0.45}
                  pulseLength={0.24}
                  pathColor="#71717a"
                  pathWidth={focused ? 1.5 : 1}
                  pathOpacity={focused ? 0.22 : 0.06}
                  gradientStartColor={focused ? colors.start : "#52525b"}
                  gradientStopColor={focused ? colors.stop : "transparent"}
                />
              );
            })}

            {rightBanks.map((bank, idx) => {
              const focused = isHighlighted(bank);
              const colors = HEALTH_COLOR[bank.health];
              return (
                <AnimatedBeam
                  key={`beam-R-${bank.code}`}
                  containerRef={containerRef}
                  fromRef={hubRef}
                  toRef={getBankRef(bank.code)}
                  layoutKey={beamLayoutKey}
                  reverse={bank.outgoing > bank.incoming}
                  duration={3.8}
                  delay={idx * 0.45 + 0.35}
                  pulseLength={0.24}
                  pathColor="#71717a"
                  pathWidth={focused ? 1.5 : 1}
                  pathOpacity={focused ? 0.22 : 0.06}
                  gradientStartColor={focused ? colors.start : "#52525b"}
                  gradientStopColor={focused ? colors.stop : "transparent"}
                />
              );
            })}
          </div>
        )}
      </section>

      {selectedStat && (
        <section className="mm-inspector" data-portal-reveal>
          <div className="mm-inspector-head">
            <div className="mm-inspector-title">
              <span className="mm-bank-cell">
                <BankLogo bank={selectedStat.code} />
              </span>
              <h2 data-i18n="off">{selectedStat.code}</h2>
              <span className={`mm-pill mm-pill-${selectedStat.health}`}>
                {healthLabel(selectedStat.health)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => o.go("Transactions")}>
                View transactions
                <Icon name="arrow" size={14} />
              </Button>
              {selectedStat.alerts > 0 && (
                <Button onClick={() => o.go("Alerts")}>
                  Alerts
                  <Icon name="arrow" size={14} />
                </Button>
              )}
              <Button onClick={() => setSelectedBank("")}>Close</Button>
            </div>
          </div>

          <div className="mm-inspector-grid">
            <div className="mm-kv">
              <span>Outgoing</span>
              <strong>{selectedStat.outgoing.toLocaleString("en-US")}</strong>
              <small data-i18n="off">{lak(selectedStat.outgoingLak)}</small>
            </div>
            <div className="mm-kv">
              <span>Incoming</span>
              <strong>{selectedStat.incoming.toLocaleString("en-US")}</strong>
              <small data-i18n="off">{lak(selectedStat.incomingLak)}</small>
            </div>
            <div className="mm-kv">
              <span>Success rate</span>
              <strong>{pct(selectedStat.success, selectedStat.known)}</strong>
              <small data-i18n="off">
                {selectedStat.success} / {selectedStat.known} ({selectedStat.failed})
              </small>
            </div>
            <div className="mm-kv">
              <span>Average latency</span>
              <strong>{avgMs(selectedStat.latencies)}</strong>
              <small data-i18n="off">{["P95", p95Ms(selectedStat.latencies)].join(": ")}</small>
            </div>
            <div className="mm-kv">
              <span>High-risk alerts</span>
              <strong>{selectedStat.alerts.toLocaleString("en-US")}</strong>
              <small data-i18n="off">{selectedCorridors.length}</small>
            </div>
          </div>

          <div className="mm-inspector-cols">
            <div className="mm-subbox">
              <h3>Live bank corridors</h3>
              <div className="mm-sublist">
                {selectedCorridors.slice(0, 6).map((c) => (
                  <div key={c.key} className="mm-subitem">
                    <span data-i18n="off">
                      {c.from} → {c.to}
                    </span>
                    <span data-i18n="off">
                      {c.requests} · {lak(c.valueLak)} · {pct(c.success, c.known)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mm-subbox">
              <h3>Latest live transfers</h3>
              <div className="mm-sublist">
                {selectedRecentTx.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    className="mm-subitem"
                    onClick={() => o.go("Transactions", tx.id)}
                  >
                    <span data-i18n="off">
                      {tx.time} · {tx.member} → {tx.toMember ?? tx.member}
                    </span>
                    <span data-i18n="off">{lak(tx.amount)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <Section title="Member bank activity">
        <DataTable
          compactAt="wide"
          caption="Live cross-bank member activity"
          columns={[
            { label: "Member bank", width: 20 },
            { label: "Outgoing", right: true },
            { label: "Incoming", right: true },
            { label: "Total value (LAK)", right: true },
            { label: "Success rate", right: true },
            { label: "Average latency", right: true },
            { label: "High-risk alerts", right: true },
            { label: "Status", width: 15 },
          ]}
          rows={filteredMembers.map((m) => ({
            id: m.code,
            cells: [
              <button type="button" className="mm-bank-cell" onClick={() => toggleBank(m.code)}>
                <BankLogo bank={m.code} />
                <span data-i18n="off">{m.code}</span>
              </button>,
              m.outgoing.toLocaleString("en-US"),
              m.incoming.toLocaleString("en-US"),
              lak(m.valueLak),
              pct(m.success, m.known),
              avgMs(m.latencies),
              m.alerts.toLocaleString("en-US"),
              <span className={`mm-pill mm-pill-${m.health}`}>{healthLabel(m.health)}</span>,
            ],
          }))}
        />
      </Section>

      <Section title="Live bank corridors">
        <DataTable
          compactAt="wide"
          caption="Live cross-bank corridors"
          columns={[
            { label: "Bank route", width: 26 },
            { label: "Requests", right: true },
            { label: "Total value (LAK)", right: true },
            { label: "Success rate", right: true },
            { label: "Average latency", right: true },
            { label: "High-risk alerts", right: true },
          ]}
          rows={filteredCorridors.map((c) => ({
            id: c.key,
            cells: [
              <span className="mm-route-cell">
                <span className="mm-bank-cell">
                  <BankLogo bank={c.from} />
                  <span data-i18n="off">{c.from}</span>
                </span>
                <Icon name="arrow" size={14} />
                <span className="mm-bank-cell">
                  <BankLogo bank={c.to} />
                  <span data-i18n="off">{c.to}</span>
                </span>
              </span>,
              c.requests.toLocaleString("en-US"),
              lak(c.valueLak),
              pct(c.success, c.known),
              avgMs(c.latencies),
              c.alerts > 0 ? <span className="mm-pill mm-pill-warn">{c.alerts}</span> : "0",
            ],
          }))}
        />
      </Section>
    </div>
  );
}
