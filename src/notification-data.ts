export type PortalNotification = {
  id: string;
  title: string;
  category: "Fraud" | "System" | "Reversal";
  priority: "High" | "Medium" | "Low";
  received: string;
  banks: string[];
  internal: boolean;
  requiredPage: string;
  source: string;
  body: string;
  initiallyRead?: boolean;
  related: { page: string; id: string; label: string }[];
};
export type NotificationAccess = { bank: string; bankStaff: boolean; pages: readonly string[] };
export type NotificationFilters = {
  reading: string;
  category: string;
  priority: string;
  bank: string;
  period: string;
  sort: string;
};
export const notificationAllBanks = "All permitted members";
export const notificationSnapshot = "2026-12-17T10:15:00+07:00";
export const initialNotificationFilters: NotificationFilters = {
  reading: "All notifications",
  category: "All categories",
  priority: "All priorities",
  bank: notificationAllBanks,
  period: "All time",
  sort: "newest",
};
const received = (time: string) => `2026-12-17T${time}+07:00`;
export const portalNotifications: PortalNotification[] = [
  {
    id: "NTF-001",
    title: "Payment blocked for review",
    category: "Fraud",
    priority: "High",
    received: received("10:01:01"),
    banks: ["TEST_A"],
    internal: false,
    requiredPage: "Alerts",
    source: "EV-01",
    body: "The gateway recorded a block before Core dispatch. This is a review signal, not a confirmed fraud label. Open the linked alert for its current review state.",
    related: [
      { page: "Alerts", id: "AL-01", label: "View alert" },
      { page: "Transactions", id: "Q-01", label: "View transaction" },
    ],
  },
  {
    id: "NTF-002",
    title: "Core outcome needs confirmation",
    category: "System",
    priority: "Medium",
    received: received("10:03:00"),
    banks: ["TEST_A"],
    internal: false,
    requiredPage: "Alerts",
    source: "EV-03",
    body: "The recorded request was forwarded with an unknown Core outcome. A missing confirmation does not establish payment failure. Review the linked request and reconciliation evidence.",
    related: [
      { page: "Alerts", id: "AL-03", label: "View alert" },
      { page: "Transactions", id: "Q-03", label: "View transaction" },
      { page: "Reconciliation", id: "Q-03", label: "View reconciliation" },
    ],
  },
  {
    id: "NTF-003",
    title: "Reversal awaiting confirmation",
    category: "Reversal",
    priority: "Medium",
    received: received("10:08:00"),
    banks: ["TEST_A", "TEST_B"],
    internal: false,
    requiredPage: "Reversal Monitoring",
    source: "REV-001",
    body: "A reversal request is recorded for REV-001. The source has not confirmed processing or returned funds. Opening this notice does not initiate a reversal.",
    related: [{ page: "Reversal Monitoring", id: "REV-001", label: "View reversal" }],
  },
  {
    id: "NTF-004",
    title: "Reversal processing observed",
    category: "Reversal",
    priority: "Medium",
    received: received("10:12:00"),
    banks: ["TEST_B", "TEST_A"],
    internal: false,
    requiredPage: "Reversal Monitoring",
    source: "REV-002",
    initiallyRead: true,
    body: "The source records REV-002 as processing. Financial completion and the returned amount remain unconfirmed.",
    related: [{ page: "Reversal Monitoring", id: "REV-002", label: "View reversal" }],
  },
  {
    id: "NTF-005",
    title: "Reversal failed at source",
    category: "Reversal",
    priority: "High",
    received: received("10:05:00"),
    banks: ["TEST_C", "TEST_A"],
    internal: false,
    requiredPage: "Reversal Monitoring",
    source: "REV-004",
    body: "The reversal operation for REV-004 failed in the source snapshot. There is no confirmed returned amount. Review the original record before following the agreed procedure.",
    related: [{ page: "Reversal Monitoring", id: "REV-004", label: "View reversal" }],
  },
  {
    id: "NTF-006",
    title: "Reversal completion recorded",
    category: "Reversal",
    priority: "Low",
    received: received("10:09:00"),
    banks: ["TEST_A", "TEST_C"],
    internal: false,
    requiredPage: "Reversal Monitoring",
    source: "REV-003",
    initiallyRead: true,
    body: "Separate source evidence records the completed return for REV-003. The original payment's failed outcome is retained unchanged.",
    related: [{ page: "Reversal Monitoring", id: "REV-003", label: "View reversal" }],
  },
  {
    id: "NTF-007",
    title: "Reversal outcome remains unknown",
    category: "Reversal",
    priority: "Medium",
    received: received("10:00:00"),
    banks: ["TEST_B", "TEST_C"],
    internal: false,
    requiredPage: "Reversal Monitoring",
    source: "REV-006",
    body: "Neither the original financial outcome nor reversal completion is established for REV-006. Await authoritative source confirmation.",
    related: [{ page: "Reversal Monitoring", id: "REV-006", label: "View reversal" }],
  },
  {
    id: "NTF-008",
    title: "Bank connection offline",
    category: "System",
    priority: "High",
    received: received("10:14:59"),
    banks: ["TEST_B"],
    internal: false,
    requiredPage: "Member Bank Monitoring",
    source: "TEST_B",
    body: "An explicit synthetic probe reports an offline LDB connection. Earlier successful transactions retain their recorded outcomes.",
    related: [{ page: "Member Bank Monitoring", id: "TEST_B", label: "View bank monitoring" }],
  },
  {
    id: "NTF-009",
    title: "Bank connection responding",
    category: "System",
    priority: "Low",
    received: received("10:14:58"),
    banks: ["TEST_A"],
    internal: false,
    requiredPage: "Member Bank Monitoring",
    source: "TEST_A",
    initiallyRead: true,
    body: "The latest synthetic BCEL connection probe received a response. Connection availability does not confirm individual financial outcomes.",
    related: [{ page: "Member Bank Monitoring", id: "TEST_A", label: "View bank monitoring" }],
  },
  {
    id: "NTF-010",
    title: "Core service response degraded",
    category: "System",
    priority: "Medium",
    received: received("10:14:56"),
    banks: ["TEST_A"],
    internal: true,
    requiredPage: "Health & rollout",
    source: "SVC-CORE",
    body: "The stored Core connection probe reports degraded response times. Service telemetry and financial payment outcomes remain separate observations.",
    related: [{ page: "Health & rollout", id: "SVC-CORE", label: "View service health" }],
  },
  {
    id: "NTF-011",
    title: "Outbox publication delayed",
    category: "System",
    priority: "Medium",
    received: received("10:14:57"),
    banks: ["TEST_B"],
    internal: true,
    requiredPage: "Health & rollout",
    source: "SVC-OUTBOX",
    body: "The outbox source observation records 36 pending events and 24 seconds of publication lag. No payment replay or resend is initiated by this notice.",
    related: [{ page: "Health & rollout", id: "SVC-OUTBOX", label: "View service health" }],
  },
  {
    id: "NTF-012",
    title: "Database probe healthy",
    category: "System",
    priority: "Low",
    received: received("10:14:59"),
    banks: [],
    internal: true,
    requiredPage: "Health & rollout",
    source: "SVC-DATABASE",
    initiallyRead: true,
    body: "The shared database persistence probe is healthy in the stored source observation. This does not establish the health of downstream services.",
    related: [{ page: "Health & rollout", id: "SVC-DATABASE", label: "View service health" }],
  },
  {
    id: "NTF-013",
    title: "Bank telemetry unavailable",
    category: "System",
    priority: "Medium",
    received: received("10:15:00"),
    banks: ["TEST_C"],
    internal: false,
    requiredPage: "Member Bank Monitoring",
    source: "TEST_C",
    body: "No fresh observation establishes JDB's current connection state. The earlier offline probe is historical evidence; missing counters are not zero.",
    related: [{ page: "Member Bank Monitoring", id: "TEST_C", label: "View bank monitoring" }],
  },
];
export const initialNotificationRead = portalNotifications
  .filter((item) => item.initiallyRead)
  .map((item) => item.id);
export function canReadNotification(item: PortalNotification, access: NotificationAccess) {
  if (!access.pages.includes("Notifications") || !access.pages.includes(item.requiredPage))
    return false;
  if (access.bankStaff && (item.internal || access.bank === notificationAllBanks)) return false;
  if (!item.banks.length) return !access.bankStaff && item.internal;
  return access.bank === notificationAllBanks || item.banks.includes(access.bank);
}
export const scopedNotifications = (access: NotificationAccess) =>
  portalNotifications.filter((item) => canReadNotification(item, access));
export function updateNotificationRead(
  current: readonly string[],
  ids: readonly string[],
  read: boolean,
  permitted: readonly string[],
) {
  const allowed = new Set(permitted),
    result = new Set(current);
  for (const id of ids)
    if (allowed.has(id)) {
      if (read) result.add(id);
      else result.delete(id);
    }
  return [...result];
}
export function inNotificationPeriod(item: PortalNotification, period: string) {
  const age = Date.parse(notificationSnapshot) - Date.parse(item.received);
  return (
    age >= 0 && (period === "All time" || age <= (period === "Last 5 minutes" ? 5 : 15) * 60000)
  );
}
export const notificationRank = (priority: string) =>
  priority === "High" ? 0 : priority === "Medium" ? 1 : 2;
export const notificationTime = (value: string) => `${value.slice(11, 19)} ICT`;
export const notificationDate = (value: string) =>
  new Date(value.slice(0, 10)).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
