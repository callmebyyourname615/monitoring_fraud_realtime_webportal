export const userOrganizations = ["LAPNET", "TEST_A", "TEST_B", "TEST_C"] as const;
export type UserOrganization = (typeof userOrganizations)[number];
export const userRoles = [
  {
    name: "LAPNET Admin",
    organization: "LAPNET",
    capabilities: ["Manage portal users", "Read all member banks", "Review portal configuration"],
  },
  {
    name: "LAPNET Supervisor",
    organization: "LAPNET",
    capabilities: ["Read all member banks", "Review investigations", "Review proposed changes"],
  },
  {
    name: "LAPNET Analyst",
    organization: "LAPNET",
    capabilities: ["Read all member banks", "Review investigations"],
  },
  {
    name: "LAPNET Auditor",
    organization: "LAPNET",
    capabilities: ["Read user directory", "Review access history"],
  },
  { name: "LAPNET SRE", organization: "LAPNET", capabilities: ["Monitor service health"] },
  {
    name: "Bank Admin",
    organization: "Member bank",
    capabilities: ["Manage own bank users", "Read own bank activity"],
  },
  {
    name: "Bank Operator",
    organization: "Member bank",
    capabilities: ["Read own bank activity", "Review own bank exceptions"],
  },
  { name: "Bank Viewer", organization: "Member bank", capabilities: ["Read own bank activity"] },
] as const;
export type UserRole = (typeof userRoles)[number]["name"];
export type UserStatus = "Active" | "Pending setup" | "Suspended";
export type PortalUser = {
  id: string;
  name: string;
  email: string;
  organization: UserOrganization;
  role: UserRole;
  status: UserStatus;
  mfa: "Enrolled" | "Not enrolled";
  lastLogin: string | null;
  created: string;
};
export type UserEvent = {
  id: string;
  userId: string;
  actor: string;
  at: string;
  action: string;
  from: string;
  to: string;
};
export type UserDirectory = { users: PortalUser[]; events: UserEvent[] };
export type UserAccess = { actorId: string; scope: string };
export type UserDraft = Pick<PortalUser, "name" | "email" | "organization" | "role">;
export type UserCommand =
  | { type: "create"; draft: UserDraft }
  | { type: "edit"; id: string; name: string; role: UserRole }
  | { type: "status"; id: string; status: UserStatus };
export const initialUserFilters = {
  tab: "All users",
  organization: "All organizations",
  role: "All roles",
  sort: "name",
};
export type UserFilters = typeof initialUserFilters;
export const bankAdminIdentity = "BA-08";
export const portalAdminIdentity = "LA-07";
export function canAccessUsers(actorId: string) {
  return [portalAdminIdentity, bankAdminIdentity, "AU-06"].includes(actorId);
}
export function canManageUsers(actorId: string) {
  return [portalAdminIdentity, bankAdminIdentity].includes(actorId);
}
export function permittedUserOrganizations(access: UserAccess): readonly UserOrganization[] {
  if (!canAccessUsers(access.actorId)) return [];
  if (access.actorId === bankAdminIdentity) return ["TEST_A"];
  return access.scope === "All permitted members"
    ? userOrganizations
    : userOrganizations.filter((org) => org === access.scope);
}
export function scopedUsers(directory: UserDirectory, access: UserAccess) {
  const organizations = permittedUserOrganizations(access);
  return directory.users.filter((user) => organizations.includes(user.organization));
}
export function rolesForOrganization(organization: string) {
  return userRoles.filter(
    (role) => role.organization === (organization === "LAPNET" ? "LAPNET" : "Member bank"),
  );
}
export function currentDirectoryUser(actorId: string) {
  return actorId === portalAdminIdentity
    ? "USR-001"
    : actorId === bankAdminIdentity
      ? "USR-005"
      : actorId === "AU-06"
        ? "USR-004"
        : "";
}
export function initialUserDirectory(): UserDirectory {
  const created = "2026-12-01T09:00:00+07:00";
  return {
    users: [
      {
        id: "USR-001",
        name: "Jamie Vale",
        email: "jamie.vale@lapnet.example",
        organization: "LAPNET",
        role: "LAPNET Admin",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-17T09:58:00+07:00",
        created,
      },
      {
        id: "USR-002",
        name: "Riley Stone",
        email: "riley.stone@lapnet.example",
        organization: "LAPNET",
        role: "LAPNET Admin",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-16T14:12:00+07:00",
        created,
      },
      {
        id: "USR-003",
        name: "Alex North",
        email: "alex.north@lapnet.example",
        organization: "LAPNET",
        role: "LAPNET Analyst",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-17T09:45:00+07:00",
        created,
      },
      {
        id: "USR-004",
        name: "Avery Urban",
        email: "avery.urban@lapnet.example",
        organization: "LAPNET",
        role: "LAPNET Auditor",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-16T10:30:00+07:00",
        created,
      },
      {
        id: "USR-005",
        name: "Taylor Brook",
        email: "taylor.brook@bcel.example",
        organization: "TEST_A",
        role: "Bank Admin",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-17T10:04:00+07:00",
        created,
      },
      {
        id: "USR-006",
        name: "Morgan Brook",
        email: "morgan.brook@bcel.example",
        organization: "TEST_A",
        role: "Bank Operator",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-17T09:52:00+07:00",
        created,
      },
      {
        id: "USR-007",
        name: "Drew Ellis",
        email: "drew.ellis@bcel.example",
        organization: "TEST_A",
        role: "Bank Viewer",
        status: "Pending setup",
        mfa: "Not enrolled",
        lastLogin: null,
        created,
      },
      {
        id: "USR-008",
        name: "Casey Gray",
        email: "casey.gray@ldb.example",
        organization: "TEST_B",
        role: "Bank Admin",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-17T09:40:00+07:00",
        created,
      },
      {
        id: "USR-009",
        name: "Jordan Quinn",
        email: "jordan.quinn@ldb.example",
        organization: "TEST_B",
        role: "Bank Operator",
        status: "Suspended",
        mfa: "Enrolled",
        lastLogin: "2026-12-12T11:10:00+07:00",
        created,
      },
      {
        id: "USR-010",
        name: "Robin Lee",
        email: "robin.lee@jdb.example",
        organization: "TEST_C",
        role: "Bank Admin",
        status: "Active",
        mfa: "Enrolled",
        lastLogin: "2026-12-17T10:06:00+07:00",
        created,
      },
      {
        id: "USR-011",
        name: "Cameron Park",
        email: "cameron.park@jdb.example",
        organization: "TEST_C",
        role: "Bank Viewer",
        status: "Pending setup",
        mfa: "Not enrolled",
        lastLogin: null,
        created,
      },
    ],
    events: [],
  };
}
export function applyUserCommand(
  directory: UserDirectory,
  access: UserAccess,
  command: UserCommand,
  at: string,
): { directory: UserDirectory; error?: string } {
  const deny = (error: string) => ({ directory, error });
  if (!canManageUsers(access.actorId))
    return deny("User management is read only for this identity.");
  const actor = directory.users.find((user) => user.id === currentDirectoryUser(access.actorId));
  const expectedRole = access.actorId === portalAdminIdentity ? "LAPNET Admin" : "Bank Admin";
  if (!actor || actor.status !== "Active" || actor.role !== expectedRole)
    return deny("This administrator is not active.");
  const organizations = permittedUserOrganizations(access);
  let next: PortalUser;
  let action: string, from: string, to: string;
  if (command.type === "create") {
    const draft = command.draft;
    if (!organizations.includes(draft.organization))
      return deny("This organization is outside your scope.");
    if (!rolesForOrganization(draft.organization).some((role) => role.name === draft.role))
      return deny("Choose a role for this organization.");
    if (!draft.name.trim() || !draft.email.trim()) return deny("Enter a name and email address.");
    if (
      directory.users.some((user) => user.email.toLowerCase() === draft.email.trim().toLowerCase())
    )
      return deny("This email address already exists.");
    const number = Math.max(0, ...directory.users.map((user) => Number(user.id.slice(4)))) + 1;
    next = {
      ...draft,
      name: draft.name.trim(),
      email: draft.email.trim().toLowerCase(),
      id: `USR-${String(number).padStart(3, "0")}`,
      status: "Pending setup",
      mfa: "Not enrolled",
      lastLogin: null,
      created: at,
    };
    action = "Demo user created";
    from = "—";
    to = next.role;
  } else {
    const existing = scopedUsers(directory, access).find((user) => user.id === command.id);
    if (!existing) return deny("Record unavailable in this scope");
    if (existing.id === actor.id)
      return deny("Your own administrator account cannot be changed here.");
    next =
      command.type === "edit"
        ? { ...existing, name: command.name.trim(), role: command.role }
        : { ...existing, status: command.status };
    if (!next.name) return deny("Enter a name and email address.");
    if (!rolesForOrganization(existing.organization).some((role) => role.name === next.role))
      return deny("Choose a role for this organization.");
    if (
      command.type === "status" &&
      !(
        (existing.status === "Pending setup" && next.status === "Active") ||
        (existing.status === "Active" && next.status === "Suspended") ||
        (existing.status === "Suspended" && next.status === "Active")
      )
    )
      return deny("This status change is unavailable.");
    const adminRole = existing.organization === "LAPNET" ? "LAPNET Admin" : "Bank Admin";
    if (
      existing.role === adminRole &&
      existing.status === "Active" &&
      (next.role !== adminRole || next.status !== "Active") &&
      !directory.users.some(
        (user) =>
          user.id !== existing.id &&
          user.organization === existing.organization &&
          user.role === adminRole &&
          user.status === "Active",
      )
    )
      return deny("Keep at least one active administrator for this organization.");
    action = command.type === "edit" ? "Demo user updated" : "Demo user status changed";
    from = command.type === "edit" ? `${existing.name} · ${existing.role}` : existing.status;
    to = command.type === "edit" ? `${next.name} · ${next.role}` : next.status;
    if (JSON.stringify(existing) === JSON.stringify(next)) return { directory };
  }
  const event: UserEvent = {
    id: `UE-${directory.events.length + 1}`,
    userId: next.id,
    actor: actor.name,
    at,
    action,
    from,
    to,
  };
  return {
    directory: {
      users:
        command.type === "create"
          ? [...directory.users, next]
          : directory.users.map((user) => (user.id === next.id ? next : user)),
      events: [...directory.events, event],
    },
  };
}
