import { createRef, useMemo, useRef, useState } from "react";
import { AnimatedBeam } from "@/components/ui/honest-animated-beam";
import BankLogo from "./bank-logo";
import type { Ops } from "./operations";
import { Button, DataTable, Icon, lak } from "./portal-ui";
import { ReviewHeader as Header, ReviewSection as Section, ReviewStats as Stats } from "./review-ui";
import "./monitors-member.css";

type MemberStat = {
  code: string;
  outgoing: number;
  incoming: number;
  valueLak: number;
  alerts: number;
};

const DEFAULT_MEMBERS = "BCEL,LDB,Umoney.MB,JDB,APB,LVB".split(",");
const NODE_SLOTS = 6;

export default function MonitorsMember({ o }: { o: Ops }) {
  const [selectedBank, setSelectedBank] = useState<string>("");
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

  const { memberStats, leftBanks, rightBanks, routeCount, totalTx, openAlerts } = useMemo(() => {
    const map = new Map<string, MemberStat>();
    const ensure = (code: string) => {
      const clean = code.trim();
      let item = map.get(clean);
      if (!item) {
        item = { code: clean, outgoing: 0, incoming: 0, valueLak: 0, alerts: 0 };
        map.set(clean, item);
      }
      return item;
    };

    const routes = new Set<string>();
    const txSource = o.core?.active ? o.core.transactions : o.allRows;
    for (const tx of txSource) {
      const from = (tx.member || "").trim();
      const to = (tx.toMember || "").trim();
      if (!from || !to || from.toUpperCase() === to.toUpperCase()) continue;
      const amt = Math.max(0, Math.round(Number(tx.amount || 0)));
      const s = ensure(from);
      s.outgoing += 1;
      s.valueLak += amt;
      const r = ensure(to);
      r.incoming += 1;
      r.valueLak += amt;
      routes.add([from, to].join("->"));
    }

    const activeAlerts = o.core?.active
      ? o.core.alerts.filter((a) => o.core!.alertStates[a.id] !== "Closed")
      : [];
    for (const al of activeAlerts) {
      if (al.member) ensure(al.member).alerts += 1;
    }

    for (const code of DEFAULT_MEMBERS) {
      if (map.size >= NODE_SLOTS) break;
      ensure(code);
    }

    const list = [...map.values()].sort(
      (a, b) => b.outgoing + b.incoming - (a.outgoing + a.incoming) || a.code.localeCompare(b.code),
    );
    const topLeft = [...list]
      .sort((a, b) => b.outgoing - a.outgoing || b.valueLak - a.valueLak)
      .slice(0, NODE_SLOTS);
    const topRight = [...list]
      .sort((a, b) => b.incoming - a.incoming || b.valueLak - a.valueLak)
      .slice(0, NODE_SLOTS);

    return {
      memberStats: list,
      leftBanks: topLeft,
      rightBanks: topRight,
      routeCount: routes.size,
      totalTx: txSource.length,
      openAlerts: activeAlerts.length,
    };
  }, [o.core?.active, o.core?.transactions, o.core?.alerts, o.core?.alertStates, o.allRows]);

  const filteredStats = selectedBank
    ? memberStats.filter((m) => m.code === selectedBank)
    : memberStats;

  const toggleBank = (code: string) =>
    setSelectedBank((prev) => (prev === code ? "" : code));

  return (
    <div className="rv-page mm-page">
      <Header
        title="Monitors Member"
        action={
          selectedBank ? (
            <Button onClick={() => setSelectedBank("")}>
              <Icon name="refresh" size={15} />
              Reset filters
            </Button>
          ) : o.core?.active ? (
            <Button onClick={o.core.refresh}>
              <Icon name="refresh" size={15} />
              Refresh snapshot
            </Button>
          ) : undefined
        }
      />

      <Stats
        items={[
          { label: "Active members", value: memberStats.length.toLocaleString("en-US") },
          { label: "Observed transfers", value: totalTx.toLocaleString("en-US") },
          { label: "Active routes", value: routeCount.toLocaleString("en-US") },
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
                    {bank.outgoing.toLocaleString("en-US")}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="mm-hub-wrap">
            <div ref={hubRef} className="mm-hub" role="img" aria-label="LMPS Secure">
              <img src="/favicon_io/android-chrome-512x512.png" alt="LAP Net" width={60} height={60} />
            </div>
            <div className="mm-hub-caption">
              <strong>LMPS Secure</strong>
              <span data-i18n="off">
                {totalTx.toLocaleString("en-US")} / {memberStats.length}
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
                    {bank.incoming.toLocaleString("en-US")}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {leftBanks.map((bank, idx) => {
            const focused = !selectedBank || selectedBank === bank.code;
            const risk = bank.alerts > 0;
            const speed = Math.max(2.1, 4.4 - Math.min(bank.outgoing, 40) * 0.05);
            return (
              <AnimatedBeam
                key={`beam-L-${bank.code}`}
                containerRef={containerRef}
                fromRef={leftRefs[idx]}
                toRef={hubRef}
                curvature={(idx - (leftBanks.length - 1) / 2) * -14}
                duration={speed}
                delay={idx * 0.45}
                pulseLength={0.28}
                pathWidth={focused ? (risk ? 2.2 : 1.8) : 1}
                pathOpacity={focused ? 0.28 : 0.07}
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
            const speed = Math.max(2.1, 4.4 - Math.min(bank.incoming, 40) * 0.05);
            return (
              <AnimatedBeam
                key={`beam-R-${bank.code}`}
                containerRef={containerRef}
                fromRef={hubRef}
                toRef={rightRefs[idx]}
                curvature={(idx - (rightBanks.length - 1) / 2) * -14}
                duration={speed}
                delay={idx * 0.45 + 0.35}
                pulseLength={0.28}
                pathWidth={focused ? (risk ? 2.2 : 1.8) : 1}
                pathOpacity={focused ? 0.28 : 0.07}
                pathColor={risk ? "#fb923c" : "#38bdf8"}
                gradientStartColor={risk ? "#fb923c" : "#38bdf8"}
                gradientStopColor={
                  risk ? "rgba(251, 146, 60, 0.08)" : "rgba(56, 189, 248, 0.08)"
                }
              />
            );
          })}
        </div>
      </section>

      <Section title="Member bank activity">
        <DataTable
          compactAt="wide"
          caption="Live cross-bank member activity"
          columns={[
            { label: "Member bank", width: 24 },
            { label: "Outgoing", right: true },
            { label: "Incoming", right: true },
            { label: "Total value (LAK)", right: true },
            { label: "High-risk alerts", right: true },
            { label: "Status", width: 16 },
          ]}
          rows={filteredStats.map((m) => ({
            id: m.code,
            cells: [
              <button
                type="button"
                className="mm-bank-cell"
                onClick={() => toggleBank(m.code)}
              >
                <BankLogo bank={m.code} />
                <span data-i18n="off">{m.code}</span>
              </button>,
              m.outgoing.toLocaleString("en-US"),
              m.incoming.toLocaleString("en-US"),
              lak(m.valueLak),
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
