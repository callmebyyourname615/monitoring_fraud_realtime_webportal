import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from "react";
import { ownerName } from "./alert-data";
import { AlertCard as Card, AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import { rules } from "./demo-data";
import { canManageLists, listDate } from "./list-data";
import "./lists.css";
import type { Ops } from "./operations";
import {
  initialPolicyFilters,
  policyActionLabels,
  policyTone,
  scopedPolicies,
  type PolicyAction,
  type PolicyFilters,
  type PolicyRecord,
} from "./policy-data";
import PolicyDetail from "./policy-detail";
import PolicyDialog from "./policy-dialog";
import "./policy.css";
import { Button, Dialog, Facts, Icon, PageTitle } from "./portal-ui";

const readiness = (rule: string[]) =>
  rule[2].startsWith("Disabled")
    ? "Disabled"
    : rule[2].startsWith("Awaiting")
      ? "Needs member data"
      : "Illustrative inputs";

export default function RulesPolicies({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: PolicyFilters;
  setFilters: Dispatch<SetStateAction<PolicyFilters>>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(o.id);
  const returning = useRef<{ id: string; scroll: number } | null>(null);
  const [action, setAction] = useState<PolicyAction | null>(null);
  const [rule, setRule] = useState<string[] | null>(null);
  const liveCore = Boolean(o.core?.active);
  const permitted = liveCore
    ? (o.core?.policies ?? []).filter(
        (policy) => o.scope === "All permitted members" || policy.member === o.scope,
      )
    : scopedPolicies(o.scope);
  const ruleSource = liveCore ? (o.core?.rules ?? []) : rules;
  const record = permitted.find((p) => p.id === o.id);
  const manage = canManageLists(o.person);
  const q = o.search.trim().toLowerCase();
  const matched = permitted
    .filter(
      (p) =>
        [p.id, p.title, p.member, p.owner, ...p.rules].join(" ").toLowerCase().includes(q) &&
        (filters.status === "All states" || p.status === filters.status),
    )
    .sort((a, b) =>
      filters.sort === "id" ? a.id.localeCompare(b.id) : b.updatedAt.localeCompare(a.updatedAt),
    );
  const signals = ruleSource.filter(
    (r) =>
      r.join(" ").toLowerCase().includes(q) &&
      (filters.readiness === "All readiness" || readiness(r) === filters.readiness),
  );
  const history = matched
    .flatMap((p) =>
      p.history.map((event, index) => ({ ...event, id: `${p.id}-${index}`, policy: p })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  const update = (key: keyof PolicyFilters, value: string) =>
    setFilters((p) => ({ ...p, [key]: value }));
  const reset = () => {
    o.setSearch("");
    setFilters({ ...initialPolicyFilters, tab: filters.tab });
  };
  const metric = (status: string) => {
    o.setSearch("");
    setFilters({ ...initialPolicyFilters, status });
  };
  const open = (event: MouseEvent<HTMLAnchorElement>, p: PolicyRecord) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    returning.current = { id: p.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
    o.go("Rules & policies", p.id);
  };
  const reference = (p: PolicyRecord) => (
    <a
      href={`#rules-policies/${p.id}`}
      data-policy-link={p.id}
      className="ls-reference"
      onClick={(e) => open(e, p)}
    >
      {p.id}
      <Icon name="arrow" size={14} />
    </a>
  );
  useEffect(() => {
    setAction(null);
    setRule(null);
  }, [o.id, o.scope]);
  useLayoutEffect(() => {
    const saved = previous.current && !o.id ? returning.current : null;
    previous.current = o.id;
    if (!saved) return;
    let observer: MutationObserver | undefined;
    let frame = 0;
    let attempts = 0;
    const restore = () => {
      const link = [
        ...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-policy-link]") ?? []),
      ].find((el) => el.dataset.policyLink === saved.id && el.getClientRects().length);
      if (link && getComputedStyle(link).visibility === "hidden" && attempts++ < 120) {
        frame = requestAnimationFrame(restore);
        return;
      }
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      link?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(() => {
      const blocked = root.current?.closest('[aria-busy="true"]');
      if (!blocked) {
        restore();
        return;
      }
      observer = new MutationObserver(() => {
        if (blocked.getAttribute("aria-busy") !== "true") {
          observer?.disconnect();
          frame = requestAnimationFrame(restore);
        }
      });
      observer.observe(blocked, { attributes: true, attributeFilter: ["aria-busy"] });
    });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [o.id]);
  return (
    <div className="al-page ls-page pl-page workspace-minimal" ref={root}>
      {o.id ? (
        record ? (
          <PolicyDetail key={record.id} o={o} record={record} manage={manage} action={setAction} />
        ) : (
          <div className="al-card al-unavailable">
            <Icon name="shield" size={28} />
            <h1>Record unavailable in this scope</h1>
            <Button onClick={() => o.go("Rules & policies")}>Return to policy library</Button>
          </div>
        )
      ) : (
        <>
          <PageTitle
            title="Rules & policies"
            action={
              manage && (
                <Button primary onClick={() => setAction("draft")}>
                  <Icon name="file" size={16} />
                  Preview new draft
                </Button>
              )
            }
          />

          <div className="al-metrics" data-portal-reveal>
            {[
              {
                label: "Policy versions",
                status: "All states",
                tone: "neutral",
                icon: "layers",
                note: "Within the selected member scope",
              },
              {
                label: "Approved baseline",
                status: "Approved",
                tone: "success",
                icon: "check",
                note: "Stored decision reference",
              },
              {
                label: "Draft candidates",
                status: "Draft",
                tone: "primary",
                icon: "file",
                note: "Independent review not requested",
              },
              {
                label: "Under review",
                status: "Under review",
                tone: "warning",
                icon: "clock",
                note: "No enforcement changes",
              },
            ].map((item) => (
              <button
                key={item.label}
                className={`al-metric al-tone-${item.tone}`}
                onClick={() => metric(item.status)}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>
                  {
                    permitted.filter(
                      (p) => item.status === "All states" || p.status === item.status,
                    ).length
                  }
                </strong>
              </button>
            ))}
          </div>

          <Card title="Policy library">
            <nav className="ls-views" aria-label="Policy library views">
              {["Policies", "Rules", "Version history"].map((tab) => (
                <button
                  key={tab}
                  aria-current={filters.tab === tab ? "page" : undefined}
                  onClick={() => update("tab", tab)}
                >
                  {tab}
                  <span>
                    {tab === "Rules"
                      ? rules.length
                      : tab === "Policies"
                        ? permitted.length
                        : permitted.reduce((n, p) => n + p.history.length, 0)}
                  </span>
                </button>
              ))}
            </nav>
            <div className="ls-filters">
              <label className="al-field ls-search">
                <span>{filters.tab === "Rules" ? "Search signals" : "Search policies"}</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    value={o.search}
                    onChange={(e) => o.setSearch(e.target.value)}
                    placeholder={
                      filters.tab === "Rules"
                        ? "Signal ID, name or requirement"
                        : "Policy ID, title, owner or signal"
                    }
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member scope</span>
                <select value={o.scope} onChange={(e) => o.changeScope(e.target.value)}>
                  {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              {filters.tab === "Rules" ? (
                <label className="al-field">
                  <span>Data readiness</span>
                  <select
                    value={filters.readiness}
                    onChange={(e) => update("readiness", e.target.value)}
                  >
                    {["All readiness", "Illustrative inputs", "Needs member data", "Disabled"].map(
                      (value) => (
                        <option key={value}>{value}</option>
                      ),
                    )}
                  </select>
                </label>
              ) : (
                <label className="al-field">
                  <span>Policy status</span>
                  <select value={filters.status} onChange={(e) => update("status", e.target.value)}>
                    {["All states", "Approved", "Draft", "Under review"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="al-field">
                <span>Sort policies</span>
                <select value={filters.sort} onChange={(e) => update("sort", e.target.value)}>
                  <option value="updated">Recently updated</option>
                  <option value="id">Policy ID</option>
                </select>
              </label>
            </div>
            <div className="pl-result">
              <span>
                {filters.tab === "Rules" ? signals.length : matched.length} matching{" "}
                {filters.tab === "Rules" ? "signals" : "policies"}
              </span>
              <Button onClick={reset}>Reset filters</Button>
            </div>
            {filters.tab === "Policies" && (
              <>
                {matched.length ? (
                  <>
                    <div className="pl-table-wrap">
                      <table className="pl-table">
                        <thead>
                          <tr>
                            {[
                              "Policy / revision",
                              "Status",
                              "Scope",
                              "Owner / reviewer",
                              "Signals",
                              "Updated",
                            ].map((label) => (
                              <th key={label} scope="col">
                                {label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {matched.map((p) => (
                            <tr key={p.id}>
                              <td>
                                {reference(p)}
                                <strong>{p.title}</strong>
                                <small>Revision {p.revision}</small>
                              </td>
                              <td>
                                <Pill
                                  tone={policyTone(p.status)}
                                  icon={p.status === "Approved" ? "check" : "file"}
                                >
                                  {p.status}
                                </Pill>
                              </td>
                              <td>
                                <Pill>{p.member}</Pill>
                              </td>
                              <td>
                                <strong>{ownerName(p.owner)}</strong>
                                <small>
                                  {p.reviewer === "Unassigned"
                                    ? "Awaiting reviewer"
                                    : ownerName(p.reviewer)}
                                </small>
                              </td>
                              <td>{p.rules.join(" · ")}</td>
                              <td>
                                <time>{listDate(p.updatedAt, true)}</time>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="pl-mobile-list">
                      {matched.map((p) => (
                        <article key={p.id}>
                          {reference(p)}
                          <Pill tone={policyTone(p.status)}>{p.status}</Pill>
                          <h3>{p.title}</h3>
                          <p>
                            {p.member} · Revision {p.revision}
                          </p>
                          <small>{listDate(p.updatedAt, true)}</small>
                        </article>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="al-unavailable">
                    <Icon name="search" size={26} />
                    <h3>No matching policies</h3>
                    <Button onClick={reset}>Reset filters</Button>
                  </div>
                )}
              </>
            )}
            {filters.tab === "Rules" && (
              <>
                <div className="pl-rule-bindings">
                  {signals.map((r) => (
                    <article key={r[0]}>
                      <button className="ls-reference" onClick={() => setRule(r)}>
                        {r[0]}
                        <Icon name="arrow" size={13} />
                      </button>
                      <div>
                        <h3>{r[1]}</h3>
                        <p>{r[2]}</p>
                      </div>
                      <Pill
                        tone={
                          readiness(r) === "Disabled"
                            ? "neutral"
                            : readiness(r) === "Needs member data"
                              ? "warning"
                              : "primary"
                        }
                      >
                        {readiness(r)}
                      </Pill>
                    </article>
                  ))}
                </div>
                {!signals.length && <p className="al-unavailable">No matching signals</p>}
              </>
            )}
            {filters.tab === "Version history" && (
              <ol className="ls-timeline">
                {history.map((event) => (
                  <li key={event.id}>
                    <time>
                      {event.at.slice(11, 16)}
                      <small>{listDate(event.at)}</small>
                    </time>
                    <i>
                      <Icon name="file" size={16} />
                    </i>
                    <div>
                      {reference(event.policy)}
                      <h3>{event.title}</h3>
                      <p>{event.text}</p>
                      <span>{ownerName(event.actor)}</span>
                    </div>
                  </li>
                ))}
                {!history.length && <li>No matching policy history</li>}
              </ol>
            )}
          </Card>
        </>
      )}
      {action && (
        <PolicyDialog
          kind={action}
          record={record}
          scope={o.scope}
          close={() => setAction(null)}
          preview={() => {
            setAction(null);
            o.announce(
              `${policyActionLabels[action]} preview only. No policy or gateway decisions were changed.`,
              "info",
            );
          }}
        />
      )}
      {rule && (
        <Dialog title={`${rule[0]} · Signal preview`} close={() => setRule(null)}>
          <div className="grid gap-4">
            <h3 className="font-bold">{rule[1]}</h3>
            <Facts
              items={[
                ["Data requirement", rule[2]],
                ["Readiness", readiness(rule)],
                ["Activation", "No enforcement changes"],
                ["Catalog scope", "Shared signal definition"],
              ]}
            />
            <Button onClick={() => setRule(null)}>Done</Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
