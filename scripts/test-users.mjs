import assert from "node:assert/strict";
import {
  applyUserCommand,
  initialUserDirectory,
  scopedUsers,
  permittedUserOrganizations,
  rolesForOrganization,
  canAccessUsers,
} from "../src/user-data.ts";
const initial = initialUserDirectory();
const snapshot = JSON.stringify(initial);
const at = "2026-12-19T10:00:00+07:00";
const admin = { actorId: "LA-07", scope: "All permitted members" };
const bank = { actorId: "BA-08", scope: "All permitted members" };
const auditor = { actorId: "AU-06", scope: "All permitted members" };
const draft = {
  name: "Test User",
  email: "test@bank.example",
  organization: "TEST_A",
  role: "Bank Operator",
};
const run = (access, command, directory = initial) =>
  applyUserCommand(directory, access, command, at);
const denied = (access, command, directory = initial) => {
  const result = run(access, command, directory);
  assert.ok(result.error);
  assert.equal(result.directory, directory);
  return result;
};
assert.equal(initial.users.length, 11);
assert.equal(scopedUsers(initial, bank).length, 3);
assert.deepEqual(permittedUserOrganizations({ ...bank, scope: "TEST_C" }), ["TEST_A"]);
assert.equal(scopedUsers(initial, { ...admin, scope: "TEST_B" }).length, 2);
assert.equal(scopedUsers(initial, auditor).length, 11);
assert.equal(scopedUsers(initial, { actorId: "AN-01", scope: admin.scope }).length, 0);
assert.equal(canAccessUsers("MB-03"), false);
assert.ok(rolesForOrganization("TEST_A").every((role) => role.organization === "Member bank"));
denied(auditor, { type: "create", draft });
denied({ actorId: "AN-01", scope: admin.scope }, { type: "create", draft });
denied(bank, { type: "create", draft: { ...draft, organization: "TEST_B" } });
denied(bank, { type: "create", draft: { ...draft, role: "LAPNET Admin" } });
denied(bank, { type: "create", draft: { ...draft, organization: "LAPNET", role: "LAPNET Admin" } });
denied({ ...admin, scope: "TEST_B" }, { type: "create", draft });
denied(bank, { type: "status", id: "USR-008", status: "Suspended" });
denied(bank, { type: "edit", id: "USR-006", name: "Escalated", role: "LAPNET Admin" });
denied(admin, { type: "create", draft: { ...draft, email: " MORGAN.BROOK@BCEL.EXAMPLE " } });
denied(admin, { type: "create", draft: { ...draft, name: "   " } });
for (const [identity, id] of [
  [admin, "USR-001"],
  [bank, "USR-005"],
]) {
  denied(identity, { type: "status", id, status: "Suspended" });
  denied(identity, { type: "edit", id, name: "Changed", role: "Bank Viewer" });
}
denied(admin, { type: "status", id: "USR-008", status: "Suspended" }); // Last active LDB admin.
denied(admin, { type: "edit", id: "USR-010", name: "Robin Lee", role: "Bank Viewer" }); // Last active JDB admin.
denied(admin, { type: "status", id: "USR-006", status: "Pending setup" });
let result = run(bank, {
  type: "create",
  draft: { ...draft, name: " Test User ", email: " TEST@BANK.EXAMPLE " },
});
assert.equal(result.error, undefined);
const created = result.directory.users.at(-1);
assert.equal(created.id, "USR-012");
assert.equal(created.name, "Test User");
assert.equal(created.email, "test@bank.example");
assert.equal(created.status, "Pending setup");
assert.equal(created.mfa, "Not enrolled");
assert.equal(created.lastLogin, null);
assert.equal(result.directory.events.length, 1);
assert.equal(result.directory.events[0].actor, "Taylor Brook");
assert.equal(result.directory.events[0].userId, created.id);
assert.equal(JSON.stringify(initial), snapshot);
assert.equal(
  scopedUsers(result.directory, { ...admin, scope: "TEST_B" }).some(
    (user) => user.id === created.id,
  ),
  false,
);
result = run(bank, { type: "status", id: created.id, status: "Active" }, result.directory);
assert.equal(result.directory.users.at(-1).status, "Active");
assert.equal(result.directory.users.at(-1).lastLogin, null); // Activation is not a sign-in or MFA enrollment.
assert.equal(result.directory.users.at(-1).mfa, "Not enrolled");
result = run(
  bank,
  { type: "edit", id: created.id, name: "Updated Test", role: "Bank Viewer" },
  result.directory,
);
assert.equal(result.directory.users.at(-1).role, "Bank Viewer");
result = run(bank, { type: "status", id: created.id, status: "Suspended" }, result.directory);
assert.equal(result.directory.events.length, 4);
result = run(bank, { type: "status", id: created.id, status: "Active" }, result.directory);
assert.equal(result.directory.users.at(-1).status, "Active");
const internal = run(admin, {
  type: "create",
  draft: { ...draft, organization: "LAPNET", role: "LAPNET Admin" },
});
assert.equal(internal.directory.users.at(-1).role, "LAPNET Admin");
const disabledAdmin = {
  ...initial,
  users: initial.users.map((user) =>
    user.id === "USR-005" ? { ...user, status: "Suspended" } : user,
  ),
};
denied(bank, { type: "create", draft }, disabledAdmin);
const demotedAdmin = {
  ...initial,
  users: initial.users.map((user) =>
    user.id === "USR-005" ? { ...user, role: "Bank Viewer" } : user,
  ),
};
denied(bank, { type: "create", draft }, demotedAdmin);
const onlyOneInternalAdmin = {
  ...initial,
  users: initial.users.map((user) =>
    user.id === "USR-001" ? { ...user, status: "Suspended" } : user,
  ),
};
// An inactive actor cannot mutate the remaining administrator either.
denied(admin, { type: "status", id: "USR-002", status: "Suspended" }, onlyOneInternalAdmin);
assert.equal(
  new Set(result.directory.events.map((event) => event.id)).size,
  result.directory.events.length,
);
console.log(
  "User directory checks passed: bank isolation, role boundaries, read-only access, self/last-admin protection, duplicate emails, status transitions, immutable records and local activity.",
);
