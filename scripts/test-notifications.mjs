import assert from "node:assert/strict";
import {
  portalNotifications, initialNotificationRead, scopedNotifications, canReadNotification,
  notificationAllBanks, notificationSnapshot, updateNotificationRead, inNotificationPeriod,
} from "../src/notification-data.ts";
const pages = ["Notifications", "Alerts", "Transactions", "Reconciliation", "Reversal Monitoring", "Member Bank Monitoring", "Health & rollout"];
const admin = { bank: notificationAllBanks, bankStaff: false, pages };
const member = { bank: "TEST_A", bankStaff: true, pages: pages.filter((page) => page !== "Health & rollout") };
const sre = { bank: notificationAllBanks, bankStaff: false, pages: ["Notifications", "Health & rollout"] };
const all = scopedNotifications(admin), own = scopedNotifications(member);
assert.equal(all.length, 13);
assert.equal(all.filter((item) => !initialNotificationRead.includes(item.id)).length, 9);
assert.equal(own.length, 7);
assert.equal(own.filter((item) => !initialNotificationRead.includes(item.id)).length, 4);
assert.ok(own.every((item) => !item.internal && item.banks.includes("TEST_A")));
assert.equal(scopedNotifications(sre).length, 3);
assert.equal(scopedNotifications({ ...admin, pages: ["Notifications", "Approvals"] }).length, 0);
assert.equal(scopedNotifications({ ...admin, pages: [] }).length, 0);
assert.equal(scopedNotifications({ ...member, bank: notificationAllBanks }).length, 0);
assert.equal(scopedNotifications({ ...member, pages }).length, 7); // Internal visibility is a separate boundary.
assert.equal(new Set(all.map((item) => item.id)).size, all.length);
for (const item of all) {
  assert.ok(Date.parse(item.received) <= Date.parse(notificationSnapshot));
  assert.ok(item.related.length > 0);
  assert.ok(item.related.some((link) => link.page === item.requiredPage));
  assert.equal(canReadNotification(item, member), own.includes(item));
}
const scopedA = scopedNotifications({ ...admin, bank: "TEST_A" });
assert.equal(scopedA.length, 9);
assert.ok(scopedA.every((item) => item.banks.includes("TEST_A") || item.banks.length === 0));
assert.equal(all.filter((item) => inNotificationPeriod(item, "Last 5 minutes")).length, 7);
assert.equal(all.filter((item) => inNotificationPeriod(item, "Last 15 minutes")).length, 13);
assert.equal(inNotificationPeriod({ ...all[0], received: "2026-12-17T10:16:00+07:00" }, "All time"), false);
const before = JSON.stringify(portalNotifications), current = [...initialNotificationRead];
const ownIds = own.map((item) => item.id), changed = updateNotificationRead(current, [...ownIds, "NTF-008", "forged"], true, ownIds);
assert.equal(own.filter((item) => !changed.includes(item.id)).length, 0);
assert.ok(!changed.includes("NTF-008"));
assert.ok(!changed.includes("forged"));
assert.deepEqual(current, initialNotificationRead);
assert.equal(JSON.stringify(portalNotifications), before);
assert.equal(new Set(changed).size, changed.length);
assert.deepEqual(updateNotificationRead(changed, ownIds, true, ownIds), changed);
const unread = updateNotificationRead(changed, ["NTF-001", "NTF-012"], false, ownIds);
assert.ok(!unread.includes("NTF-001"));
assert.ok(unread.includes("NTF-012")); // Hidden shared entry was not changed.
const identities = { analyst: changed, supervisor: [...initialNotificationRead] };
assert.equal(all.filter((item) => !identities.supervisor.includes(item.id)).length, 9);
assert.notDeepEqual(identities.analyst, identities.supervisor);
console.log("Notification checks passed: scope, audience, page permissions, periods, read isolation, bulk restrictions and immutable event records.");
