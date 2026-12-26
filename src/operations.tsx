import {
  lazy,
  Suspense,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { Skeleton } from "./animation";
import { canSee, requests, type Person, type Request, type Store } from "./demo-data";
import { Button, Dialog, field, Icon, linkStyle, PageTitle } from "./portal-ui";
import Workspaces from "./workspaces";

import { initialAccessFilters } from "./access-data";
import { initialAccountFilters } from "./account-data";
import { initialAlertFilters } from "./alert-data";
import { initialAppealFilters } from "./appeal-data";
import { initialApprovalFilters } from "./approval-data";
import { initialAuditFilters } from "./audit-data";
import { initialCaseFilters } from "./case-data";
import { initialHealthFilters } from "./health-data";
import { initialLabelFilters } from "./label-data";
import { initialListFilters } from "./list-data";
import { initialLatencyFilters } from "./latency-data";
import { initialReportingFilters } from "./reporting-data";
import { initialNotificationFilters } from "./notification-data";
import { initialDeliveryFilters } from "./delivery-data";
import { createWhatsAppDemoService } from "./whatsapp-demo";
import { canManageWhatsApp } from "./whatsapp-service";
import { initialUserFilters, type UserCommand, type UserDirectory } from "./user-data";
import { initialBankFilters } from "./member-bank-data";
import { initialModelFilters } from "./model-data";
import { initialPolicyFilters } from "./policy-data";
import { initialReconciliationFilters } from "./reconciliation-data";
import { initialRelationshipFilters } from "./relationship-data";
import { initialReportFilters } from "./report-data";
import { initialReversalFilters } from "./reversal-data";
import { initialSimulationFilters } from "./simulation-data";
import type { ToastTone } from "./toast";
import { initialTransactionFilters } from "./transaction-state";
import type { CorePortalConnectionState } from "./core-adapter/use-core-portal";

const Overview = lazy(() => import("./overview"));
const RealtimeMonitor = lazy(() => import("./realtime-monitor"));
const MonitorsMember = lazy(() => import("./monitors-member"));
const Transactions = lazy(() => import("./transactions"));
const Alerts = lazy(() => import("./alerts"));
const Cases = lazy(() => import("./cases"));
const Reconciliation = lazy(() => import("./reconciliation"));
const Appeals = lazy(() => import("./appeals"));
const Accounts = lazy(() => import("./accounts"));
const Relationships = lazy(() => import("./relationships"));
const Lists = lazy(() => import("./lists"));
const RulesPolicies = lazy(() => import("./rules-policies"));
const Simulations = lazy(() => import("./simulations"));
const Approvals = lazy(() => import("./approvals"));
const MemberReports = lazy(() => import("./member-reports"));
const Labels = lazy(() => import("./labels"));
const Health = lazy(() => import("./health"));
const Models = lazy(() => import("./models"));
const Access = lazy(() => import("./access"));
const Audit = lazy(() => import("./audit"));
const Reversals = lazy(() => import("./reversals"));
const LatencyMonitor = lazy(() => import("./latency-monitor"));
const MemberBanks = lazy(() => import("./member-banks"));
const ReportsAnalytics = lazy(() => import("./reports-analytics"));
const Notifications = lazy(() => import("./notifications"));
const UserManagement = lazy(() => import("./user-management"));
const AlertDelivery = lazy(() => import("./alert-delivery"));
const WhatsApp = lazy(() => import("./whatsapp"));

type Props = {
  page: string;
  id: string;
  group: string;
  person: Person;
  scope: string;
  search: string;
  setSearch: (s: string) => void;
  go: (page: string, id?: string) => void;
  store: Store;
  setStore: Dispatch<SetStateAction<Store>>;
  notificationRead: string[];
  onNotificationReadChange: (ids: string[], read: boolean) => void;
  userDirectory: UserDirectory;
  onUserCommand: (command: UserCommand) => { error?: string; id?: string };
  announce: (s: string, tone?: ToastTone) => void;
  changeScope: (s: string) => void;
  observationWindow: string;
  onObservationWindowChange: (value: string) => void;
  core?: CorePortalConnectionState;
};
export type FormField = {
  name: string;
  label: string;
  options?: string[];
  value?: string;
  required?: boolean;
};
export type FormConfig = {
  title: string;
  submit: string;
  fields: FormField[];
  run: (values: Record<string, string>) => string | void;
};
export type Ops = Props & {
  rows: Request[];
  allRows: Request[];
  internal: boolean;
  write: boolean;
  inA: boolean;
  matched: (...v: string[]) => boolean;
  link: (title: string, dest: string, id?: string) => ReactNode;
  update: (
    event: string,
    entity: string,
    reason: string,
    fn: (s: Store) => Store,
    member?: string,
    result?: string,
  ) => void;
  form: (f: FormConfig) => void;
};
const descriptions: Record<string, string> = {
  Overview: "Review payment gateway activity and the exceptions that need follow-up.",
  Transactions: "Inspect effective actions, shadow evaluations, and reviewed evidence.",
  Reconciliation: "Follow unresolved dispatch outcomes without resending a payment.",
  Alerts: "Triage committed fraud and operational alerts from the demo inbox.",
  Cases: "Coordinate investigations and preserve the evidence trail.",
  Appeals: "Review member-reported false blocks without altering original decisions.",
  Accounts: "Look up tokenized accounts and review in-scope activity.",
  Relationships: "Explore directed request evidence without inferring responsibility.",
  Lists: "Review watch entries and authorized restrictions separately.",
  "Rules & policies": "Compare candidate signals and versioned decision policies.",
  Simulations: "Compare stored outcomes in a bounded, read-only fixture.",
  Approvals: "Track independent review of fictional changes.",
  "Member reports": "Review member reporting readiness and a synthetic intake batch.",
  Labels: "Verify and revise outcomes without changing the gateway record.",
  Models: "Inspect evidence readiness and limitations before any promotion.",
  "Health & rollout": "Inspect dependency coverage, incident drills, and rollout readiness.",
  Access: "Review the fictional access matrix and privileged grants.",
  Audit: "Trace local demo actions in a read-only chronology.",
};
export const wrapping = "grid gap-[var(--layout-grid-gap)] min-[1100px]:grid-cols-2";
export const content = "p-4 sm:p-5";
export const unavailable = <div className="p-5 text-sub">Record unavailable in this scope</div>;
export function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-control border border-focus-ring/25 bg-focus-ring/8 px-3.5 py-3 text-sub">
      <Icon name="info" size={17} className="mt-0.5 text-focus-ring" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}
export function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

export default function Operations(p: Props) {
  const [whatsAppDemo] = useState(() =>
    import.meta.env.DEV ? createWhatsAppDemoService(p.scope, canManageWhatsApp(p.person.id)) : null,
  );
  const [form, setForm] = useState<FormConfig | null>(null);
  const [error, setError] = useState("");
  const [transactionFilters, setTransactionFilters] = useState(initialTransactionFilters);
  const [alertFilters, setAlertFilters] = useState(initialAlertFilters);
  const [caseFilters, setCaseFilters] = useState(initialCaseFilters);
  const [reconciliationFilters, setReconciliationFilters] = useState(initialReconciliationFilters);
  const [appealFilters, setAppealFilters] = useState(initialAppealFilters);
  const [accountFilters, setAccountFilters] = useState(initialAccountFilters);
  const [relationshipFilters, setRelationshipFilters] = useState(initialRelationshipFilters);
  const [listFilters, setListFilters] = useState(initialListFilters);
  const [policyFilters, setPolicyFilters] = useState(initialPolicyFilters);
  const [simulationFilters, setSimulationFilters] = useState(initialSimulationFilters);
  const [approvalFilters, setApprovalFilters] = useState(initialApprovalFilters);
  const [reportFilters, setReportFilters] = useState(initialReportFilters);
  const [labelFilters, setLabelFilters] = useState(initialLabelFilters);
  const [healthFilters, setHealthFilters] = useState(initialHealthFilters);
  const [modelFilters, setModelFilters] = useState(initialModelFilters);
  const [accessFilters, setAccessFilters] = useState(initialAccessFilters);
  const [auditFilters, setAuditFilters] = useState(initialAuditFilters);
  const [reversalFilters, setReversalFilters] = useState(() => ({
    ...initialReversalFilters,
    bank: p.scope,
  }));
  const [bankFilters, setBankFilters] = useState(() => ({ ...initialBankFilters, bank: p.scope }));
  const [latencyFilters, setLatencyFilters] = useState(() => ({
    ...initialLatencyFilters,
    bank: p.scope,
  }));
  const [reportingFilters, setReportingFilters] = useState(initialReportingFilters);
  const [notificationFilters, setNotificationFilters] = useState(initialNotificationFilters);
  const [userFilters, setUserFilters] = useState(initialUserFilters);
  const [deliveryFilters, setDeliveryFilters] = useState(initialDeliveryFilters);
  const window = p.observationWindow;
  const setWindow = p.onObservationWindowChange;
  const rowSource = p.core?.active ? p.core.transactions : requests;
  const allRows = rowSource.filter(
    (r) =>
      (p.scope === "All permitted members" || r.member === p.scope) &&
      canSee(p.person, "Transactions"),
  );
  const rows = p.core?.active
    ? allRows
    : allRows.filter((r) => window !== "10:04–10:15 ICT" || r.time >= "10:04:00");
  const q = p.search.trim().toLowerCase();
  const internal = p.person.id !== "MB-03";
  const write = !["AU-06", "ML-04", "SR-05"].includes(p.person.id);
  const inA = p.scope !== "TEST_B";
  const matched = (...v: string[]) => v.some((x) => x.toLowerCase().includes(q));
  const link = (title: string, dest: string, id?: string) =>
    canSee(p.person, dest) ? (
      <button className={linkStyle} onClick={() => p.go(dest, id)}>
        {title}
      </button>
    ) : (
      <span>{title}</span>
    );
  const update: Ops["update"] = (
    event,
    entity,
    reason,
    fn,
    member = "TEST_A",
    result = "Recorded",
  ) => {
    p.setStore((s) => {
      const next = fn(s);
      if (next === s) return s;
      return {
        ...next,
        audit: [
          ...next.audit,
          {
            id: `AUD-${next.audit.length + 1}`,
            actor: p.person.id,
            role: p.person.role,
            event,
            entity,
            member,
            result,
            reason,
          },
        ],
      };
    });
    p.announce(`${event}: ${entity}.`, result === "Denied" ? "warning" : "success");
  };
  const o: Ops = {
    ...p,
    rows,
    allRows,
    internal,
    write,
    inA,
    matched,
    link,
    update,
    form: (f) => {
      setError("");
      setForm(f);
    },
  };
  const { page, go } = p;
  const show = (quick: string) => {
    p.setSearch("");
    setTransactionFilters({ ...initialTransactionFilters, quick });
    go("Transactions");
  };
  const scopeOptions = p.core?.active
    ? ["All permitted members", ...Array.from(new Set(p.core.members))]
    : ["All permitted members", "TEST_A", "TEST_B"];
  const snap = (
    <div className="flex flex-wrap items-end justify-between gap-2 rounded-control border border-line bg-panel/50 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sub">
        <span className="flex items-center gap-1.5 font-bold text-focus-ring">
          <Icon name="layers" size={15} />
          {p.core?.active ? "Core connection" : "Operations demo"}
        </span>
        <span>{p.scope}</span>
        {p.core?.active ? (
          <span>{p.core.loaded ? "Connected" : "Unavailable"}</span>
        ) : (
          <>
            <span>17 Dec 2026 · 10:15 ICT</span>
            <span>Fixed demo snapshot</span>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {p.core?.active && (
          <Button onClick={p.core.refresh}>
            <Icon name="refresh" size={15} />
          </Button>
        )}
        {internal && (
          <select
            className={`${field} w-auto max-w-full`}
            aria-label="Member scope"
            value={p.scope}
            onChange={(e) => p.changeScope(e.target.value)}
          >
            {scopeOptions.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
        <select
          className={`${field} w-auto max-w-full`}
          aria-label="Observation window"
          value={window}
          onChange={(e) => setWindow(e.target.value)}
        >
          {["09:15–10:15 ICT", "10:04–10:15 ICT"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
    </div>
  );
  const renderWorkspaceTabs = (
    items: { page: string; icon: string; count?: number }[],
    current: string,
  ) => (
    <div
      role="tablist"
      className="mb-4 flex flex-wrap items-center gap-1.5 border-b border-edge pb-3"
    >
      {items.map((item) => {
        const activeTab = current === item.page;
        return (
          <button
            key={item.page}
            type="button"
            role="tab"
            aria-selected={activeTab}
            onClick={() => go(item.page)}
            className={`inline-flex items-center gap-2 rounded-control border px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab
                ? "border-focus-ring/50 bg-focus-ring/12 text-ink"
                : "border-transparent bg-transparent text-sub hover:border-line hover:bg-panel/60 hover:text-ink"
            }`}
          >
            <Icon name={item.icon} size={15} />
            <span>{item.page}</span>
            {typeof item.count === "number" && (
              <span className="rounded-full bg-line/80 px-2 py-0.5 text-xs font-bold text-sub">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
  const openAlertsCount = p.core?.active
    ? p.core.alerts.filter(
        (a) =>
          (p.scope === "All permitted members" || a.member === p.scope) &&
          p.core!.alertStates[a.id] !== "Closed",
      ).length
    : undefined;
  const openCasesCount = p.store.cases.filter(
    (c) =>
      c.status !== "Resolved" && (p.scope === "All permitted members" || c.member === p.scope),
  ).length;
  const deliveriesCount = p.core?.active ? p.core.deliveries.length : undefined;

  let view: ReactNode;
  if (page === "Realtime Monitor") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading realtime monitor" className="grid gap-6">
            <Skeleton className="h-24" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <RealtimeMonitor o={o} />
      </Suspense>
    );
  } else if (page === "Monitors Member") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading member monitor" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <MonitorsMember o={o} />
      </Suspense>
    );
  } else if (page === "Overview") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading overview" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-36" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Overview o={o} timeWindow={window} setTimeWindow={setWindow} show={show} />
      </Suspense>
    );
  } else if (page === "WhatsApp") {
    return (
      <>
        {canSee(p.person, "Alert Delivery Monitoring") &&
          renderWorkspaceTabs(
            [
              { page: "WhatsApp", icon: "whatsapp" },
              { page: "Alert Delivery Monitoring", icon: "activity", count: deliveriesCount },
            ],
            "WhatsApp",
          )}
        <Suspense
          fallback={
            <div aria-busy="true" aria-label="Loading WhatsApp settings">
              <Skeleton className="h-96" />
            </div>
          }
        >
          <WhatsApp o={o} demo={whatsAppDemo} />
        </Suspense>
      </>
    );
  } else if (page === "User Management") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading user management" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <UserManagement o={o} filters={userFilters} setFilters={setUserFilters} />
      </Suspense>
    );
  } else if (page === "Alert Delivery Monitoring") {
    return (
      <>
        {canSee(p.person, "WhatsApp") &&
          renderWorkspaceTabs(
            [
              { page: "WhatsApp", icon: "whatsapp" },
              { page: "Alert Delivery Monitoring", icon: "activity", count: deliveriesCount },
            ],
            "Alert Delivery Monitoring",
          )}
        <Suspense
          fallback={
            <div aria-busy="true" aria-label="Loading alert deliveries" className="grid gap-6">
              <Skeleton className="h-20" />
              <Skeleton className="h-28" />
              <Skeleton className="h-96" />
            </div>
          }
        >
          <AlertDelivery o={o} filters={deliveryFilters} setFilters={setDeliveryFilters} />
        </Suspense>
      </>
    );
  } else if (page === "Notifications") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading notifications" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Notifications o={o} filters={notificationFilters} setFilters={setNotificationFilters} />
      </Suspense>
    );
  } else if (page === "Reports & Analytics") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading reports and analytics" className="grid gap-6">
            <Skeleton className="h-24" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <ReportsAnalytics o={o} filters={reportingFilters} setFilters={setReportingFilters} />
      </Suspense>
    );
  } else if (page === "Transactions") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading transactions" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Transactions o={o} filters={transactionFilters} setFilters={setTransactionFilters} />
      </Suspense>
    );
  } else if (page === "Alerts") {
    return (
      <>
        {canSee(p.person, "Cases") &&
          renderWorkspaceTabs(
            [
              { page: "Alerts", icon: "bell", count: openAlertsCount },
              { page: "Cases", icon: "briefcase", count: openCasesCount },
            ],
            "Alerts",
          )}
        <Suspense
          fallback={
            <div aria-busy="true" aria-label="Loading alerts" className="grid gap-6">
              <Skeleton className="h-20" />
              <Skeleton className="h-28" />
              <Skeleton className="h-80" />
            </div>
          }
        >
          <Alerts o={o} filters={alertFilters} setFilters={setAlertFilters} />
        </Suspense>
      </>
    );
  } else if (page === "Cases") {
    return (
      <>
        {canSee(p.person, "Alerts") &&
          renderWorkspaceTabs(
            [
              { page: "Alerts", icon: "bell", count: openAlertsCount },
              { page: "Cases", icon: "briefcase", count: openCasesCount },
            ],
            "Cases",
          )}
        <Suspense
          fallback={
            <div aria-busy="true" aria-label="Loading cases" className="grid gap-6">
              <Skeleton className="h-20" />
              <Skeleton className="h-28" />
              <Skeleton className="h-96" />
            </div>
          }
        >
          <Cases o={o} filters={caseFilters} setFilters={setCaseFilters} />
        </Suspense>
      </>
    );
  } else if (page === "Reconciliation") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading reconciliation" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Reconciliation
          o={o}
          filters={reconciliationFilters}
          setFilters={setReconciliationFilters}
        />
      </Suspense>
    );
  } else if (page === "Appeals") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading appeals" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Appeals o={o} filters={appealFilters} setFilters={setAppealFilters} />
      </Suspense>
    );
  } else if (page === "Accounts") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading accounts" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Accounts o={o} filters={accountFilters} setFilters={setAccountFilters} />
      </Suspense>
    );
  } else if (page === "Relationships") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading relationships" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Relationships o={o} filters={relationshipFilters} setFilters={setRelationshipFilters} />
      </Suspense>
    );
  } else if (page === "Lists") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading lists" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Lists o={o} filters={listFilters} setFilters={setListFilters} />
      </Suspense>
    );
  } else if (page === "Rules & policies") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading policies" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <RulesPolicies o={o} filters={policyFilters} setFilters={setPolicyFilters} />
      </Suspense>
    );
  } else if (page === "Simulations") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading simulations" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Simulations o={o} filters={simulationFilters} setFilters={setSimulationFilters} />
      </Suspense>
    );
  } else if (page === "Approvals") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading approvals" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Approvals o={o} filters={approvalFilters} setFilters={setApprovalFilters} />
      </Suspense>
    );
  } else if (page === "Member reports") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading member reports" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <MemberReports o={o} filters={reportFilters} setFilters={setReportFilters} />
      </Suspense>
    );
  } else if (page === "Labels") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading labels" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Labels o={o} filters={labelFilters} setFilters={setLabelFilters} />
      </Suspense>
    );
  } else if (page === "Health & rollout") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading service health" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Health o={o} filters={healthFilters} setFilters={setHealthFilters} />
      </Suspense>
    );
  } else if (page === "Reversal Monitoring") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading reversals" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Reversals o={o} filters={reversalFilters} setFilters={setReversalFilters} />
      </Suspense>
    );
  } else if (page === "Member Bank Monitoring") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading member banks" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <MemberBanks
          o={o}
          filters={bankFilters}
          setFilters={setBankFilters}
          onOpenReversal={(id, bank) => {
            if (!canSee(p.person, "Reversal Monitoring")) return;
            setReversalFilters({
              ...initialReversalFilters,
              bank: p.person.id === "MB-03" ? "TEST_A" : bank,
            });
            p.setSearch("");
            go("Reversal Monitoring", id);
          }}
        />
      </Suspense>
    );
  } else if (page === "SLA & Latency Monitoring") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading latency monitoring" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <LatencyMonitor o={o} filters={latencyFilters} setFilters={setLatencyFilters} />
      </Suspense>
    );
  } else if (page === "Models") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading models" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Models o={o} filters={modelFilters} setFilters={setModelFilters} />
      </Suspense>
    );
  } else if (page === "Access") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading access" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Access o={o} filters={accessFilters} setFilters={setAccessFilters} />
      </Suspense>
    );
  } else if (page === "Audit") {
    return (
      <Suspense
        fallback={
          <div aria-busy="true" aria-label="Loading audit" className="grid gap-6">
            <Skeleton className="h-20" />
            <Skeleton className="h-28" />
            <Skeleton className="h-96" />
          </div>
        }
      >
        <Audit o={o} filters={auditFilters} setFilters={setAuditFilters} />
      </Suspense>
    );
  } else view = <Workspaces o={o} />;
  return (
    <div className="grid gap-[var(--layout-grid-gap)]">
      <PageTitle title={page} />
      {snap}
      {view}
      {form && (
        <Dialog
          title={form.title}
          close={() => {
            if (!error || globalThis.confirm("Discard the unsaved form?")) setForm(null);
          }}
        >
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const values = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<
                string,
                string
              >;
              const message = form.run(
                Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])),
              );
              if (message) setError(message);
              else setForm(null);
            }}
          >
            {form.fields.map((f) => (
              <label key={f.name} className="text-sub">
                <span className="mb-1 block">
                  {f.label}
                  {f.required !== false ? " *" : ""}
                </span>
                {f.options ? (
                  <select
                    className={field}
                    name={f.name}
                    defaultValue={f.value ?? f.options[0]}
                    required={f.required !== false}
                  >
                    {f.options.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className={field}
                    name={f.name}
                    defaultValue={f.value}
                    required={f.required !== false}
                  />
                )}
              </label>
            ))}
            {error && (
              <p role="alert" className="text-block">
                {error}
              </p>
            )}
            <Button type="submit" primary>
              {form.submit}
            </Button>
          </form>
        </Dialog>
      )}
    </div>
  );
}
