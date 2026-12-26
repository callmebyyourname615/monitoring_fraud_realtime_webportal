// Pure DTO mappers translating Core /api/portal/v1/* responses into MonitorPortal's
// existing UI TypeScript types without adding untranslated prose or altering UI pages.

import type { AlertRecord } from "../alert-data";
import type { AppealRecord } from "../appeal-fixtures";
import type { ApprovalRecord } from "../approval-data";
import type { Case, Request } from "../demo-data";
import type { DeliveryJob, DeliveryStatus } from "../delivery-data";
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
import type {
  PortalUser,
  UserDirectory,
  UserOrganization,
  UserRole,
  UserStatus,
} from "../user-data";
import type {
  CoreDeliveryRow,
  CoreLockedPolicyItem,
  CoreRuleCatalogEntry,
  CoreShadowAlertRow,
} from "./client";

const toClock = (isoOrWall: string): string => {
  const match = isoOrWall.match(/(\d{2}:\d{2}:\d{2})/);
  return match ? match[1] : "00:00:00";
};

export function mapShadowAlertToPortal(row: CoreShadowAlertRow): AlertRecord {
  const rulesText = row.matched_rules.join(", ");
  const reasonsText = row.reason_codes.filter((rc) => !rc.startsWith("FACT:")).join(", ");
  const clock = toClock(row.source_txtime || row.created_at);
  return {
    id: row.id,
    requestId: [row.from_member, String(row.source_id)].join("-"),
    member: row.from_member,
    eventId: `EV-${row.event_id}`,
    title: rulesText,
    memberTitle: rulesText,
    category: "Risk review",
    severity: "High",
    committedAt: clock,
    ackDueAt: clock,
    summary: [row.entity_hash_prefix12, row.engine_wave, row.alert_action, reasonsText]
      .filter(Boolean)
      .join(" · "),
    memberSummary: [row.alert_action, rulesText].filter(Boolean).join(" · "),
  };
}

export function mapShadowAlertToRequest(row: CoreShadowAlertRow): Request {
  const id = [row.from_member, String(row.source_id)].join("-");
  const rawTs = row.source_txtime || row.created_at || "";
  return {
    id,
    ref: id,
    time: toClock(rawTs),
    member: row.from_member,
    toMember: row.to_member || undefined,
    recordedDate: rawTs.slice(0, 10) || undefined,
    currency: row.currency || "LAK",
    sourceResultRaw: "SUCCESS",
    riskLevel: "High",
    riskScore: Number(row.score ?? 100),
    matchedRules: Array.isArray(row.matched_rules) ? row.matched_rules : [],
    reasonCodes: Array.isArray(row.reason_codes) ? row.reason_codes : [],
    sender: row.entity_hash_prefix12 || row.from_member,
    receiver: row.to_member || row.from_member,
    amount: Math.round(Number(row.amount_minor ?? 0) / 100),
    mode: "SHADOW",
    action: "MONITOR",
    would: "BLOCK",
    dispatch: "Sent",
    outcome: "SUCCESS",
  };
}

export function mapShadowAlertState(state: CoreShadowAlertRow["state"]): string {
  const normalized = state.toLowerCase();
  if (normalized === "acknowledged") return "Acknowledged";
  if (normalized === "resolved" || normalized === "false_positive") return "Closed";
  return "New";
}

export function mapOutboxToDeliveryJob(row: CoreDeliveryRow): DeliveryJob {
  const statusMap: Record<string, DeliveryStatus> = {
    HELD_SHADOW: "Queued",
    PENDING: "Queued",
    SENDING: "Processing",
    SENT: "Provider accepted",
    FAILED: "Retry scheduled",
    SUPPRESSED: "Dead letter",
  };
  return {
    id: row.id,
    decisionId: row.alertId,
    destinationId: [row.channel, row.member].join("-"),
    status: statusMap[row.status] ?? "Queued",
    created: row.createdAt,
    updated: row.createdAt,
    nextAttempt: null,
    maxAttempts: 5,
    worker: "shadow-outbox-af01",
    leaseUntil: null,
    attempts: [],
    providerId: null,
    error: row.status === "HELD_SHADOW" ? row.status : null,
    commit: row.alertMode,
    deduplication: row.alertId,
    receipt: null,
  };
}

export function mapLockedPolicyToPortal(
  item: CoreLockedPolicyItem,
  ruleIds: string[] = [],
): PolicyRecord {
  const policyObj = item.policy ?? {};
  return {
    id: item.id,
    title: [item.id, item.wave].join(" · "),
    status: "Under review",
    revision: 2,
    owner: "LA-07",
    reviewer: "SUP-02",
    member: item.members[0] ?? "BCEL",
    updatedAt: typeof policyObj.generatedAtUtc === "string" ? policyObj.generatedAtUtc : "",
    summary: [item.sha256.slice(0, 16), item.purpose].join(" · "),
    rules: ruleIds,
    rationale: item.purpose,
    approval: item.purpose,
    history: [],
  };
}

export function mapCoreRuleToTuple(entry: CoreRuleCatalogEntry): string[] {
  const prefix = entry.status === "UNAVAILABLE_DATA_BLOCKED" ? "Disabled" : entry.wave;
  return [entry.id, entry.name, [prefix, entry.dataSource, entry.summary].join(" · ")];
}

export function mapCoreCaseToPortal(raw: Record<string, unknown>): Case {
  const notesRaw = Array.isArray(raw.notes) ? raw.notes : [];
  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    category: "Risk review",
    severity: "High",
    member: String(raw.member ?? ""),
    status: String(raw.status ?? "Open"),
    owner: typeof raw.assignee === "string" && raw.assignee ? raw.assignee : "Unassigned",
    links: Array.isArray(raw.linkedAlerts) ? raw.linkedAlerts.map(String) : [],
    notes: notesRaw.map((item) => {
      const n = (item ?? {}) as Record<string, unknown>;
      return {
        text: String(n.text ?? ""),
        actor: String(n.actor ?? ""),
        visibility: String(n.visibility ?? "internal"),
      };
    }),
    source: "core",
    revision: typeof raw.revision === "number" ? raw.revision : 1,
  };
}

const allowedOrgs: readonly UserOrganization[] = ["LAPNET", "TEST_A", "TEST_B", "TEST_C"];
const allowedRoles: readonly UserRole[] = [
  "LAPNET Admin",
  "LAPNET Supervisor",
  "LAPNET Analyst",
  "LAPNET Auditor",
  "LAPNET SRE",
  "Bank Admin",
  "Bank Operator",
  "Bank Viewer",
];

export function mapCoreUsersToDirectory(payload: Record<string, unknown>): UserDirectory {
  const list = Array.isArray(payload.users) ? payload.users : [];
  const users: PortalUser[] = list.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const orgRaw = String(row.organization ?? "LAPNET");
    const org: UserOrganization = allowedOrgs.includes(orgRaw as UserOrganization)
      ? (orgRaw as UserOrganization)
      : "TEST_A";
    const roleRaw = String(row.role ?? "Bank Operator");
    const role: UserRole = allowedRoles.includes(roleRaw as UserRole)
      ? (roleRaw as UserRole)
      : "Bank Operator";
    const statusRaw = String(row.status ?? "Pending setup");
    const status: UserStatus =
      statusRaw === "Active" || statusRaw === "Suspended" || statusRaw === "Pending setup"
        ? statusRaw
        : "Pending setup";
    return {
      id: String(row.id ?? ""),
      name: String(row.name ?? ""),
      email: String(row.email ?? ""),
      organization: org,
      role,
      status,
      mfa: status === "Active" ? "Enrolled" : "Not enrolled",
      lastLogin: status === "Active" ? String(row.updatedAt ?? "") : null,
      created: String(row.updatedAt ?? ""),
    };
  });
  return { users, events: [] };
}

export function mapCoreApprovalToPortal(raw: Record<string, unknown>): ApprovalRecord {
  const statusNorm = String(raw.status ?? "pending").toLowerCase();
  const status =
    statusNorm === "approved"
      ? "Approved"
      : statusNorm === "rejected"
        ? "Rejected"
        : statusNorm === "returned"
          ? "Returned for revision"
          : "Pending review";
  const typeNorm = String(raw.targetType ?? "policy").toLowerCase();
  const type = typeNorm === "list_restriction" ? "Authorized restriction" : "Policy";
  const member = String(raw.member ?? "");
  const targetId = String(raw.targetId ?? "");
  const rev = Number(raw.revision ?? 1);
  return {
    id: String(raw.id ?? ""),
    title: targetId,
    type,
    status,
    member,
    version: `${targetId} r${rev}`,
    author: String(raw.author ?? "AN-01"),
    reviewer: typeof raw.reviewer === "string" && raw.reviewer ? raw.reviewer : "Unassigned",
    updated: String(raw.updatedAt ?? ""),
    expiry: "",
    reason: String(raw.summary ?? ""),
    changes: [],
    checks: [
      { label: "Member scope", value: member, blocking: false },
      { label: "Frozen revision", value: `${targetId} r${rev}`, blocking: false },
    ],
    evidence: [],
    history: [],
  };
}

export function mapCoreListToPortal(raw: Record<string, unknown>): ListEntry {
  const kindNorm = String(raw.kind ?? "watch").toLowerCase();
  const statusNorm = String(raw.status ?? "active").toLowerCase();
  const status =
    statusNorm === "active"
      ? "Active"
      : statusNorm === "revoked"
        ? "Revoked"
        : "Pending";
  const histRaw = Array.isArray(raw.history) ? raw.history : [];
  const firstHist = (histRaw[0] ?? {}) as Record<string, unknown>;
  const lastHist = (histRaw[histRaw.length - 1] ?? firstHist) as Record<string, unknown>;
  return {
    id: String(raw.id ?? ""),
    kind: kindNorm === "restriction" ? "Authorized restriction" : "Watchlist",
    token: String(raw.entityHashPrefix12 ?? ""),
    member: String(raw.member ?? ""),
    status,
    issuer: String(raw.member ?? ""),
    direction: "Any observed direction",
    reason: String(firstHist.reason ?? ""),
    authority: "",
    proposer: String(raw.createdBy ?? "AN-01"),
    reviewer: "SUP-02",
    approvalRef: String(raw.id ?? ""),
    createdAt: String(firstHist.at ?? ""),
    updatedAt: String(lastHist.at ?? ""),
    validFrom: String(firstHist.at ?? ""),
    validUntil: String(raw.expiresAt ?? ""),
    revision: typeof raw.revision === "number" ? raw.revision : 1,
    evidence: [],
    history: histRaw.map((h) => {
      const e = (h ?? {}) as Record<string, unknown>;
      return {
        at: String(e.at ?? ""),
        title: String(e.action ?? ""),
        text: String(e.reason ?? ""),
        actor: String(e.actor ?? ""),
      };
    }),
  };
}

export function mapCoreSimulationToPortal(raw: Record<string, unknown>): SimulationRecord {
  const statusNorm = String(raw.status ?? "completed").toLowerCase();
  const state =
    statusNorm === "completed"
      ? "Complete"
      : statusNorm === "queued"
        ? "Queued"
        : "Needs data";
  const policyVersion = String(raw.policyVersion ?? "");
  const createdAt = String(raw.createdAt ?? "");
  const summary = (raw.summary ?? {}) as Record<string, unknown>;
  const summaryParts = Object.entries(summary)
    .slice(0, 6)
    .map(([k, v]) => `${k}=${String(v)}`);
  return {
    id: String(raw.id ?? ""),
    title: policyVersion,
    member: String(raw.member ?? ""),
    state,
    candidate: policyVersion,
    revision: 2,
    baseline: null,
    owner: "LA-07",
    createdAt,
    updatedAt: createdAt,
    sourceIds: [],
    description: [String(raw.datasetRef ?? ""), ...summaryParts].filter(Boolean).join(" · "),
    history: [],
  };
}

export function mapCoreStreamToRequests(payload: Record<string, unknown>): {
  requests: Request[];
  live: LiveRequest[];
} {
  const list = Array.isArray(payload.items) ? payload.items : [];
  const requests: Request[] = [];
  const live: LiveRequest[] = [];
  for (let idx = 0; idx < list.length; idx++) {
    const r = (list[idx] ?? {}) as Record<string, unknown>;
    const rawId = String(r.id ?? "");
    const member = String(r.fromMember ?? r.member ?? "").trim();
    const toMember = String(r.toMember ?? "").trim();
    if (!member || !toMember || member.toUpperCase() === toMember.toUpperCase()) continue;
    const sourceId =
      r.sourceId !== undefined && r.sourceId !== null && String(r.sourceId) !== ""
        ? String(r.sourceId)
        : "";
    const id = sourceId ? `${member}-${sourceId}` : rawId || String(r.eventId ?? "");
    const rawTs = String(r.txtime ?? r.observedAt ?? "");
    const time = toClock(rawTs);
    const amount = Number(r.amountMinor ?? r.amount ?? 0);
    const resRaw = String(r.sourceResult ?? "").trim();
    const resNorm = resRaw.toLowerCase();
    const outcome = resNorm === "ok" ? "SUCCESS" : resNorm === "unknown" || !resNorm ? "UNKNOWN" : "FAILED";
    const liveOutcome = resNorm === "ok" ? "SUCCESS" : resNorm === "unknown" || !resNorm ? "Pending" : "FAILED";
    const shouldRev: 0 | 1 = r.shouldRevert ? 1 : 0;
    const latencyMs = typeof r.latencyMs === "number" && Number.isFinite(r.latencyMs) ? Number(r.latencyMs) : null;
    requests.push({
      id,
      ref: String(r.reference ?? id),
      time,
      member,
      toMember,
      recordedDate: rawTs.slice(0, 10) || undefined,
      currency: String(r.currency ?? "LAK"),
      sourceResultRaw: resRaw || outcome,
      latencyMs,
      riskLevel: "Low",
      riskScore: 0,
      matchedRules: [],
      reasonCodes: [],
      sender: String(r.senderHash || member),
      receiver: String(r.receiverHash || toMember),
      amount,
      mode: "SHADOW",
      action: "ALLOW",
      would: "—",
      dispatch: "Sent",
      outcome,
    });
    const evNum = Number(r.eventId ?? r.sourceId ?? 0);
    const sequence = Number.isFinite(evNum) && evNum > 0 ? evNum : list.length - idx;
    live.push({
      id,
      ref: String(r.reference ?? id),
      time,
      updated: time,
      sequence,
      revision: 1,
      shouldRevert: shouldRev,
      senderBank: member,
      receiverBank: toMember,
      sender: String(r.senderHash || member),
      receiver: String(r.receiverHash || toMember),
      amount,
      mode: "SHADOW",
      action: "ALLOW",
      would: "—",
      dispatch: "Sent",
      outcome: liveOutcome,
    });
  }
  return { requests, live };
}

export function mapCoreNotificationToPortal(raw: Record<string, unknown>): PortalNotification {
  const sev = String(raw.severity ?? "info").toLowerCase();
  const priority = sev === "high" ? "High" : sev === "warning" ? "Medium" : "Low";
  const page = String(raw.targetPage ?? "Alerts");
  const targetId = typeof raw.targetId === "string" ? raw.targetId : "";
  const member = String(raw.member ?? "");
  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    category: sev === "high" ? "Fraud" : "System",
    priority,
    received: String(raw.createdAt ?? new Date().toISOString()),
    banks: member ? [member] : [],
    internal: false,
    requiredPage: page,
    source: "core",
    body: String(raw.body ?? ""),
    related: targetId ? [{ page, id: targetId, label: targetId }] : [],
  };
}

export function mapCoreMemberMonitoringToBanks(payload: Record<string, unknown>): MonitoredBank[] {
  const list = Array.isArray(payload.members) ? payload.members : [];
  return list.map((item) => {
    const m = (item ?? {}) as Record<string, unknown>;
    const telemetry = String(m.telemetryState ?? "");
    const observedCount = Number(m.observedCount ?? 0);
    const online = observedCount > 0;
    const seenClock = typeof m.lastSeen === "string" && m.lastSeen ? toClock(m.lastSeen) : "00:00:00";
    return {
      id: String(m.member ?? ""),
      connection: online ? "Online" : "No telemetry",
      observed: seenClock,
      lastProbe: seenClock,
      lastKnown: online ? "Online" : "No telemetry",
      note: telemetry,
      samples: [
        {
          time: seenClock.slice(0, 5),
          tps: online ? Math.max(1, Math.round(observedCount / 60)) : null,
          success: online ? Number(m.okCount ?? 0) : null,
          failed: online ? Number(m.failCount ?? 0) : null,
          pending: online ? 0 : null,
          unknown: online ? Number(m.unknownCount ?? 0) : null,
        },
      ],
      history: [],
    };
  });
}

export function mapCoreReversalsToPortal(payload: Record<string, unknown>): ReversalRecord[] {
  const list = Array.isArray(payload.reversals) ? payload.reversals : [];
  return list
    .filter((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      const from = String(r.member ?? "").trim().toUpperCase();
      const to = String(r.toMember ?? "").trim().toUpperCase();
      return from.length > 0 && to.length > 0 && from !== to;
    })
    .map((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      const at = String(r.updatedAt ?? new Date().toISOString());
      const member = String(r.member ?? "").trim();
      const toMember = String(r.toMember ?? "").trim();
      const statusNorm = String(r.status ?? "unknown").toLowerCase();
      const state =
        statusNorm === "completed"
          ? "Completed"
          : statusNorm === "pending"
            ? "Pending"
            : statusNorm === "processing"
              ? "Processing"
              : statusNorm === "failed"
                ? "Failed"
                : "Unknown";
      return {
        id: String(r.id ?? ""),
        requestId: String(r.sourceTxRef ?? r.id ?? ""),
        reference: String(r.sourceTxRef ?? r.id ?? ""),
        from: member,
        to: toMember,
        amount: Number(r.amountMinor ?? 0),
        originalAt: at,
        core: "UNKNOWN",
        gateway: "ALLOW",
        dispatch: "Sent",
        shouldRevert: 1,
        state,
        since: at,
        updated: at,
        reversalReference: null,
        confirmedAmount: null,
        confirmedAt: null,
        debitAmount: null,
        owner: typeof r.assignee === "string" && r.assignee ? r.assignee : "Unassigned",
        reason: String(r.reason ?? ""),
        internalNote: "",
        events: [],
      };
    });
}

export function mapCoreLatencyToRoutes(payload: Record<string, unknown>): LatencyRoute[] {
  const list = Array.isArray(payload.routes) ? payload.routes : [];
  return list
    .filter((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      const from = String(r.from ?? "").trim().toUpperCase();
      const to = String(r.to ?? "").trim().toUpperCase();
      return from.length > 0 && to.length > 0 && from !== to;
    })
    .map((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      const from = String(r.from ?? "").trim();
      const to = String(r.to ?? "").trim();
      const obsClock = typeof r.observed === "string" && r.observed ? toClock(r.observed) : toClock(new Date().toISOString());
      const responses = Array.isArray(r.responses)
        ? r.responses.map((v) => Number(v)).filter((n) => Number.isFinite(n))
        : [];
      return {
        id: String(r.id ?? [from, to].join("-")),
        from,
        to,
        observed: obsClock,
        buckets: responses.length
          ? [{ time: obsClock.slice(0, 5), responses, timeouts: responses.filter((ms) => ms > 5000).length }]
          : [],
        pending: [],
      };
    });
}

export function mapCoreReportJobsToSnapshots(payload: Record<string, unknown>): ReportingSnapshot[] {
  const list = Array.isArray(payload.jobs) ? payload.jobs : [];
  return list.map((item) => {
    const j = (item ?? {}) as Record<string, unknown>;
    const createdAt = String(j.createdAt ?? new Date().toISOString());
    const day = createdAt.slice(0, 10);
    return {
      id: String(j.id ?? ""),
      type: "Daily summary",
      from: day,
      to: day,
      bank: String(j.member ?? "All permitted members"),
      status: "Ready",
      generated: createdAt,
    };
  });
}

export function mapCoreAppealsToPortal(payload: Record<string, unknown>): AppealRecord[] {
  const list = Array.isArray(payload.appeals) ? payload.appeals : [];
  return list.map((item) => {
    const a = (item ?? {}) as Record<string, unknown>;
    const statusNorm = String(a.status ?? "").toLowerCase();
    const status = statusNorm.includes("review")
      ? "Under review"
      : statusNorm.includes("evidence")
        ? "Awaiting evidence"
        : statusNorm === "resolved"
          ? "Resolved"
          : "Received";
    const createdAt = String(a.createdAt ?? new Date().toISOString());
    return {
      id: String(a.id ?? ""),
      requestId: String(a.sourceTxRef ?? ""),
      ref: String(a.sourceTxRef ?? ""),
      member: String(a.member ?? ""),
      caseId: "",
      status,
      priority: "Medium",
      source: "Operations snapshot",
      owner: typeof a.assignee === "string" && a.assignee ? a.assignee : "Unassigned",
      createdAt,
      updatedAt: String(a.updatedAt ?? createdAt),
      requestAt: createdAt,
      dueAt: "",
      amount: 0,
      reason: String(a.outcome ?? ""),
      memberReply: "",
      internalNote: "",
      requestedEvidence: "",
      disposition: typeof a.outcome === "string" ? a.outcome : "",
      evidence: [],
      activity: [],
    };
  });
}

export function mapCoreMemberReportsToBatches(payload: Record<string, unknown>): ReportBatch[] {
  const list = Array.isArray(payload.batches) ? payload.batches : [];
  return list.map((item) => {
    const b = (item ?? {}) as Record<string, unknown>;
    const state = String(b.validationState ?? "").toLowerCase();
    return {
      id: String(b.id ?? ""),
      title: String(b.id ?? ""),
      member: String(b.member ?? ""),
      file: String(b.id ?? ""),
      status: state === "validated" ? "Review complete" : "Needs attention",
      received: String(b.createdAt ?? ""),
      revision: Number(b.revision ?? 1),
      digest: "",
      reporter: String(b.submittedBy ?? ""),
      reviewer: "Unassigned",
      rows: [],
      history: [],
    };
  });
}

export function mapCoreLabelsToPortal(payload: Record<string, unknown>): LabelRecord[] {
  const list = Array.isArray(payload.labels) ? payload.labels : [];
  return list.map((item) => {
    const l = (item ?? {}) as Record<string, unknown>;
    const statusNorm = String(l.status ?? "proposed").toLowerCase();
    const status =
      statusNorm === "verified"
        ? "Verified"
        : statusNorm === "withdrawn"
          ? "Withdrawn"
          : "Pending review";
    const candidate = String(l.classification ?? "UNKNOWN");
    return {
      id: String(l.id ?? ""),
      title: String(l.sourceTxRef ?? l.id ?? ""),
      requestId: String(l.sourceTxRef ?? ""),
      member: String(l.member ?? ""),
      status,
      current: status === "Verified" ? candidate : "UNKNOWN",
      candidate,
      revision: Number(l.revision ?? 1),
      author: "AN-01",
      reviewer: "Unassigned",
      updated: "",
      archived: false,
      reason: String(l.classification ?? ""),
      evidenceReady: false,
      evidence: [],
      history: [],
    };
  });
}

export function mapCoreHealthToServices(payload: Record<string, unknown>): HealthService[] {
  const shadow = (payload.shadowEngine ?? {}) as Record<string, unknown>;
  const runtime = (shadow.runtime ?? {}) as Record<string, unknown>;
  const obsAt = typeof runtime.lastObservedAt === "string" ? toClock(runtime.lastObservedAt) : "00:00:00";
  const shadowReady = String(shadow.state ?? "").toLowerCase() === "available";
  const emptyLatest = { tps: null, p95: null, p99: null, error: null, lag: null, pending: null };
  return [
    {
      id: "SVC-CORE",
      name: "Core connection",
      purpose: String(payload.contract ?? ""),
      member: "Shared infrastructure",
      owner: "LAPNET",
      state: "Healthy",
      observed: obsAt,
      version: String(payload.identityMode ?? ""),
      mode: "SHADOW",
      note: String(payload.state ?? ""),
      next: "",
      latest: emptyLatest,
      dependencies: [],
      history: [],
    },
    {
      id: "SVC-GATEWAY",
      name: "Decision gateway",
      purpose: String(shadow.rulesContract ?? ""),
      member: "Shared infrastructure",
      owner: "LAPNET",
      state: shadowReady ? "Healthy" : "No telemetry",
      observed: obsAt,
      version: String(runtime.totalRules ?? shadow.lockedRules ?? 41),
      mode: "SHADOW",
      note: String(shadow.state ?? ""),
      next: "",
      latest: emptyLatest,
      dependencies: ["SVC-CORE"],
      history: [],
    },
  ];
}
