import { createRef, useEffect, useMemo, useRef, useState } from "react";
import { AnimatedBeam } from "@/components/ui/honest-animated-beam";
import BankLogo from "./bank-logo";
import { createCorePortalClient } from "./core-adapter/client";
import { mapCoreStreamToRequests, mapShadowAlertToRequest } from "./core-adapter/mappers";
import type { Request } from "./demo-data";
import type { Ops } from "./operations";
import { Button, DataTable, Icon, lak } from "./portal-ui";
import { ReviewHeader as Header, ReviewSection as Section, ReviewStats as Stats } from "./review-ui";
import "./monitors-member.css";

type MemberStat = {
  code: string;
  outgoing: number;
  incoming: number;
  valueLak: number;
  success: number;
  known: number;
  latencySum: number;
  latencyCnt: number;
  alerts: number;
};

type CorridorStat = {
  key: string;
  from: string;
  to: string;
  requests: number;
  valueLak: number;
  success: number;
  known: number;
  latencySum: number;
  latencyCnt: number;
  alerts: number;
};

type ShadowRuntimeStats = {
  evaluatedTotal: number;
  openAlerts: number;
  lastObservedAt: string;
};

const NODE_SLOTS = 8;
const MAX_BUFFER = 1000;

function mergeById(incoming: Request[], prev: Request[]): { rows: Request[]; added: Request[] } {
  const seen = new Set(prev.map((r) => r.id));
  const added: Request[] = [];
  const byId = new Map<string, Request>();
  const order: string[] = [];
  for (const r of incoming) {
    if (!r.id) continue;
    if (!seen.has(r.id)) added.push(r);
    if (!byId.has(r.id)) {
      byId.set(r.id, r);
      order.push(r.id);
    }
  }
  for (const r of prev) {
    if (!r.id) continue;
    if (!byId.has(r.id)) {
      byId.set(r.id, r);
      order.push(r.id);
    }
  }
  return {
    rows: order.slice(0, MAX_BUFFER).map((id) => byId.get(id)!),
    added,
  };
}

export default function MonitorsMember({ o }: { o: Ops }) {
  const coreActive = Boolean(o.core?.active);
  const client = useMemo(() => createCorePortalClient("/api/portal/v1"), []);
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [liveRows, setLiveRows] = useState<Request[]>(() =>
    coreActive ? [...(o.core?.transactions ?? [])] : [...o.allRows],
  );
  const [shadowStats, setShadowStats] = useState<ShadowRuntimeStats | null>(null);
  const [pulsingBanks, setPulsingBanks] = useState<Record<string, number>>({});
  const [lastSyncClock, setLastSyncClock] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const leftRefs = useMemo(
    () => Array.from({ length: NODE_SLOTS }, () => createRef<HTMLButtonElement>()),
    [],
  );
  const rightRefs = useMemo(
    () => Array.from({ length: NODE_SLOTS }, () => createRef<HTMLButtonElement>()),
    [],
  );

  // Sync any parent Core transaction updates immediately
  useEffect(() => {
    if (!coreActive) {
      setLiveRows([...o.allRows]);
      return;
    }
    if (o.core?.transactions?.length) {
      setLiveRows((prev) => mergeById(o.core!.transactions, prev).rows);
    }
  }, [coreActive, o.core?.transactions, o.allRows]);

  // Real-time 2-second Core stream poller + 6-second shadow status & open alert sync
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
        const now = Date.now();
        setLiveRows((prev) => {
          const { rows, added } = mergeById(mapped.requests, prev);
          if (added.length > 0 && prev.length > 0) {
            const nextPulse: Record<string, number> = {};
            for (const tx of added.slice(0, 12)) {
              if (tx.member) nextPulse[tx.member] = now;
              if (tx.toMember) nextPulse[tx.toMember] = now;
            }
            setPulsingBanks((cur) => ({ ...cur, ...nextPulse }));
          }
          return rows;
        });
        setLastSyncClock(
          new Date(Date.now() + 7 * 3600_000).toISOString().slice(11, 19),
        );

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
              setLiveRows((prev) => mergeById(alertReqs, prev).rows);
            }
          }
        }
      } catch {
        // Keep last live snapshot on transient network hiccup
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

  // Expire node pulse highlights cleanly after 2.6 seconds
  useEffect(() => {
    const keys = Object.keys(pulsingBanks);
    if (!keys.length) return;
    const t = window.setTimeout(() => {
      const cutoff = Date.now() - 2500;
      setPulsingBanks((cur) => {
        const next: Record<string, number> = {};
        for (const [k, v] of Object.entries(cur)) {
          if (v > cutoff) next[k] = v;
        }
        return next;
      });
    }, 2600);
    return () => window.clearTimeout(t);
  }, [pulsingBanks]);

  const { memberStats, corridorStats, leftBanks, rightBanks, recentLive, openAlerts } =
    useMemo(() => {
      const map = new Map<string, MemberStat>();
      const corridors = new Map<string, CorridorStat>();
      const ensureMember = (code: string) => {
        const clean = code.trim();
        let item = map.get(clean);
        if (!item) {
          item = {
            code: clean,
            outgoing: 0,
            incoming: 0,
            valueLak: 0,
            success: 0,
            known: 0,
            latencySum: 0,
            latencyCnt: 0,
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
        const isKnown = out === "SUCCESS" || out === "FAILED";
        const lat =
          typeof tx.latencyMs === "number" && Number.isFinite(tx.latencyMs) && tx.latencyMs >= 0
            ? tx.latencyMs
            : null;
        const isRisk = tx.riskLevel === "High";

        const s = ensureMember(from);
        s.outgoing += 1;
        s.valueLak += amt;
        if (isSuccess) s.success += 1;
        if (isKnown) s.known += 1;
        if (lat !== null) {
          s.latencySum += lat;
          s.latencyCnt += 1;
        }
        if (isRisk) s.alerts += 1;

        const r = ensureMember(to);
        r.incoming += 1;
        r.valueLak += amt;
        if (isSuccess) r.success += 1;
        if (isKnown) r.known += 1;
        if (lat !== null) {
          r.latencySum += lat;
          r.latencyCnt += 1;
        }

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
            latencySum: 0,
            latencyCnt: 0,
            alerts: 0,
          };
          corridors.set(cKey, c);
        }
        c.requests += 1;
        c.valueLak += amt;
        if (isSuccess) c.success += 1;
        if (isKnown) c.known += 1;
        if (lat !== null) {
          c.latencySum += lat;
          c.latencyCnt += 1;
        }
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

      const list = [...map.values()].sort(
        (a, b) =>
          b.outgoing + b.incoming - (a.outgoing + a.incoming) || a.code.localeCompare(b.code),
      );
      const topLeft = [...list]
        .filter((m) => m.outgoing > 0)
        .sort((a, b) => b.outgoing - a.outgoing || b.valueLak - a.valueLak)
        .slice(0, NODE_SLOTS);
      const topRight = [...list]
        .filter((m) => m.incoming > 0)
        .sort((a, b) => b.incoming - a.incoming || b.valueLak - a.valueLak)
        .slice(0, NODE_SLOTS);
      const corridorList = [...corridors.values()].sort(
        (a, b) => b.requests - a.requests || b.valueLak - a.valueLak,
      );

      return {
        memberStats: list,
        corridorStats: corridorList,
        leftBanks: topLeft,
        rightBanks: topRight,
        recentLive: filteredRows.slice(0, 5),
        openAlerts: shadowStats?.openAlerts ?? activeAlerts.length,
      };
    }, [liveRows, o.scope, coreActive, o.core?.alerts, o.core?.alertStates, shadowStats]);

  const filteredMembers = selectedBank
    ? memberStats.filter((m) => m.code === selectedBank)
    : memberStats;
  const filteredCorridors = selectedBank
    ? corridorStats.filter((c) => c.from === selectedBank || c.to === selectedBank)
    : corridorStats.slice(0, 12);

  const toggleBank = (code: string) =>
    setSelectedBank((prev) => (prev === code ? "" : code));

  const fmtRate = (success: number, known: number) =>
    known > 0 ? `${((success / known) * 100).toFixed(1)}%` : "—";
  const fmtLat = (sum: number, cnt: number) => (cnt > 0 ? `${Math.round(sum / cnt)} ms` : "—");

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
            {selectedBank && (
              <Button onClick={() => setSelectedBank("")}>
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
            value: (shadowStats?.evaluatedTotal ?? liveRows.length).toLocaleString("en-US"),
          },
          { label: "Active routes", value: corridorStats.length.toLocaleString("en-US") },
          { label: "High-risk alerts", value: openAlerts.toLocaleString("en-US") },
        ]}
      />

      <section className="mm-stage-card" data-portal-reveal>
        <div className="mm-stage-top">
          <div className="mm-legend">
            <span className="mm-legend-item">
              <i className="mm-dot mm-dot-out" />
              Outgoing flow
            </span>
            <span className="mm-legend-item">
              <i className="mm-dot mm-dot-in" />
              Incoming flow
            </span>
            <span className="mm-legend-item">
              <i className="mm-dot mm-dot-risk" />
              High-risk alert corridor
            </span>
          </div>
          {selectedBank && (
            <Button onClick={() => o.go("Transactions")}>
              View transactions
              <Icon name="arrow" size={14} />
            </Button>
          )}
        </div>

        <div ref={containerRef} className="mm-beam-canvas">
          <div className="mm-col">
            <span className="mm-col-label">Originating members</span>
            {leftBanks.map((bank, idx) => (
              <button
                key={`L-${bank.code}`}
                ref={leftRefs[idx]}
                type="button"
                data-active={selectedBank === bank.code}
                data-risk={bank.alerts > 0}
                data-pulsing={Boolean(pulsingBanks[bank.code])}
                onClick={() => toggleBank(bank.code)}
                className="mm-node-btn"
              >
                <span className="mm-node-avatar" aria-hidden="true">
                  <BankLogo bank={bank.code} />
                </span>
                <span className="mm-node-meta">
                  <span className="mm-node-code" data-i18n="off">
                    {bank.code}
                  </span>
                  <span className="mm-node-sub" data-i18n="off">
                    {bank.outgoing.toLocaleString("en-US")} · {lak(bank.valueLak)}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="mm-hub-wrap">
            <div ref={hubRef} className="mm-hub" role="img" aria-label="LMPS Secure">
              <img
                src="/favicon_io/android-chrome-512x512.png"
                alt="LAP Net"
                width={62}
                height={62}
              />
            </div>
            <div className="mm-hub-caption">
              <strong>LMPS Secure</strong>
              <span data-i18n="off">
                {(shadowStats?.evaluatedTotal ?? liveRows.length).toLocaleString("en-US")} /{" "}
                {memberStats.length}
              </span>
            </div>
          </div>

          <div className="mm-col mm-col-right">
            <span className="mm-col-label">Destination members</span>
            {rightBanks.map((bank, idx) => (
              <button
                key={`R-${bank.code}`}
                ref={rightRefs[idx]}
                type="button"
                data-active={selectedBank === bank.code}
                data-risk={bank.alerts > 0}
                data-pulsing={Boolean(pulsingBanks[bank.code])}
                onClick={() => toggleBank(bank.code)}
                className="mm-node-btn"
              >
                <span className="mm-node-avatar" aria-hidden="true">
                  <BankLogo bank={bank.code} />
                </span>
                <span className="mm-node-meta">
                  <span className="mm-node-code" data-i18n="off">
                    {bank.code}
                  </span>
                  <span className="mm-node-sub" data-i18n="off">
                    {bank.incoming.toLocaleString("en-US")} · {lak(bank.valueLak)}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {leftBanks.map((bank, idx) => {
            const focused = !selectedBank || selectedBank === bank.code;
            const risk = bank.alerts > 0;
            const pulsing = Boolean(pulsingBanks[bank.code]);
            const speed = Math.max(1.8, 4.2 - Math.min(bank.outgoing, 50) * 0.045);
            return (
              <AnimatedBeam
                key={`beam-L-${bank.code}`}
                containerRef={containerRef}
                fromRef={leftRefs[idx]}
                toRef={hubRef}
                curvature={(idx - (leftBanks.length - 1) / 2) * -12}
                duration={pulsing ? Math.max(1.5, speed * 0.75) : speed}
                delay={idx * 0.35}
                pulseLength={pulsing ? 0.36 : 0.26}
                pathWidth={focused ? (pulsing || risk ? 2.4 : 1.75) : 1}
                pathOpacity={focused ? (pulsing ? 0.45 : 0.26) : 0.06}
                pathColor={risk ? "#f87171" : "#34d399"}
                gradientStartColor={risk ? "#f87171" : "#34d399"}
                gradientStopColor={
                  risk ? "rgba(248, 113, 113, 0.08)" : "rgba(52, 211, 153, 0.08)"
                }
              />
            );
          })}

          {rightBanks.map((bank, idx) => {
            const focused = !selectedBank || selectedBank === bank.code;
            const risk = bank.alerts > 0;
            const pulsing = Boolean(pulsingBanks[bank.code]);
            const speed = Math.max(1.8, 4.2 - Math.min(bank.incoming, 50) * 0.045);
            return (
              <AnimatedBeam
                key={`beam-R-${bank.code}`}
                containerRef={containerRef}
                fromRef={hubRef}
                toRef={rightRefs[idx]}
                curvature={(idx - (rightBanks.length - 1) / 2) * -12}
                duration={pulsing ? Math.max(1.5, speed * 0.75) : speed}
                delay={idx * 0.35 + 0.3}
                pulseLength={pulsing ? 0.36 : 0.26}
                pathWidth={focused ? (pulsing || risk ? 2.4 : 1.75) : 1}
                pathOpacity={focused ? (pulsing ? 0.45 : 0.26) : 0.06}
                pathColor={risk ? "#fb923c" : "#38bdf8"}
                gradientStartColor={risk ? "#fb923c" : "#38bdf8"}
                gradientStopColor={
                  risk ? "rgba(251, 146, 60, 0.08)" : "rgba(56, 189, 248, 0.08)"
                }
              />
            );
          })}
        </div>

        {recentLive.length > 0 && (
          <div className="mm-ticker">
            <div className="mm-ticker-head">
              <span>Latest live transfers</span>
              <span data-i18n="off">{liveRows.length.toLocaleString("en-US")}</span>
            </div>
            <div className="mm-ticker-list">
              {recentLive.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  data-risk={tx.riskLevel === "High"}
                  className="mm-ticker-chip"
                  onClick={() => o.go("Transactions", tx.id)}
                >
                  <span className="mm-ticker-time" data-i18n="off">
                    {tx.time}
                  </span>
                  <span data-i18n="off">
                    {tx.member} → {tx.toMember ?? tx.member}
                  </span>
                  <span className="mm-ticker-amt" data-i18n="off">
                    {lak(tx.amount)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <Section title="Live bank corridors">
        <DataTable
          compactAt="wide"
          caption="Live cross-bank corridors"
          columns={[
            { label: "Bank route", width: 28 },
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
              fmtRate(c.success, c.known),
              fmtLat(c.latencySum, c.latencyCnt),
              c.alerts > 0 ? (
                <span className="mm-pill-risk">{c.alerts}</span>
              ) : (
                "0"
              ),
            ],
          }))}
        />
      </Section>

      <Section title="Member bank activity">
        <DataTable
          compactAt="wide"
          caption="Live cross-bank member activity"
          columns={[
            { label: "Member bank", width: 22 },
            { label: "Outgoing", right: true },
            { label: "Incoming", right: true },
            { label: "Total value (LAK)", right: true },
            { label: "Success rate", right: true },
            { label: "Average latency", right: true },
            { label: "High-risk alerts", right: true },
            { label: "Status", width: 14 },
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
              fmtRate(m.success, m.known),
              fmtLat(m.latencySum, m.latencyCnt),
              m.alerts.toLocaleString("en-US"),
              m.alerts > 0 ? (
                <span className="mm-pill-risk">Needs review</span>
              ) : (
                <span className="mm-pill-ok">Normal</span>
              ),
            ],
          }))}
        />
      </Section>
    </div>
  );
}
