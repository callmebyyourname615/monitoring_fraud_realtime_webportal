// Proposed portal contract. No provider credential or access token is part of a DTO.
export type WaCapabilities = {
  qrLogin: boolean;
  groups: boolean;
  automaticMessages: boolean;
  testMessages: boolean;
};
export type WaProvider = { id: string; name: string; capabilities: WaCapabilities };
export type WaConnection = {
  id: string;
  providerId: string;
  bankId: string;
  displayName: string;
  maskedPhone: string;
  status: "connected" | "disconnected" | "reconnect-required" | "failed" | "unavailable";
  lastActivityAt: string;
};
export type WaBootstrap = {
  environment: "demo" | "production";
  providers: WaProvider[];
  connections: WaConnection[];
};
export type WaDestination = { id: string; name: string; access: "available" | "lost" };
export type WaConfiguration = {
  connectionId: string;
  destinationIds: string[];
  enabled: boolean;
  revision: string;
  updatedAt: string;
  lastTest: WaTestRun | null;
};
export type WaSession = {
  id: string;
  providerId: string;
  state:
    | "waiting-qr"
    | "waiting-scan"
    | "authorizing"
    | "connected"
    | "expired"
    | "failed"
    | "cancelled";
  expiresAt: string;
  qrImageDataUrl: string | null;
  connection: WaConnection | null;
  instructions: string[];
};
export type WaTestRun = {
  requestId: string;
  connectionId: string;
  destinationIds: string[];
  status: "pending" | "accepted" | "delivered" | "failed" | "unknown";
  updatedAt: string;
};
export type WaErrorCode =
  | "unavailable"
  | "failed"
  | "forbidden"
  | "disconnected"
  | "unsupported"
  | "conflict"
  | "destination-lost"
  | "unknown";
export class WaError extends Error {
  code: WaErrorCode;
  constructor(code: WaErrorCode) {
    super(code);
    this.code = code;
    this.name = "WaError";
  }
}
export interface WhatsAppService {
  environment: "demo" | "production";
  bootstrap(signal?: AbortSignal): Promise<WaBootstrap>;
  begin(providerId: string, connectionId?: string): Promise<WaSession>;
  session(id: string, signal?: AbortSignal): Promise<WaSession>;
  refreshSession(id: string): Promise<WaSession>;
  cancelSession(id: string): Promise<void>;
  destinations(connectionId: string, signal?: AbortSignal): Promise<WaDestination[]>;
  configuration(connectionId: string, signal?: AbortSignal): Promise<WaConfiguration>;
  saveDestinations(connectionId: string, ids: string[], revision: string): Promise<WaConfiguration>;
  setAutomation(connectionId: string, enabled: boolean, revision: string): Promise<WaConfiguration>;
  disconnect(connectionId: string): Promise<WaConnection>;
  sendTest(
    connectionId: string,
    ids: string[],
    revision: string,
    requestId: string,
  ): Promise<WaTestRun>;
  testStatus(requestId: string, signal?: AbortSignal): Promise<WaTestRun>;
}
export const canReadWhatsApp = (id: string) =>
  ["LA-07", "SUP-02", "SR-05", "AU-06", "BA-08"].includes(id);
export const canManageWhatsApp = (id: string) => ["LA-07", "SUP-02", "SR-05", "BA-08"].includes(id);
export const waSessionPending = (session: WaSession) =>
  ["waiting-qr", "waiting-scan", "authorizing"].includes(session.state);
export function waSessionState(session: WaSession, now = Date.now()): WaSession["state"] {
  return waSessionPending(session) && Date.parse(session.expiresAt) <= now
    ? "expired"
    : session.state;
}
export function waConfigurationUsable(
  connection: WaConnection,
  provider: WaProvider,
  config: WaConfiguration,
  destinations: WaDestination[],
) {
  return (
    connection.status === "connected" &&
    provider.capabilities.groups &&
    provider.capabilities.automaticMessages &&
    config.destinationIds.length > 0 &&
    config.destinationIds.every((id) =>
      destinations.some(
        (destination) => destination.id === id && destination.access === "available",
      ),
    )
  );
}
export function waErrorText(error: unknown) {
  const code = error instanceof WaError ? error.code : "failed";
  const labels: Record<WaErrorCode, string> = {
    unavailable: "WhatsApp backend unavailable. Try again later.",
    failed: "The WhatsApp operation failed. Try again.",
    forbidden: "This WhatsApp action is outside your permissions.",
    disconnected: "This account is disconnected. Reconnect to continue.",
    unsupported: "This provider does not support this operation.",
    conflict: "The configuration changed. Refresh before saving again.",
    "destination-lost": "A selected destination is no longer available. Review your selection.",
    unknown: "The result is unknown. Check status before sending again.",
  };
  return labels[code];
}

// Only bounded PNG data supplied by the backend can become a QR image. No QR
// generation, remote image URL, SVG, local/session storage, or console logging.
export function waQrImage(value: unknown): string | null {
  return typeof value === "string" &&
    value.length < 2_000_000 &&
    /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=\r\n]+$/.test(value)
    ? value
    : null;
}
type Json = Record<string, any>;
const text = (value: unknown, max = 256) => {
  if (typeof value !== "string" || !value || value.length > max) throw new WaError("failed");
  return value;
};
const record = (value: unknown): Json => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new WaError("failed");
  return value as Json;
};
const array = (value: unknown): unknown[] => {
  if (!Array.isArray(value) || value.length > 1000) throw new WaError("failed");
  return value;
};
const instant = (value: unknown) => {
  const result = text(value);
  if (!Number.isFinite(Date.parse(result))) throw new WaError("failed");
  return result;
};
const enumValue = <T extends string>(value: unknown, allowed: readonly T[]): T => {
  if (!allowed.includes(value as T)) throw new WaError("failed");
  return value as T;
};
const ids = (value: unknown) => [...new Set(array(value).map((id) => text(id)))];
function providerDto(raw: unknown): WaProvider {
  const value = record(raw),
    c = record(value.capabilities);
  return {
    id: text(value.id),
    name: text(value.name, 120),
    capabilities: {
      qrLogin: c.qrLogin === true,
      groups: c.groups === true,
      automaticMessages: c.automaticMessages === true,
      testMessages: c.testMessages === true,
    },
  };
}
function connectionDto(raw: unknown): WaConnection {
  const value = record(raw),
    phone = text(value.maskedPhone, 80);
  return {
    id: text(value.id),
    providerId: text(value.providerId),
    bankId: text(value.bankId),
    displayName: text(value.displayName, 120),
    maskedPhone: /[•*]/.test(phone) ? phone : `•••• ${phone.replace(/\D/g, "").slice(-4)}`,
    status: enumValue(value.status, [
      "connected",
      "disconnected",
      "reconnect-required",
      "failed",
      "unavailable",
    ]),
    lastActivityAt: instant(value.lastActivityAt),
  };
}
function configDto(raw: unknown): WaConfiguration {
  const value = record(raw);
  if (typeof value.enabled !== "boolean") throw new WaError("failed");
  const lastTest = value.lastTest === null ? null : testDto(value.lastTest);
  if (lastTest && lastTest.connectionId !== value.connectionId) throw new WaError("failed");
  return {
    connectionId: text(value.connectionId),
    destinationIds: ids(value.destinationIds),
    enabled: value.enabled,
    revision: text(value.revision),
    updatedAt: instant(value.updatedAt),
    lastTest,
  };
}
export function waSessionDto(raw: unknown): WaSession {
  const value = record(raw),
    state = enumValue(value.state, [
      "waiting-qr",
      "waiting-scan",
      "authorizing",
      "connected",
      "expired",
      "failed",
      "cancelled",
    ] as const);
  const connection = state === "connected" ? connectionDto(value.connection) : null;
  if (
    connection &&
    (connection.status !== "connected" || connection.providerId !== value.providerId)
  )
    throw new WaError("failed");
  const qr = state === "waiting-scan" ? waQrImage(value.qrImageDataUrl) : null;
  if (state === "waiting-scan" && !qr) throw new WaError("failed");
  return {
    id: text(value.id),
    providerId: text(value.providerId),
    state,
    expiresAt: instant(value.expiresAt),
    qrImageDataUrl: qr,
    connection,
    instructions: array(value.instructions ?? [])
      .slice(0, 5)
      .map((line) => text(line, 300)),
  };
}
function testDto(raw: unknown): WaTestRun {
  const value = record(raw);
  return {
    requestId: text(value.requestId),
    connectionId: text(value.connectionId),
    destinationIds: ids(value.destinationIds),
    status: enumValue(value.status, ["pending", "accepted", "delivered", "failed", "unknown"]),
    updatedAt: instant(value.updatedAt),
  };
}
export function createWhatsAppHttpService(bank: string): WhatsAppService {
  const base = "/api/portal/whatsapp";
  let csrf: string | null = null;
  const request = async (
    method: string,
    path: string,
    body?: unknown,
    signal?: AbortSignal,
  ): Promise<unknown> => {
    if (method !== "GET" && !csrf) throw new WaError("unavailable");
    try {
      const response = await fetch(`${base}${path}`, {
        method,
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(10000)])
          : AbortSignal.timeout(10000),
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(method !== "GET" && csrf ? { "X-CSRF-Token": csrf } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      if ([404, 501, 502, 503].includes(response.status)) throw new WaError("unavailable");
      if ([401, 403].includes(response.status)) throw new WaError("forbidden");
      if (!response.headers.get("content-type")?.includes("application/json"))
        throw new WaError("unavailable");
      const value = await response.json();
      if (!response.ok) {
        const code = record(value).code;
        throw new WaError(
          ["disconnected", "unsupported", "conflict", "destination-lost"].includes(code)
            ? code
            : "failed",
        );
      }
      return value;
    } catch (error) {
      if (error instanceof WaError) throw error;
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      throw new WaError(
        method === "POST" && path.endsWith("/test-messages") ? "unknown" : "unavailable",
      );
    }
  };
  const accountPath = (id: string) => `/connections/${encodeURIComponent(id)}`;
  return {
    environment: "production",
    async bootstrap(signal) {
      csrf = null;
      const value = record(
        await request("GET", `?bank=${encodeURIComponent(bank)}`, undefined, signal),
      );
      if (value.schemaVersion !== 1 || value.environment !== "production")
        throw new WaError("unavailable");
      const providers = array(value.providers).map(providerDto),
        connections = array(value.connections).map(connectionDto);
      if (
        connections.some(
          (connection) =>
            !providers.some((provider) => provider.id === connection.providerId) ||
            (bank !== "All permitted members" && connection.bankId !== bank),
        )
      )
        throw new WaError("forbidden");
      csrf = typeof value.csrfToken === "string" ? value.csrfToken : null;
      return { environment: "production", providers, connections };
    },
    async begin(providerId, connectionId) {
      return waSessionDto(await request("POST", "/sessions", { providerId, connectionId, bank }));
    },
    async session(id, signal) {
      const result = waSessionDto(
        await request("GET", `/sessions/${encodeURIComponent(id)}`, undefined, signal),
      );
      if (result.id !== id) throw new WaError("failed");
      return result;
    },
    async refreshSession(id) {
      return waSessionDto(await request("POST", `/sessions/${encodeURIComponent(id)}/refresh`, {}));
    },
    async cancelSession(id) {
      await request("DELETE", `/sessions/${encodeURIComponent(id)}`);
    },
    async destinations(id, signal) {
      const value = record(
        await request("GET", `${accountPath(id)}/destinations`, undefined, signal),
      );
      return array(value.destinations).map((raw) => {
        const destination = record(raw);
        return {
          id: text(destination.id),
          name: text(destination.name, 160),
          access: enumValue(destination.access, ["available", "lost"]),
        };
      });
    },
    async configuration(id, signal) {
      const result = configDto(
        await request("GET", `${accountPath(id)}/configuration`, undefined, signal),
      );
      if (result.connectionId !== id) throw new WaError("failed");
      return result;
    },
    async saveDestinations(id, destinationIds, revision) {
      const result = configDto(
        await request("PUT", `${accountPath(id)}/configuration/destinations`, {
          destinationIds,
          revision,
        }),
      );
      if (result.connectionId !== id || result.enabled) throw new WaError("failed");
      return result;
    },
    async setAutomation(id, enabled, revision) {
      const result = configDto(
        await request("PUT", `${accountPath(id)}/configuration/automation`, { enabled, revision }),
      );
      if (result.connectionId !== id || result.enabled !== enabled) throw new WaError("failed");
      return result;
    },
    async disconnect(id) {
      const result = connectionDto(await request("POST", `${accountPath(id)}/disconnect`, {}));
      if (result.id !== id) throw new WaError("failed");
      return result;
    },
    async sendTest(id, destinationIds, revision, requestId) {
      const result = testDto(
        await request("POST", `${accountPath(id)}/test-messages`, {
          destinationIds,
          revision,
          requestId,
        }),
      );
      if (result.requestId !== requestId || result.connectionId !== id) throw new WaError("failed");
      return result;
    },
    async testStatus(requestId, signal) {
      const result = testDto(
        await request("GET", `/test-messages/${encodeURIComponent(requestId)}`, undefined, signal),
      );
      if (result.requestId !== requestId) throw new WaError("failed");
      return result;
    },
  };
}
