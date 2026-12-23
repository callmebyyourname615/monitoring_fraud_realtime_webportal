import {
  WaError,
  waConfigurationUsable,
  waSessionState,
  type WhatsAppService,
  type WaBootstrap,
  type WaProvider,
  type WaConnection,
  type WaConfiguration,
  type WaDestination,
  type WaSession,
  type WaTestRun,
} from "./whatsapp-service.ts";

export const waDemoScenarios = [
  "Ready",
  "No connections",
  "List failed",
  "Service unavailable",
  "No groups",
  "Group access lost",
  "Groups unavailable",
  "Save failed",
  "Connection failed",
  "Test failed",
  "Test outcome unknown",
] as const;
export type WaDemoScenario = (typeof waDemoScenarios)[number];
export interface WhatsAppDemoService extends WhatsAppService {
  scenario: WaDemoScenario;
  setScenario(scenario: WaDemoScenario): void;
  simulateSession(id: string, action: "scan" | "expire" | "fail"): Promise<WaSession>;
}
const clone = <T>(value: T): T => structuredClone(value);
function delay(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const stop = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, 250);
    signal?.addEventListener("abort", stop, { once: true });
  });
}
export function createWhatsAppDemoService(
  bank: string,
  manage: boolean,
  now = () => Date.now(),
): WhatsAppDemoService {
  let scenario: WaDemoScenario = "Ready",
    count = 4,
    sessionCount = 0;
  let emptyAfter = 4;
  const stamp = () => new Date(now()).toISOString();
  const providers: WaProvider[] = [
    {
      id: "DEMO-QR",
      name: "Demo QR provider",
      capabilities: { qrLogin: true, groups: true, automaticMessages: true, testMessages: true },
    },
    {
      id: "DEMO-API",
      name: "Demo provider without QR",
      capabilities: { qrLogin: false, groups: true, automaticMessages: true, testMessages: true },
    },
    {
      id: "DEMO-NOGROUP",
      name: "Demo provider without groups",
      capabilities: { qrLogin: true, groups: false, automaticMessages: false, testMessages: false },
    },
  ];
  const connections: WaConnection[] = [
    {
      id: "DEMO-WA-001",
      providerId: "DEMO-QR",
      bankId: "LAPNET",
      displayName: "LAPNET notifications",
      maskedPhone: "+856 20 •••• 4101",
      status: "connected",
      lastActivityAt: new Date(now() - 60_000).toISOString(),
    },
    {
      id: "DEMO-WA-002",
      providerId: "DEMO-QR",
      bankId: "TEST_A",
      displayName: "BCEL notifications",
      maskedPhone: "+856 20 •••• 4102",
      status: "reconnect-required",
      lastActivityAt: new Date(now() - 3_600_000).toISOString(),
    },
    {
      id: "DEMO-WA-003",
      providerId: "DEMO-NOGROUP",
      bankId: "TEST_B",
      displayName: "LDB notifications",
      maskedPhone: "+856 20 •••• 4103",
      status: "connected",
      lastActivityAt: new Date(now() - 300_000).toISOString(),
    },
    {
      id: "DEMO-WA-004",
      providerId: "DEMO-API",
      bankId: "LAPNET",
      displayName: "Backup notifications",
      maskedPhone: "+856 20 •••• 4104",
      status: "failed",
      lastActivityAt: new Date(now() - 600_000).toISOString(),
    },
  ];
  const configs = new Map<string, WaConfiguration>();
  const sessions = new Map<string, WaSession & { reconnectId?: string; authorizeAt?: number }>();
  const tests = new Map<string, { run: WaTestRun; finishAt: number }>();
  const provider = (id: string) => {
    const result = providers.find((item) => item.id === id);
    if (!result) throw new WaError("unsupported");
    return result;
  };
  const connection = (id: string) => {
    const result = connections.find(
      (item) => item.id === id && (bank === "All permitted members" || item.bankId === bank),
    );
    if (!result) throw new WaError("forbidden");
    return result;
  };
  const writable = () => {
    if (!manage) throw new WaError("forbidden");
  };
  const online = (id: string) => {
    const result = connection(id);
    if (result.status !== "connected") throw new WaError("disconnected");
    return result;
  };
  const destinations = (id: string): WaDestination[] => {
    const account = online(id);
    if (!provider(account.providerId).capabilities.groups) throw new WaError("unsupported");
    if (scenario === "Groups unavailable") throw new WaError("unavailable");
    if (scenario === "No groups") return [];
    return [
      {
        id: `${id}-OPS`,
        name: "Operations notifications",
        access: scenario === "Group access lost" ? "lost" : "available",
      },
      { id: `${id}-RISK-A`, name: "Risk review", access: "available" },
      { id: `${id}-RISK-B`, name: "Risk review", access: "available" },
      { id: `${id}-AUDIT`, name: "Audit updates", access: "available" },
      { id: `${id}-OLD`, name: "Archived destination", access: "lost" },
    ];
  };
  const config = (id: string) => {
    connection(id);
    let value = configs.get(id);
    if (!value) {
      value = {
        connectionId: id,
        destinationIds: id === "DEMO-WA-001" ? [`${id}-OPS`] : [],
        enabled: false,
        revision: "1",
        updatedAt: stamp(),
        lastTest: null,
      };
      configs.set(id, value);
    }
    return value;
  };
  const revise = (value: WaConfiguration) => {
    value.revision = String(Number(value.revision) + 1);
    value.updatedAt = stamp();
    return clone(value);
  };
  const checkRevision = (id: string, revision: string) => {
    const value = config(id);
    if (value.revision !== revision) throw new WaError("conflict");
    if (scenario === "Save failed") throw new WaError("failed");
    return value;
  };
  const getSession = (id: string) => {
    const value = sessions.get(id);
    if (!value) throw new WaError("unavailable");
    if (waSessionState(value, now()) === "expired") {
      value.state = "expired";
      value.qrImageDataUrl = null;
    }
    return value;
  };
  const newSession = (providerId: string, reconnectId?: string): WaSession => {
    writable();
    if (!provider(providerId).capabilities.qrLogin) throw new WaError("unsupported");
    if (reconnectId && connection(reconnectId).providerId !== providerId)
      throw new WaError("forbidden");
    const value = {
      id: `DEMO-SESSION-${++sessionCount}`,
      providerId,
      state: "waiting-scan" as const,
      expiresAt: new Date(now() + 45_000).toISOString(),
      qrImageDataUrl: null,
      connection: null,
      reconnectId,
      instructions: [
        "This is a local demo. No QR can be scanned.",
        "Use Simulate scan to try authorization.",
      ],
    };
    sessions.set(value.id, value);
    return clone(value);
  };
  const service: WhatsAppDemoService = {
    environment: "demo",
    get scenario() {
      return scenario;
    },
    setScenario(next) {
      scenario = next;
      if (next === "No connections") emptyAfter = count;
      if (["Group access lost", "No groups"].includes(next))
        for (const value of configs.values()) {
          value.enabled = false;
          revise(value);
        }
    },
    async bootstrap(signal) {
      await delay(signal);
      if (scenario === "List failed") throw new WaError("failed");
      if (scenario === "Service unavailable") throw new WaError("unavailable");
      return clone({
        environment: "demo",
        providers,
        connections:
          scenario === "No connections"
            ? connections.filter(
                (item) =>
                  Number(item.id.slice(-3)) > emptyAfter &&
                  (bank === "All permitted members" || item.bankId === bank),
              )
            : connections.filter(
                (item) => bank === "All permitted members" || item.bankId === bank,
              ),
      } satisfies WaBootstrap);
    },
    async begin(providerId, reconnectId) {
      await delay();
      return newSession(providerId, reconnectId);
    },
    async session(id, signal) {
      await delay(signal);
      const value = getSession(id);
      if (value.state === "authorizing" && value.authorizeAt! <= now()) {
        if (scenario === "Connection failed") value.state = "failed";
        else {
          const account = value.reconnectId
            ? connection(value.reconnectId)
            : {
                id: `DEMO-WA-${String(++count).padStart(3, "0")}`,
                providerId: value.providerId,
                bankId: bank === "All permitted members" ? "LAPNET" : bank,
                displayName: `Demo WhatsApp account ${count}`,
                maskedPhone: "+856 20 •••• 4199",
                status: "connected" as const,
                lastActivityAt: stamp(),
              };
          account.status = "connected";
          account.lastActivityAt = stamp();
          if (!value.reconnectId) connections.push(account);
          config(account.id).enabled = false;
          value.state = "connected";
          value.connection = clone(account);
        }
      }
      return clone(value);
    },
    async refreshSession(id) {
      await delay();
      const value = getSession(id);
      if (value.state === "connected") throw new WaError("conflict");
      value.state = "cancelled";
      return newSession(value.providerId, value.reconnectId);
    },
    async cancelSession(id) {
      const value = sessions.get(id);
      if (value && value.state !== "connected") {
        value.state = "cancelled";
        value.qrImageDataUrl = null;
      }
    },
    async simulateSession(id, action) {
      writable();
      const value = getSession(id);
      if (!["waiting-scan", "authorizing"].includes(value.state)) throw new WaError("conflict");
      if (action === "expire") {
        value.expiresAt = new Date(now() - 1).toISOString();
        value.state = "expired";
      } else if (action === "fail") value.state = "failed";
      else {
        value.state = "authorizing";
        value.authorizeAt = now() + 900;
      }
      return clone(value);
    },
    async destinations(id, signal) {
      await delay(signal);
      return clone(destinations(id));
    },
    async configuration(id, signal) {
      await delay(signal);
      return clone(config(id));
    },
    async saveDestinations(id, ids, revision) {
      await delay();
      writable();
      online(id);
      const value = checkRevision(id, revision),
        available = destinations(id);
      if (
        ids.some((id) => !available.some((item) => item.id === id && item.access === "available"))
      )
        throw new WaError("destination-lost");
      value.destinationIds = [...new Set(ids)];
      value.enabled = false;
      return revise(value);
    },
    async setAutomation(id, enabled, revision) {
      await delay();
      writable();
      const account = online(id),
        value = checkRevision(id, revision);
      if (
        enabled &&
        !waConfigurationUsable(account, provider(account.providerId), value, destinations(id))
      )
        throw new WaError("destination-lost");
      value.enabled = enabled;
      return revise(value);
    },
    async disconnect(id) {
      await delay();
      writable();
      const account = connection(id);
      account.status = "disconnected";
      account.lastActivityAt = stamp();
      const value = config(id);
      value.enabled = false;
      revise(value);
      return clone(account);
    },
    async sendTest(id, ids, revision, requestId) {
      await delay();
      writable();
      const account = online(id);
      if (!provider(account.providerId).capabilities.testMessages) throw new WaError("unsupported");
      if (tests.has(requestId)) return clone(tests.get(requestId)!.run);
      const value = checkRevision(id, revision);
      if (
        !ids.length ||
        ids.length !== value.destinationIds.length ||
        ids.some(
          (id) =>
            !value.destinationIds.includes(id) ||
            !destinations(account.id).some((item) => item.id === id && item.access === "available"),
        )
      )
        throw new WaError("destination-lost");
      const run: WaTestRun = {
        requestId,
        connectionId: id,
        destinationIds: [...ids],
        status: "pending",
        updatedAt: stamp(),
      };
      tests.set(requestId, { run, finishAt: now() + 700 });
      value.lastTest = clone(run);
      return clone(run);
    },
    async testStatus(requestId, signal) {
      await delay(signal);
      const value = tests.get(requestId);
      if (!value) throw new WaError("unavailable");
      connection(value.run.connectionId);
      if (value.finishAt <= now()) {
        value.run.status =
          scenario === "Test failed"
            ? "failed"
            : scenario === "Test outcome unknown"
              ? "unknown"
              : "delivered";
        value.run.updatedAt = stamp();
        config(value.run.connectionId).lastTest = clone(value.run);
      }
      return clone(value.run);
    },
  };
  return service;
}
