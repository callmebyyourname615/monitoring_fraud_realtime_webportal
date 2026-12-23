import assert from "node:assert/strict";
import { createWhatsAppDemoService } from "../src/whatsapp-demo.ts";
import {
  createWhatsAppHttpService,
  waQrImage,
  waSessionDto,
  waSessionState,
  canManageWhatsApp,
} from "../src/whatsapp-service.ts";
let now = Date.parse("2026-12-21T10:00:00Z");
const s = createWhatsAppDemoService("All permitted members", true, () => now);
const error = (code) => (issue) => issue.code === code;
assert.equal((await s.bootstrap()).connections.length, 4);
assert.equal(canManageWhatsApp("AU-06"), false);
const c = "DEMO-WA-001";
let cfg = await s.configuration(c);
const groups = await s.destinations(c);
const duplicateNames = groups.filter((g) => g.name === "Risk review");
assert.equal(duplicateNames.length, 2);
assert.notEqual(duplicateNames[0].id, duplicateNames[1].id);
cfg = await s.saveDestinations(
  c,
  duplicateNames.map((g) => g.id),
  cfg.revision,
);
assert.equal(cfg.enabled, false);
assert.deepEqual((await s.configuration(c)).destinationIds, cfg.destinationIds);
await assert.rejects(s.setAutomation(c, true, "stale"), error("conflict"));
cfg = await s.setAutomation(c, true, cfg.revision);
assert.equal(cfg.enabled, true);
const test = await s.sendTest(c, cfg.destinationIds, cfg.revision, "test-1");
assert.equal(test.status, "pending");
assert.deepEqual(await s.sendTest(c, cfg.destinationIds, cfg.revision, "test-1"), test);
now += 1000;
assert.equal((await s.testStatus("test-1")).status, "delivered");
s.setScenario("Group access lost");
cfg = await s.configuration(c);
assert.equal(cfg.enabled, false);
await assert.rejects(s.saveDestinations(c, [`${c}-OPS`], cfg.revision), error("destination-lost"));
s.setScenario("Ready");
await s.disconnect(c);
await assert.rejects(s.destinations(c), error("disconnected"));
let session = await s.begin("DEMO-QR", c);
assert.equal(session.qrImageDataUrl, null);
await s.simulateSession(session.id, "scan");
now += 1000;
session = await s.session(session.id);
assert.equal(session.state, "connected");
assert.equal(session.connection.id, c);
assert.equal((await s.bootstrap()).connections.length, 4);
assert.equal((await s.configuration(c)).enabled, false);
assert.equal((await s.configuration(c)).destinationIds.length, 2);
let expiry = await s.begin("DEMO-QR");
now += 46000;
assert.equal(waSessionState(expiry, now), "expired");
assert.equal((await s.session(expiry.id)).state, "expired");
const refreshed = await s.refreshSession(expiry.id);
assert.notEqual(refreshed.id, expiry.id);
await s.cancelSession(refreshed.id);
await assert.rejects(s.simulateSession(refreshed.id, "scan"), error("conflict"));
await assert.rejects(s.begin("DEMO-API"), error("unsupported"));
await assert.rejects(s.destinations("DEMO-WA-003"), error("unsupported"));
const readOnly = createWhatsAppDemoService("TEST_A", false, () => now);
assert.equal((await readOnly.bootstrap()).connections.length, 1);
await assert.rejects(readOnly.begin("DEMO-QR"), error("forbidden"));
for (const [scenario, code] of [
  ["List failed", "failed"],
  ["Service unavailable", "unavailable"],
]) {
  s.setScenario(scenario);
  await assert.rejects(s.bootstrap(), error(code));
}
s.setScenario("No groups");
assert.deepEqual(await s.destinations(c), []);
s.setScenario("Ready");
cfg = await s.configuration(c);
for (const [scenario, status] of [
  ["Test failed", "failed"],
  ["Test outcome unknown", "unknown"],
]) {
  s.setScenario(scenario);
  const r = await s.sendTest(c, cfg.destinationIds, cfg.revision, scenario);
  now += 1000;
  assert.equal((await s.testStatus(r.requestId)).status, status);
}
assert.equal(waQrImage("https://example.com/qr.png"), null);
assert.equal(waQrImage("data:image/svg+xml;base64,PHN2Zz4="), null);
assert.throws(
  () => waSessionDto({ ...expiry, state: "waiting-scan", qrImageDataUrl: null }),
  error("failed"),
);
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async () =>
    new Response("<html>app shell</html>", { headers: { "Content-Type": "text/html" } });
  await assert.rejects(createWhatsAppHttpService("TEST_A").bootstrap(), error("unavailable"));
  globalThis.fetch = async () =>
    Response.json({ schemaVersion: 1, environment: "demo", providers: [], connections: [] });
  await assert.rejects(createWhatsAppHttpService("TEST_A").bootstrap(), error("unavailable"));
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls++;
    assert.equal(init.cache, "no-store");
    return Response.json({
      schemaVersion: 1,
      environment: "production",
      csrfToken: "test-only-csrf",
      providers: [],
      connections: [],
    });
  };
  const http = createWhatsAppHttpService("TEST_A");
  await http.bootstrap();
  assert.equal(calls, 1);
  globalThis.fetch = async (_url, init) => {
    calls++;
    assert.equal(init.headers["X-CSRF-Token"], "test-only-csrf");
    throw new Error("network");
  };
  await assert.rejects(http.sendTest(c, [], cfg.revision, "uncertain"), error("unknown"));
  assert.equal(calls, 2, "uncertain POST must not retry");
} finally {
  globalThis.fetch = originalFetch;
}
console.log(
  "WhatsApp passed: scope/permissions, separate configuration, stable IDs, expiry, reconnect, capabilities, delivery outcomes and production transport.",
);
