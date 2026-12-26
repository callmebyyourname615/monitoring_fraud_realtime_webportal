import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AlertRecord } from "../alert-data";
import type { AppealRecord } from "../appeal-fixtures";
import type { ApprovalAction, ApprovalRecord } from "../approval-data";
import type { Case, Request } from "../demo-data";
import type { DeliveryJob } from "../delivery-data";
import type { HealthService } from "../health-data";
import type { LabelRecord } from "../label-data";
import type { LatencyRoute } from "../latency-data";
import type { ListEntry } from "../list-data";
import type { MonitoredBank } from "../member-bank-data";
import type { PortalNotification } from "../notification-data";
import type { PolicyRecord } from "../policy-data";
import type { LiveRequest } from "../realtime-data";
import type { ReportBatch } from "../report-data";
import type { ReportingSnapshot } from "../reporting-data";
import type { ReversalRecord } from "../reversal-data";
import type { SimulationRecord } from "../simulation-data";
import type { UserCommand, UserDirectory } from "../user-data";
import {
  CoreApiError,
  createCorePortalClient,
  type CoreAlertsResponse,
  type CoreDeliveriesResponse,
  type CorePoliciesResponse,
  type CoreRulesCatalogResponse,
  type CoreSession,
} from "./client";
import {
  mapCoreAppealsToPortal,
  mapCoreApprovalToPortal,
  mapCoreCaseToPortal,
  mapCoreHealthToServices,
  mapCoreLabelsToPortal,
  mapCoreLatencyToRoutes,
  mapCoreListToPortal,
  mapCoreMemberMonitoringToBanks,
  mapCoreMemberReportsToBatches,
  mapCoreNotificationToPortal,
  mapCoreReportJobsToSnapshots,
  mapCoreReversalsToPortal,
  mapCoreRuleToTuple,
  mapCoreSimulationToPortal,
  mapCoreStreamToRequests,
  mapCoreUsersToDirectory,
  mapLockedPolicyToPortal,
  mapOutboxToDeliveryJob,
  mapShadowAlertState,
  mapShadowAlertToPortal,
  mapShadowAlertToRequest,
} from "./mappers";

export type CorePortalConnectionState = {
  active: boolean;
  status: "idle" | "connecting" | "connected" | "unavailable";
  loaded: boolean;
  errorCode: string | null;
  session: CoreSession | null;
  transactions: Request[];
  liveStream: LiveRequest[];
  reversals: ReversalRecord[];
  monitoredBanks: MonitoredBank[];
  latencyRoutes: LatencyRoute[];
  reportJobs: ReportingSnapshot[];
  notifications: PortalNotification[];
  notificationReadIds: string[];
  rules: string[][];
  rulesTotal: number;
  rulesLocked: number;
  policies: PolicyRecord[];
  alerts: AlertRecord[];
  alertStates: Record<string, string>;
  deliveries: DeliveryJob[];
  cases: Case[];
  appeals: AppealRecord[];
  approvals: ApprovalRecord[];
  lists: ListEntry[];
  simulations: SimulationRecord[];
  memberReports: ReportBatch[];
  labels: LabelRecord[];
  healthServices: HealthService[];
  userDirectory: UserDirectory;
  members: string[];
  refresh: () => void;
  reviewAlert: (
    alertId: string,
    command: "acknowledge" | "resolve" | "false-positive",
    reason: string,
  ) => Promise<{ ok: boolean; code?: string }>;
  reviewApproval: (
    approvalId: string,
    command: ApprovalAction,
    revision: number,
    reason: string,
  ) => Promise<{ ok: boolean; code?: string }>;
  markNotificationsRead: (ids: string[], read: boolean) => Promise<void>;
  applyUserCommand: (command: UserCommand) => Promise<{ ok: boolean; id?: string; code?: string }>;
};

const emptyUserDirectory: UserDirectory = { users: [], events: [] };

function mergeRequests(incoming: Request[], previous: Request[], maxRows = 500): Request[] {
  const byId = new Map<string, Request>();
  const order: string[] = [];
  for (const row of [...incoming, ...previous]) {
    if (!row.id) continue;
    const existing = byId.get(row.id);
    if (!existing) {
      byId.set(row.id, row);
      order.push(row.id);
    } else {
      // Preserve High-risk alert enrichment while filling in live stream outcome/latency/hashes
      const highRisk = existing.riskLevel === "High" ? existing : row.riskLevel === "High" ? row : null;
      const base = existing.latencyMs !== undefined && existing.latencyMs !== null ? existing : row;
      byId.set(
        row.id,
        highRisk
          ? {
              ...base,
              ...highRisk,
              outcome: base.outcome || highRisk.outcome,
              sourceResultRaw: base.sourceResultRaw || highRisk.sourceResultRaw,
              latencyMs: base.latencyMs ?? highRisk.latencyMs,
              sender: base.sender && base.sender !== base.member ? base.sender : highRisk.sender,
              receiver:
                base.receiver && base.receiver !== base.toMember ? base.receiver : highRisk.receiver,
            }
          : existing,
      );
    }
  }
  return order.slice(0, maxRows).map((id) => byId.get(id)!);
}

export function useCorePortalState(active: boolean, personaId: string): CorePortalConnectionState {
  const client = useMemo(() => createCorePortalClient("/api/portal/v1"), []);
  const [status, setStatus] = useState<CorePortalConnectionState["status"]>("idle");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [session, setSession] = useState<CoreSession | null>(null);
  const [transactions, setTransactions] = useState<Request[]>([]);
  const [liveStream, setLiveStream] = useState<LiveRequest[]>([]);
  const [reversals, setReversals] = useState<ReversalRecord[]>([]);
  const [monitoredBanks, setMonitoredBanks] = useState<MonitoredBank[]>([]);
  const [latencyRoutes, setLatencyRoutes] = useState<LatencyRoute[]>([]);
  const [reportJobs, setReportJobs] = useState<ReportingSnapshot[]>([]);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [notificationReadIds, setNotificationReadIds] = useState<string[]>([]);
  const [rules, setRules] = useState<string[][]>([]);
  const [rulesTotal, setRulesTotal] = useState(0);
  const [rulesLocked, setRulesLocked] = useState(0);
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [alertStates, setAlertStates] = useState<Record<string, string>>({});
  const [deliveries, setDeliveries] = useState<DeliveryJob[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [appeals, setAppeals] = useState<AppealRecord[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [lists, setLists] = useState<ListEntry[]>([]);
  const [simulations, setSimulations] = useState<SimulationRecord[]>([]);
  const [memberReports, setMemberReports] = useState<ReportBatch[]>([]);
  const [labels, setLabels] = useState<LabelRecord[]>([]);
  const [healthServices, setHealthServices] = useState<HealthService[]>([]);
  const [userDirectory, setUserDirectory] = useState<UserDirectory>(emptyUserDirectory);
  const [fullTick, setFullTick] = useState(0);
  const [liveTick, setLiveTick] = useState(0);
  const seq = useRef(0);
  const loggedPersona = useRef<string | null>(null);
  const sigs = useRef<Record<string, string>>({});

  const setIfChanged = <T,>(key: string, next: T, setter: (v: T) => void) => {
    const serialized = JSON.stringify(next);
    if (sigs.current[key] === serialized) return;
    sigs.current[key] = serialized;
    setter(next);
  };

  const refresh = useCallback(() => {
    setFullTick((n) => n + 1);
  }, []);

  // Gentle 15-second live-only poll + instant catch-up whenever the user returns to the browser tab.
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setLiveTick((n) => n + 1);
    }, 15000);
    const onReturn = () => {
      if (!document.hidden) setLiveTick((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [active]);

  useEffect(() => {
    if (!active) {
      loggedPersona.current = null;
      sigs.current = {};
      setStatus("idle");
      setErrorCode(null);
      return;
    }
    const callId = ++seq.current;
    const controller = new AbortController();
    const isInitial = loggedPersona.current !== personaId;
    if (isInitial) {
      sigs.current = {};
      setStatus("connecting");
      setErrorCode(null);
    }

    const load = async () => {
      try {
        if (isInitial) {
          const loggedIn = await client.login(personaId);
          if (controller.signal.aborted || callId !== seq.current) return;
          setSession(loggedIn);
          loggedPersona.current = personaId;
        }

        const [
          rulesRes,
          policiesRes,
          alertsRes,
          deliveriesRes,
          casesRes,
          notifRes,
          usersRes,
          approvalsRes,
          listsRes,
          simsRes,
          streamRes,
          revRes,
          membersRes,
          latencyRes,
          appealsRes,
          memRepRes,
          labelsRes,
          healthRes,
        ] = await Promise.allSettled([
          client.rules(controller.signal),
          client.policies(controller.signal),
          client.alerts(undefined, 100, controller.signal),
          client.deliveries(controller.signal),
          client.cases(controller.signal),
          client.notifications(controller.signal),
          client.users(controller.signal),
          client.approvals(controller.signal),
          client.lists(controller.signal),
          client.simulations(controller.signal),
          client.transactionStream(undefined, controller.signal),
          client.reversals(controller.signal),
          client.memberMonitoring(undefined, controller.signal),
          client.latency(controller.signal),
          client.appeals(controller.signal),
          client.memberReports(controller.signal),
          client.labels(controller.signal),
          client.health(controller.signal),
        ]);

        if (controller.signal.aborted || callId !== seq.current) return;

        let loadedRules: CoreRulesCatalogResponse["rules"] = [];
        if (rulesRes.status === "fulfilled") {
          const r = rulesRes.value as CoreRulesCatalogResponse;
          loadedRules = r.rules;
          setIfChanged("rules", r.rules.map(mapCoreRuleToTuple), setRules);
          setRulesTotal(r.totalOfficialRules);
          setRulesLocked(r.runnableShadowRules);
        }
        if (policiesRes.status === "fulfilled") {
          const p = policiesRes.value as CorePoliciesResponse;
          setIfChanged(
            "policies",
            p.policies.map((item) => {
              const waveKey = item.wave.toLowerCase();
              const ids = loadedRules
                .filter((rule) =>
                  waveKey === "wave3"
                    ? rule.wave.toLowerCase() === "wave3"
                    : rule.wave.toLowerCase() === "wave1" || rule.wave.toLowerCase() === "wave2",
                )
                .map((rule) => rule.id);
              return mapLockedPolicyToPortal(item, ids);
            }),
            setPolicies,
          );
        }
        let alertReqs: Request[] = [];
        if (alertsRes.status === "fulfilled") {
          const a = alertsRes.value as CoreAlertsResponse;
          alertReqs = a.alerts.map(mapShadowAlertToRequest);
          setIfChanged("alerts", a.alerts.map(mapShadowAlertToPortal), setAlerts);
          const states: Record<string, string> = {};
          for (const row of a.alerts) states[row.id] = mapShadowAlertState(row.state);
          setIfChanged("alertStates", states, setAlertStates);
        }
        if (deliveriesRes.status === "fulfilled") {
          const d = deliveriesRes.value as CoreDeliveriesResponse;
          setIfChanged("deliveries", d.deliveries.map(mapOutboxToDeliveryJob), setDeliveries);
        }
        if (casesRes.status === "fulfilled") {
          const items = Array.isArray(casesRes.value.cases) ? casesRes.value.cases : [];
          setIfChanged(
            "cases",
            items.map((x) => mapCoreCaseToPortal(x as Record<string, unknown>)),
            setCases,
          );
        }
        if (notifRes.status === "fulfilled") {
          const items = Array.isArray(notifRes.value.notifications)
            ? notifRes.value.notifications
            : [];
          setIfChanged(
            "notifications",
            items.map((x) => mapCoreNotificationToPortal(x as Record<string, unknown>)),
            setNotifications,
          );
          setIfChanged(
            "notifRead",
            items
              .filter((x) => Boolean((x as Record<string, unknown>).read))
              .map((x) => String((x as Record<string, unknown>).id ?? "")),
            setNotificationReadIds,
          );
        }
        if (usersRes.status === "fulfilled") {
          setIfChanged("users", mapCoreUsersToDirectory(usersRes.value), setUserDirectory);
        } else if (isInitial) {
          setUserDirectory(emptyUserDirectory);
        }
        if (approvalsRes.status === "fulfilled") {
          const items = Array.isArray(approvalsRes.value.approvals)
            ? approvalsRes.value.approvals
            : [];
          setIfChanged(
            "approvals",
            items.map((x) => mapCoreApprovalToPortal(x as Record<string, unknown>)),
            setApprovals,
          );
        }
        if (listsRes.status === "fulfilled") {
          const items = Array.isArray(listsRes.value.lists) ? listsRes.value.lists : [];
          setIfChanged(
            "lists",
            items.map((x) => mapCoreListToPortal(x as Record<string, unknown>)),
            setLists,
          );
        }
        if (simsRes.status === "fulfilled") {
          const items = Array.isArray(simsRes.value.simulations)
            ? simsRes.value.simulations
            : [];
          setIfChanged(
            "simulations",
            items.map((x) => mapCoreSimulationToPortal(x as Record<string, unknown>)),
            setSimulations,
          );
        }
        if (streamRes.status === "fulfilled") {
          const mapped = mapCoreStreamToRequests(streamRes.value);
          setTransactions((prev) => mergeRequests([...alertReqs, ...mapped.requests], prev));
          setIfChanged("liveStream", mapped.live, setLiveStream);
        } else if (alertReqs.length > 0) {
          setTransactions((prev) => mergeRequests(alertReqs, prev));
        }
        if (revRes.status === "fulfilled") {
          setIfChanged("reversals", mapCoreReversalsToPortal(revRes.value), setReversals);
        }
        if (membersRes.status === "fulfilled") {
          setIfChanged("members", mapCoreMemberMonitoringToBanks(membersRes.value), setMonitoredBanks);
        }
        if (latencyRes.status === "fulfilled") {
          setIfChanged("latency", mapCoreLatencyToRoutes(latencyRes.value), setLatencyRoutes);
        }
        setIfChanged("reportJobs", mapCoreReportJobsToSnapshots({}), setReportJobs);
        if (appealsRes.status === "fulfilled") {
          setIfChanged("appeals", mapCoreAppealsToPortal(appealsRes.value), setAppeals);
        }
        if (memRepRes.status === "fulfilled") {
          setIfChanged("memberReports", mapCoreMemberReportsToBatches(memRepRes.value), setMemberReports);
        }
        if (labelsRes.status === "fulfilled") {
          setIfChanged("labels", mapCoreLabelsToPortal(labelsRes.value), setLabels);
        }
        if (healthRes.status === "fulfilled") {
          setIfChanged("health", mapCoreHealthToServices(healthRes.value), setHealthServices);
        }

        setStatus("connected");
      } catch (err) {
        if (controller.signal.aborted || callId !== seq.current) return;
        const code = err instanceof CoreApiError ? err.code : "CORE_UNAVAILABLE";
        setErrorCode(code);
        setStatus("unavailable");
      }
    };

    void load();
    return () => controller.abort();
  }, [active, personaId, fullTick, client]);

  // Lightweight live-only 15s poll (only dynamic operational endpoints, diff-guarded so nothing flickers).
  useEffect(() => {
    if (!active || liveTick === 0 || loggedPersona.current !== personaId) return;
    const controller = new AbortController();
    const poll = async () => {
      const [streamRes, alertsRes, deliveriesRes, notifRes, membersRes, latencyRes, revRes, healthRes] =
        await Promise.allSettled([
          client.transactionStream(undefined, controller.signal),
          client.alerts(undefined, 100, controller.signal),
          client.deliveries(controller.signal),
          client.notifications(controller.signal),
          client.memberMonitoring(undefined, controller.signal),
          client.latency(controller.signal),
          client.reversals(controller.signal),
          client.health(controller.signal),
        ]);
      if (controller.signal.aborted) return;
      let polledAlertReqs: Request[] = [];
      if (alertsRes.status === "fulfilled") {
        const a = alertsRes.value as CoreAlertsResponse;
        polledAlertReqs = a.alerts.map(mapShadowAlertToRequest);
        setIfChanged("alerts", a.alerts.map(mapShadowAlertToPortal), setAlerts);
        const states: Record<string, string> = {};
        for (const row of a.alerts) states[row.id] = mapShadowAlertState(row.state);
        setIfChanged("alertStates", states, setAlertStates);
      }
      if (streamRes.status === "fulfilled") {
        const mapped = mapCoreStreamToRequests(streamRes.value);
        setTransactions((prev) => mergeRequests([...polledAlertReqs, ...mapped.requests], prev));
        setIfChanged("liveStream", mapped.live, setLiveStream);
      } else if (polledAlertReqs.length > 0) {
        setTransactions((prev) => mergeRequests(polledAlertReqs, prev));
      }
      if (deliveriesRes.status === "fulfilled") {
        const d = deliveriesRes.value as CoreDeliveriesResponse;
        setIfChanged("deliveries", d.deliveries.map(mapOutboxToDeliveryJob), setDeliveries);
      }
      if (notifRes.status === "fulfilled") {
        const items = Array.isArray(notifRes.value.notifications) ? notifRes.value.notifications : [];
        setIfChanged("notifications", items.map((x) => mapCoreNotificationToPortal(x as Record<string, unknown>)), setNotifications);
      }
      if (membersRes.status === "fulfilled") {
        setIfChanged("members", mapCoreMemberMonitoringToBanks(membersRes.value), setMonitoredBanks);
      }
      if (latencyRes.status === "fulfilled") {
        setIfChanged("latency", mapCoreLatencyToRoutes(latencyRes.value), setLatencyRoutes);
      }
      if (revRes.status === "fulfilled") {
        setIfChanged("reversals", mapCoreReversalsToPortal(revRes.value), setReversals);
      }
      if (healthRes.status === "fulfilled") {
        setIfChanged("health", mapCoreHealthToServices(healthRes.value), setHealthServices);
      }
    };
    void poll();
    return () => controller.abort();
  }, [active, personaId, liveTick, client]);

  const reviewAlert = useCallback(
    async (
      alertId: string,
      command: "acknowledge" | "resolve" | "false-positive",
      reason: string,
    ) => {
      try {
        await client.reviewAlert(alertId, command, reason);
        refresh();
        return { ok: true };
      } catch (err) {
        return { ok: false, code: err instanceof CoreApiError ? err.code : "CORE_UNAVAILABLE" };
      }
    },
    [client, refresh],
  );

  const reviewApproval = useCallback(
    async (approvalId: string, command: ApprovalAction, revision: number, reason: string) => {
      try {
        await client.approvalCommand(approvalId, {
          command,
          expectedRevision: revision,
          reason,
        });
        refresh();
        return { ok: true };
      } catch (err) {
        return { ok: false, code: err instanceof CoreApiError ? err.code : "CORE_UNAVAILABLE" };
      }
    },
    [client, refresh],
  );

  const markNotificationsRead = useCallback(
    async (ids: string[], read: boolean) => {
      if (!active || !ids.length) return;
      try {
        await client.markNotificationsRead(ids, read);
        refresh();
      } catch {
        // Keep UI responsive; next refresh reconciles with backend.
      }
    },
    [active, client, refresh],
  );

  const applyUserCommand = useCallback(
    async (command: UserCommand) => {
      try {
        if (command.type === "create") {
          const created = await client.createUser({
            name: command.draft.name,
            email: command.draft.email,
            organization: command.draft.organization,
            role: command.draft.role,
          });
          refresh();
          const u = (created.user ?? {}) as Record<string, unknown>;
          return { ok: true, id: typeof u.id === "string" ? u.id : undefined };
        }
        if (command.type === "edit") {
          await client.userCommand(command.id, {
            command: "edit",
            name: command.name,
            role: command.role,
            reason: "portal_edit",
          });
          refresh();
          return { ok: true };
        }
        await client.userCommand(command.id, {
          command: command.status === "Suspended" ? "suspend" : "activate",
          reason: "portal_status_change",
        });
        refresh();
        return { ok: true };
      } catch (err) {
        return { ok: false, code: err instanceof CoreApiError ? err.code : "CORE_UNAVAILABLE" };
      }
    },
    [client, refresh],
  );

  return {
    active,
    status,
    loaded: status === "connected",
    errorCode,
    session,
    transactions,
    liveStream,
    reversals,
    monitoredBanks,
    latencyRoutes,
    reportJobs,
    notifications,
    notificationReadIds,
    rules,
    rulesTotal,
    rulesLocked,
    policies,
    alerts,
    alertStates,
    deliveries,
    cases,
    appeals,
    approvals,
    lists,
    simulations,
    memberReports,
    labels,
    healthServices,
    userDirectory,
    members: session?.members ?? [],
    refresh,
    reviewAlert,
    reviewApproval,
    markNotificationsRead,
    applyUserCommand,
  };
}
