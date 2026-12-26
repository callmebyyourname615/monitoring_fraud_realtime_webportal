import { useEffect, useRef, useState } from "react";
import "./alerts.css";
import { gsap, motion, useGSAP } from "./animation";
import BankLogo, { liveBanks } from "./bank-logo";
import { createCorePortalClient } from "./core-adapter/client";
import { mapCoreStreamToRequests } from "./core-adapter/mappers";
import FullscreenHint from "./fullscreen-hint";
import type { Ops } from "./operations";
import { Button, Dialog, Facts, Icon } from "./portal-ui";
import {
  initialLiveRows,
  isMemberRequest,
  liveDirection,
  makeLiveRequest,
  mergeLiveRows,
  RT_LIMIT,
  type LiveRequest,
} from "./realtime-data";
import "./realtime-monitor.css";
const tone = (value: string) =>
  ["SUCCESS", "ALLOW"].includes(value)
    ? "success"
    : ["BLOCK", "FAILED"].includes(value)
      ? "error"
      : ["MONITOR", "Pending", "Waiting"].includes(value)
        ? "warning"
        : "neutral";
const amountTone = (row: LiveRequest) =>
  row.outcome === "FAILED" || row.action === "BLOCK"
    ? "error"
    : row.action === "MONITOR"
      ? "warning"
      : row.outcome === "SUCCESS"
        ? "success"
        : "neutral";
const money = (row: LiveRequest) => `${row.amount.toLocaleString("en-GB")} LAK`;
const dispatchLabel = (value: LiveRequest["dispatch"]) =>
  value === "NOT_FORWARDED" ? "Not forwarded" : value;
function LiveAmount({ row }: { row: LiveRequest }) {
  return (
    <span className={`rt-money rt-value-${amountTone(row)}`}>
      <span>{row.amount.toLocaleString("en-GB")}</span>
      <span className="rt-currency">LAK</span>
    </span>
  );
}
function CoreState({ row }: { row: LiveRequest }) {
  return (
    <span className={`rt-core-state al-tone-${tone(row.outcome)}`}>
      <Icon
        name={
          row.outcome === "Pending"
            ? "clock"
            : row.outcome === "FAILED"
              ? "ban"
              : row.outcome === "Not applicable"
                ? "minus"
                : "check"
        }
        size={15}
      />
      <span>{row.outcome}</span>
    </span>
  );
}
function GatewayState({ row }: { row: LiveRequest }) {
  return (
    <span className={`rt-core-state al-tone-${tone(row.action)}`}>
      <Icon
        name={row.action === "BLOCK" ? "ban" : row.action === "MONITOR" ? "eye" : "check"}
        size={15}
      />
      <span>{row.action}</span>
    </span>
  );
}
function Banks({ row }: { row: LiveRequest }) {
  return (
    <span className="rt-banks">
      <BankLogo bank={row.senderBank} />
      <Icon name="arrow" size={15} />
      <BankLogo bank={row.receiverBank} />
    </span>
  );
}
export default function RealtimeMonitor({ o }: { o: Ops }) {
  const coreActive = Boolean(o.core?.active);
  const authorizedBank = o.person.id === "MB-03" ? (coreActive ? "BCEL" : "TEST_A") : "All permitted members";
  const [fullscreen, setFullscreen] = useState(false);
  const [hint, setHint] = useState(false);
  const hintShown = useRef(false);
  const [rows, setRows] = useState<LiveRequest[]>(() =>
    coreActive || !import.meta.env.DEV
      ? mergeLiveRows([], (o.core?.liveStream ?? []).filter((row) => isMemberRequest(row, authorizedBank)))
      : initialLiveRows().filter((row) => isMemberRequest(row, authorizedBank)),
  );
  const [buffer, setBuffer] = useState<LiveRequest[]>([]),
    [reading, setReading] = useState(false);
  const [bank, setBank] = useState(o.person.id === "MB-03" ? (coreActive ? "BCEL" : "TEST_A") : o.scope),
    [direction, setDirection] = useState("All directions"),
    [selected, setSelected] = useState<string | null>(o.id || null);
  const root = useRef<HTMLDivElement>(null),
    pane = useRef<HTMLDivElement>(null),
    sequence = useRef(12),
    hold = useRef(false);
  useEffect(() => {
    const changed = () => setFullscreen(document.fullscreenElement === root.current);
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !document.fullscreenElement &&
        !root.current?.querySelector("dialog[open]")
      )
        setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", changed);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const toggleFullscreen = async () => {
    if (fullscreen) {
      if (document.fullscreenElement === root.current)
        await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
      return;
    }
    setFullscreen(true);
    try {
      await root.current?.requestFullscreen();
    } catch {
      /* Fixed full-window layout remains available. */
    }
  };
  const arrivals = useRef(new Map<string, number>());
  const before = useRef(new Map<string, { top: number; revision: string }>());
  const rowsRef = useRef<LiveRequest[]>(rows);
  rowsRef.current = rows;
  const seenIdsRef = useRef<Set<string>>(new Set(rows.map((r) => r.id)));
  const dripQueueRef = useRef<LiveRequest[]>([]);
  useEffect(() => {
    if (!fullscreen) {
      setHint(false);
      return;
    }
    if (hintShown.current) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem("lmps.rt.fullscreen.hint") === "shown";
    } catch {}
    hintShown.current = true;
    if (!seen) {
      setHint(true);
      try {
        sessionStorage.setItem("lmps.rt.fullscreen.hint", "shown");
      } catch {}
    }
  }, [fullscreen]);
  hold.current = reading || !!selected || hint;
  const alertReqIdsRef = useRef<Set<string>>(new Set());
  alertReqIdsRef.current = new Set((o.core?.alerts ?? []).map((a) => a.requestId).filter(Boolean));
  const enrichWithAlerts = (events: LiveRequest[]): LiveRequest[] => {
    const alertIds = alertReqIdsRef.current;
    if (!alertIds.size) return events;
    return events.map((row) =>
      alertIds.has(row.id)
        ? { ...row, action: "MONITOR", would: "BLOCK", revision: Math.max(row.revision, 2) }
        : row,
    );
  };
  const capture = () => {
    const positions = new Map<string, { top: number; revision: string }>();
    root.current?.querySelectorAll<HTMLElement>("[data-live-key]").forEach((el) => {
      if (el.getClientRects().length)
        positions.set(el.dataset.liveKey!, {
          top: el.getBoundingClientRect().top,
          revision: el.dataset.revision!,
        });
    });
    before.current = positions;
  };
  const apply = (events: LiveRequest[], markNew = true) => {
    if (!events.length) return;
    const enriched = enrichWithAlerts(events);
    const now = Date.now();
    const known = new Map(rowsRef.current.map((row) => [row.id, row.revision]));
    let hasChange = false;
    for (const row of enriched) {
      seenIdsRef.current.add(row.id);
      const prevRev = known.get(row.id);
      if (prevRev === undefined && row.senderBank !== row.receiverBank) {
        if (markNew && rowsRef.current.length > 0) {
          arrivals.current.set(row.id, now);
        }
        hasChange = true;
      } else if (prevRev !== undefined && row.revision > prevRev) {
        hasChange = true;
      }
    }
    if (!hasChange && rowsRef.current.length > 0) return;
    // Prune arrival markers older than 30s (CSS animation itself finishes cleanly at 5.5s without re-triggering)
    for (const [id, at] of arrivals.current) if (now - at > 30000) arrivals.current.delete(id);
    capture();
    setRows((current) => mergeLiveRows(current, enriched));
  };
  const accept = useRef<(events: LiveRequest[]) => void>(() => {});
  accept.current = (events) => {
    const permitted = events.filter((row) => isMemberRequest(row, authorizedBank));
    if (!permitted.length) return;
    // Initial hydration when list is empty: render immediately without blinking everything as "New"
    if (rowsRef.current.length === 0) {
      apply(permitted, false);
      return;
    }
    const enriched = enrichWithAlerts(permitted);
    const updates: LiveRequest[] = [];
    const fresh: LiveRequest[] = [];
    const currentRev = new Map(rowsRef.current.map((r) => [r.id, r.revision]));
    for (const row of enriched) {
      const prev = currentRev.get(row.id);
      if (prev !== undefined) {
        if (row.revision > prev) updates.push(row);
      } else if (!seenIdsRef.current.has(row.id)) {
        seenIdsRef.current.add(row.id);
        fresh.push(row);
      }
    }
    if (updates.length > 0) {
      if (hold.current) setBuffer((current) => mergeLiveRows(current, updates));
      else apply(updates, false);
    }
    if (fresh.length > 0) {
      // Sort oldest-to-newest so the drip conveyor glides them in chronologically one by one
      fresh.sort((a, b) => a.sequence - b.sequence);
      const mergedQueue = [...dripQueueRef.current, ...fresh];
      // Cap backlog to the 24 newest rows so the live ticker never lags behind real traffic
      dripQueueRef.current = mergedQueue.length > 24 ? mergedQueue.slice(-24) : mergedQueue;
      if (hold.current) {
        setBuffer((current) => mergeLiveRows(current, fresh));
      }
    }
  };
  // Silky drip-queue conveyor: glides 1 new row smoothly every 520ms (no sudden 20-row jump/flicker!)
  useEffect(() => {
    const dripTimer = window.setInterval(() => {
      if (hold.current || dripQueueRef.current.length === 0) return;
      const take = dripQueueRef.current.length > 14 ? 2 : 1;
      const nextBatch = dripQueueRef.current.splice(0, take);
      apply(nextBatch, true);
    }, 520);
    return () => window.clearInterval(dripTimer);
  }, []);
  useEffect(() => {
    if (coreActive && (o.core?.liveStream ?? []).length > 0) {
      accept.current(o.core?.liveStream ?? []);
    }
  }, [coreActive, o.core?.liveStream, o.core?.alerts, authorizedBank]);
  // Continuous 2-second always-live stream poller (keeps syncing even across tab switches, instant catch-up on return)
  useEffect(() => {
    if (!coreActive) return;
    const client = createCorePortalClient("/api/portal/v1");
    let cancelled = false;
    let inFlight = false;
    const poll = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const res = await client.transactionStream();
        if (!cancelled && res && typeof res === "object") {
          const mapped = mapCoreStreamToRequests(res);
          if (mapped.live.length > 0) accept.current(mapped.live);
        }
      } catch {
        // Keep last good live rows on transient poll hiccup
      } finally {
        inFlight = false;
      }
    };
    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 2000);
    const onResume = () => {
      if (!document.hidden) void poll();
    };
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("focus", onResume);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("focus", onResume);
    };
  }, [coreActive, authorizedBank]);
  useEffect(() => {
    if (coreActive || !import.meta.env.DEV) return;
    const settlements = new Set<ReturnType<typeof setTimeout>>();
    const interval = setInterval(() => {
      const n = ++sequence.current;
      accept.current([makeLiveRequest(n)]);
      const timer = setTimeout(() => {
        settlements.delete(timer);
        accept.current([makeLiveRequest(n, true)]);
      }, motion.realtime.settleMs);
      settlements.add(timer);
    }, motion.realtime.intervalMs);
    return () => {
      clearInterval(interval);
      settlements.forEach(clearTimeout);
    };
  }, [coreActive]);
  useGSAP(
    () => {
      const nodes = [...(root.current?.querySelectorAll<HTMLElement>("[data-live-key]") ?? [])];
      const previous = before.current;
      if (!previous.size || document.hidden) return;
      before.current = new Map();
      const media = gsap.matchMedia();
      media.add(motion.media.motion, () => {
        nodes.forEach((el) => {
          if (!el.getClientRects().length) return;
          const old = previous.get(el.dataset.liveKey!);
          const y = old
            ? old.top - el.getBoundingClientRect().top
            : -28;
          if (!old) {
            gsap.fromTo(
              el,
              { y, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.44,
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
            );
          } else if (Math.abs(y) > 1) {
            gsap.fromTo(
              el,
              { y },
              {
                y: 0,
                duration: 0.46,
                ease: "power3.out",
                clearProps: "transform",
              },
            );
          }
        });
      });
    },
    { scope: root, dependencies: [rows] },
  );
  useEffect(() => setSelected(o.id || null), [o.id]);
  const closeDetail = () => {
    setSelected(null);
    if (o.id) o.go("Realtime Monitor");
    if (!reading && buffer.length > 0) {
      apply(buffer);
      setBuffer([]);
    }
  };
  const q = o.search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      isMemberRequest(row, bank) &&
      (direction === "All directions" || liveDirection(row, bank) === direction) &&
      [
        row.id,
        row.ref,
        row.sender,
        row.receiver,
        liveBanks[row.senderBank]?.name ?? row.senderBank,
        liveBanks[row.receiverBank]?.name ?? row.receiverBank,
      ].some((value) => value.toLowerCase().includes(q)),
  );
  const scoped = rows.filter((row) => isMemberRequest(row, bank)),
    record = rows.find(
      (row) =>
        row.id === selected && isMemberRequest(row, authorizedBank) && isMemberRequest(row, bank),
    );
  const resume = () => {
    setReading(false);
    if (pane.current) pane.current.scrollTop = 0;
    apply(buffer);
    setBuffer([]);
  };
  const inspect = (row: LiveRequest) => {
    hold.current = true;
    setSelected(row.id);
  };
  const held = reading || !!selected || hint;
  return (
    <div ref={root} className={`al-page rt-page${fullscreen ? " rt-fullscreen" : ""}`}>
      <div className="rt-heading">
        <header className="rt-page-header" data-portal-reveal>
          <div className="rt-title-block">
            <h1>Realtime Monitor</h1>
          </div>
          <div className="rt-header-actions">
            <Button onClick={toggleFullscreen} aria-pressed={fullscreen}>
              <Icon name={fullscreen ? "compress" : "expand"} size={16} />
              {fullscreen ? "Exit fullscreen" : "Fullscreen mode"}
            </Button>
          </div>
        </header>
      </div>
      <div className="rt-summary" data-portal-reveal>
        <div className="rt-feed-state">
          <span className={held ? "rt-dot rt-dot-paused" : "rt-dot"} />
          <strong>
            {held
              ? "Reading paused"
              : coreActive
                ? "Live feed running"
                : "Mock feed running"}
          </strong>
        </div>
        <div className="rt-mini-metrics">
          {[
            { label: "Retained requests", value: scoped.length, icon: "layers", tone: "primary" },
            {
              label: "Awaiting core",
              value: scoped.filter((row) => row.outcome === "Pending").length,
              icon: "clock",
              tone: "warning",
            },
            {
              label: "Gateway blocks",
              value: scoped.filter((row) => row.action === "BLOCK").length,
              icon: "shield",
              tone: "error",
            },
          ].map((item) => (
            <div key={item.label} className={`al-tone-${item.tone}`}>
              <Icon name={item.icon} size={20} />
              <div>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {fullscreen && (
        <div className="rt-fullscreen-tools" role="group" aria-label="Fullscreen tools">
          <Button aria-label="Exit fullscreen" onClick={toggleFullscreen}>
            <Icon name="compress" size={18} />
          </Button>
        </div>
      )}
      {fullscreen && hint && (
        <FullscreenHint
          dismiss={() => {
            setHint(false);
            if (!reading && !selected) {
              apply(buffer);
              setBuffer([]);
            }
            requestAnimationFrame(() =>
              root.current
                ?.querySelector<HTMLButtonElement>(".rt-fullscreen-tools button:last-child")
                ?.focus(),
            );
          }}
          exit={() => {
            setHint(false);
            void toggleFullscreen();
          }}
        />
      )}
      <section className="rt-feed" aria-label="Realtime transaction feed">
        <div className="rt-toolbar">
          <label className="al-field rt-search">
            <span>Search live requests</span>
            <div>
              <Icon name="search" size={16} />
              <input
                value={o.search}
                onChange={(event) => o.setSearch(event.target.value)}
                placeholder="Reference, request ID, token or bank"
              />
            </div>
          </label>
          {o.person.id !== "MB-03" ? (
            <label className="al-field">
              <span>Member filter</span>
              <select
                aria-label="Member filter"
                value={bank}
                onChange={(event) => {
                  setBank(event.target.value);
                  setDirection("All directions");
                }}
              >
                <option value="All permitted members">All permitted members</option>
                {Object.entries(liveBanks).map(([value, info]) => (
                  <option key={value} value={value}>
                    {info.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="rt-own-bank">
              <small>Your bank</small>
              <BankLogo bank="TEST_A" />
            </div>
          )}
          <label className="al-field">
            <span>Direction</span>
            <select
              aria-label="Direction"
              disabled={bank === "All permitted members"}
              value={direction}
              onChange={(event) => setDirection(event.target.value)}
            >
              {(bank === "All permitted members"
                ? ["All directions"]
                : ["All directions", "Incoming", "Outgoing"]
              ).map((value) => (
                <option key={value} value={value}>
                  {bank === "All permitted members" ? "Cross-bank only" : value}
                </option>
              ))}
            </select>
          </label>
          {!fullscreen && (
            <div className="rt-feed-actions">
              {buffer.length > 0 && (
                <Button
                  aria-label="Show buffered updates"

                  onClick={resume}
                >
                  <Icon name="refresh" size={17} />
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="rt-statusbar" />
        <div
          ref={pane}
          className="rt-scroll"
          onScroll={(event) => {
            if (event.currentTarget.scrollTop > 8) {
              hold.current = true;
              setReading(true);
            } else if (reading) {
              setReading(false);
              if (!selected && buffer.length > 0) {
                apply(buffer);
                setBuffer([]);
              }
            }
          }}
          tabIndex={0}
          aria-label="Scrollable live list"
        >
          <table className="rt-table">
            <caption className="sr-only">Realtime transaction feed</caption>
            <colgroup>
              {[16, 11, 18, 15, 14, 15, 11].map((width, index) => (
                <col key={index} style={{ width: `${width}%` }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {[
                  { label: "Transaction", note: "" },
                  { label: "Time · ICT", note: "" },
                  { label: "Bank route", note: "" },
                  { label: "Amount (LAK)", note: "LAK" },
                  { label: "Gateway decision", note: "" },
                  { label: "Core outcome", note: "Dispatch" },
                  { label: "Should revert", note: "0 / 1" },
                ].map((col) => (
                  <th key={col.label} scope="col">
                    <span>{col.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const isNew = arrivals.current.has(row.id);
                const isRisk = row.action === "MONITOR" || row.action === "BLOCK";
                const rowCls = [
                  selected === row.id ? "rt-selected" : "",
                  isNew ? "rt-is-new" : "",
                  isRisk ? "rt-is-risk" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                <tr
                  key={row.id}
                  data-live-key={`table:${row.id}`}
                  data-revision={row.revision}
                  className={rowCls}
                >
                  <td>
                    <span className="rt-flash" aria-hidden="true" />
                    <button
                      className="rt-reference rt-reference-stacked"
                      onClick={() => inspect(row)}
                    >
                      <span>
                        {row.ref}
                        <span className="rt-new-label">New</span>
                        <Icon name="arrow" size={13} />
                      </span>
                      <small>{row.id}</small>
                    </button>
                  </td>
                  <td className="rt-time">
                    <time dateTime={`2026-12-17T${row.time}+07:00`}>{row.time}</time>
                  </td>
                  <td>
                    <div className="rt-route">
                      <Banks row={row} />
                      {bank !== "All permitted members" && (
                        <span className="rt-direction">{liveDirection(row, bank)}</span>
                      )}
                    </div>
                  </td>
                  <td className="rt-amount">
                    <LiveAmount row={row} />
                  </td>
                  <td>
                    <GatewayState row={row} />
                    <small>
                      {row.mode}
                      {row.mode === "SHADOW" ? " · Would block" : ""}
                    </small>
                  </td>
                  <td>
                    <CoreState row={row} />
                    <small>{dispatchLabel(row.dispatch)}</small>
                  </td>
                  <td className="rt-revert">
                    <span className={row.shouldRevert === 1 ? "rt-revert-one" : "rt-revert-zero"}>
                      {row.shouldRevert}
                    </span>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
          <div className="rt-mobile">
            {visible.map((row) => {
              const isNew = arrivals.current.has(row.id);
              const isRisk = row.action === "MONITOR" || row.action === "BLOCK";
              const cardCls = [isNew ? "rt-is-new" : "", isRisk ? "rt-is-risk" : ""].filter(Boolean).join(" ");
              return (
              <article key={row.id} data-live-key={`card:${row.id}`} data-revision={row.revision} className={cardCls}>
                <span className="rt-flash" aria-hidden="true" />
                <div className="rt-mobile-top">
                  <button
                    className="rt-reference rt-reference-stacked"
                    onClick={() => inspect(row)}
                  >
                    <span>
                      {row.ref}
                      <span className="rt-new-label">New</span>
                      <Icon name="arrow" size={13} />
                    </span>
                    <small>{row.id}</small>
                  </button>
                  <time>{row.time} ICT</time>
                </div>
                <div className="rt-mobile-route">
                  <Banks row={row} />
                  {bank !== "All permitted members" && (
                    <span className="rt-direction">{liveDirection(row, bank)}</span>
                  )}
                </div>
                <LiveAmount row={row} />
                <div className="rt-mobile-states">
                  <div>
                    <small>Gateway decision</small>
                    <GatewayState row={row} />
                    <small>
                      {row.mode}
                      {row.mode === "SHADOW" ? " · Would block" : ""}
                    </small>
                  </div>
                  <div>
                    <small>Core outcome</small>
                    <CoreState row={row} />
                    <small>{dispatchLabel(row.dispatch)}</small>
                  </div>
                  <div>
                    <small>Should revert</small>
                    <strong className={row.shouldRevert === 1 ? "rt-revert-one" : "rt-revert-zero"}>
                      {row.shouldRevert}
                    </strong>
                  </div>
                </div>
              </article>
              );
            })}
          </div>
          {!visible.length && (
            <div className="rt-empty">
              <Icon name="search" size={26} />
              <h2>No matching live requests</h2>
            </div>
          )}
        </div>
        <footer className="rt-footer">
          <span>
            {visible.length} visible · {scoped.length} retained
          </span>
          <span>
            {fullscreen ? (
              <>Mock only · Max {RT_LIMIT}</>
            ) : (
              <>Retained window limit: {RT_LIMIT} requests · Mock only</>
            )}
          </span>
        </footer>
      </section>

      {selected && (
        <Dialog title="Live request detail" close={closeDetail}>
          {record ? (
            <div className="grid gap-4">
              <Banks row={record} />
              <Facts
                items={[
                  ["Request ID", record.id],
                  ["Reference", record.ref],
                  ["Direction", liveDirection(record, bank)],
                  ["Sender", record.sender],
                  ["Recipient", record.receiver],
                  ["Amount", money(record)],
                  ["Gateway action", record.action],
                  ["Execution mode", record.mode],
                  ["Shadow signal", record.would],
                  ["Dispatch", record.dispatch],
                  ["Core outcome", record.outcome],
                  ["Received", `${record.time} ICT`],
                  ["Updated", `${record.updated} ICT`],
                  ["Event revision", String(record.revision)],
                  [
                    "Should revert",
                    record.shouldRevert === undefined
                      ? "Not supplied"
                      : String(record.shouldRevert),
                  ],
                  [
                    "Flag interpretation",
                    "Synthetic source flag; not confirmation of returned funds",
                  ],
                ]}
              />

              <Button onClick={closeDetail}>Close detail</Button>
            </div>
          ) : (
            <p>Record unavailable in this scope</p>
          )}
        </Dialog>
      )}
    </div>
  );
}
