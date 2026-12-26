// Thin same-origin Core API client for MonitorPortal (/api/portal/v1/*).
// Never synthesizes fake production alerts or bypasses backend CSRF / scope enforcement.

export type CoreSession = {
  contract: string;
  identityMode: string;
  subject: string;
  role: string;
  name: string;
  organization: string;
  members: string[];
  csrfToken: string;
  realIdentityIntegration: string;
  scoringEnabled: boolean;
  dispatchEnabled: boolean;
  productionReady: boolean;
};

export type CoreRuleCatalogEntry = {
  id: string;
  name: string;
  wave: "WAVE1" | "WAVE2" | "WAVE3" | "BLOCKED";
  status: "SHADOW_LOCKED" | "UNAVAILABLE_DATA_BLOCKED";
  dataSource: string;
  summary: string;
};

export type CoreRulesCatalogResponse = {
  contract: string;
  totalOfficialRules: number;
  runnableShadowRules: number;
  blockedRules: number;
  rules: CoreRuleCatalogEntry[];
  scoringEnabled: boolean;
  dispatchEnabled: boolean;
  blockingEnabled: boolean;
  productionReady: boolean;
};

export type CoreLockedPolicyItem = {
  id: string;
  wave: "WAVE1_2" | "WAVE3";
  rulesCovered: number;
  sha256: string;
  purpose: string;
  members: string[];
  policy: Record<string, unknown>;
  backtestEvidence: Record<string, unknown> | null;
};

export type CorePoliciesResponse = {
  contract: string;
  totalLockedRules: number;
  policies: CoreLockedPolicyItem[];
  alertMode: string;
  scoringEnabled: boolean;
  dispatchEnabled: boolean;
  blockingEnabled: boolean;
  productionReady: boolean;
};

export type CoreShadowAlertRow = {
  id: string;
  created_at: string;
  observed_at: string;
  event_id: number;
  source_id: number;
  source_txtime: string;
  from_member: string;
  to_member: string;
  currency: string;
  amount_minor: number;
  score: number;
  alert_action: string;
  entity_hash_prefix12: string;
  matched_rules: string[];
  reason_codes: string[];
  engine_wave: "WAVE1_2" | "WAVE3" | "OFFPATH_GRAPH";
  state: "OPEN" | "ACKNOWLEDGED" | "RESOLVED" | "FALSE_POSITIVE";
  revision: number;
  review_ref: string | null;
  reviewed_at: string | null;
  outbox_id: string | null;
  outbox_channel: string | null;
  outbox_state: string | null;
};

export type CoreAlertsResponse = {
  contract: string;
  state: string;
  reason?: string;
  alerts: CoreShadowAlertRow[];
  alertMode: string;
  scoringEnabled: boolean;
  dispatchEnabled: boolean;
  blockingEnabled: boolean;
  productionReady: boolean;
};

export type CoreDeliveryRow = {
  id: string;
  alertId: string;
  channel: string;
  member: string;
  status: string;
  entityHashPrefix12: string;
  matchedRules: string[];
  createdAt: string;
  alertMode: string;
  blockingEnabled: boolean;
};

export type CoreDeliveriesResponse = {
  contract: string;
  state: string;
  deliveries: CoreDeliveryRow[];
  dispatchEnabled: boolean;
  blockingEnabled: boolean;
  productionReady: boolean;
};

export class CoreApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
    this.name = "core_api_error";
  }
}

export function createCorePortalClient(base = "/api/portal/v1") {
  let csrfToken: string | null = null;

  const request = async <T>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<T> => {
    const res = await fetch(`${base}${path}`, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(10_000)])
        : AbortSignal.timeout(10_000),
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" && csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const isJson = res.headers.get("content-type")?.includes("application/json");
    const payload = isJson ? ((await res.json()) as Record<string, unknown>) : null;
    if (!res.ok) {
      const code = typeof payload?.code === "string" ? payload.code : "CORE_UNAVAILABLE";
      throw new CoreApiError(res.status, code);
    }
    if (!payload) throw new CoreApiError(503, "CORE_INVALID_RESPONSE");
    return payload as unknown as T;
  };

  return {
    async session(signal?: AbortSignal): Promise<CoreSession> {
      const s = await request<CoreSession>("GET", "/session", undefined, signal);
      csrfToken = s.csrfToken;
      return s;
    },
    async login(personaId: string): Promise<CoreSession> {
      const s = await request<CoreSession>("POST", "/session", { personaId });
      csrfToken = s.csrfToken;
      return s;
    },
    async logout(): Promise<void> {
      await request("DELETE", "/session", {});
      csrfToken = null;
    },
    rules(signal?: AbortSignal) {
      return request<CoreRulesCatalogResponse>("GET", "/rules", undefined, signal);
    },
    policies(signal?: AbortSignal) {
      return request<CorePoliciesResponse>("GET", "/policies", undefined, signal);
    },
    alerts(state?: string, limit = 50, signal?: AbortSignal) {
      const qs = new URLSearchParams({ limit: String(limit) });
      if (state) qs.set("state", state);
      return request<CoreAlertsResponse>("GET", `/alerts?${qs.toString()}`, undefined, signal);
    },
    reviewAlert(alertId: string, command: "acknowledge" | "resolve" | "false-positive", reason: string) {
      return request("POST", `/alerts/${encodeURIComponent(alertId)}/commands`, { command, reason });
    },
    deliveries(signal?: AbortSignal) {
      return request<CoreDeliveriesResponse>("GET", "/deliveries", undefined, signal);
    },
    shadowStatus(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/shadow/status", undefined, signal);
    },
    health(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/health", undefined, signal);
    },
    overview(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/overview", undefined, signal);
    },
    transactionStream(cursor?: string, signal?: AbortSignal) {
      const qs = new URLSearchParams();
      if (cursor) qs.set("cursor", cursor);
      const suffix = qs.toString();
      return request<Record<string, unknown>>(
        "GET",
        suffix ? `/transactions/stream?${suffix}` : "/transactions/stream",
        undefined,
        signal,
      );
    },
    reconciliation(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/reconciliation", undefined, signal);
    },
    reconciliationCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/reconciliation/${encodeURIComponent(id)}/commands`, body);
    },
    reversals(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/reversals", undefined, signal);
    },
    reversalCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/reversals/${encodeURIComponent(id)}/commands`, body);
    },
    memberMonitoring(code?: string, signal?: AbortSignal) {
      const path = code ? `/members/${encodeURIComponent(code)}/monitoring` : "/members/monitoring";
      return request<Record<string, unknown>>("GET", path, undefined, signal);
    },
    latency(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/latency", undefined, signal);
    },
    reportsSummary(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/reports/summary", undefined, signal);
    },
    createReportJob(format: "CSV" | "JSON", member?: string) {
      return request<Record<string, unknown>>("POST", "/report-jobs", { format, member });
    },
    notifications(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/notifications", undefined, signal);
    },
    markNotificationsRead(ids: string[], read = true) {
      return request<Record<string, unknown>>("POST", "/notifications/read", { ids, read });
    },
    cases(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/cases", undefined, signal);
    },
    createCase(body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", "/cases", body);
    },
    caseCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/cases/${encodeURIComponent(id)}/commands`, body);
    },
    appeals(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/appeals", undefined, signal);
    },
    createAppeal(body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", "/appeals", body);
    },
    appealCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/appeals/${encodeURIComponent(id)}/commands`, body);
    },
    accounts(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/accounts", undefined, signal);
    },
    relationships(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/relationships", undefined, signal);
    },
    lists(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/lists", undefined, signal);
    },
    createList(body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", "/lists", body);
    },
    listCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/lists/${encodeURIComponent(id)}/commands`, body);
    },
    simulations(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/simulations", undefined, signal);
    },
    approvals(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/approvals", undefined, signal);
    },
    approvalCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/approvals/${encodeURIComponent(id)}/commands`, body);
    },
    memberReports(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/member-reports", undefined, signal);
    },
    labels(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/labels", undefined, signal);
    },
    users(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/users", undefined, signal);
    },
    createUser(body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", "/users", body);
    },
    userCommand(id: string, body: Record<string, unknown>) {
      return request<Record<string, unknown>>("POST", `/users/${encodeURIComponent(id)}/commands`, body);
    },
    models(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/models", undefined, signal);
    },
    accessGrants(signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", "/access/grants", undefined, signal);
    },
    auditEvents(limit = 100, signal?: AbortSignal) {
      return request<Record<string, unknown>>("GET", `/audit-events?limit=${limit}`, undefined, signal);
    },
  };
}
