import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import BankLogo, { liveBanks } from "./bank-logo";
import { message, translateText, useLocale } from "./i18n/core";
import type { Ops } from "./operations";
import { Button, DataTable, Dialog, Facts, Icon, field } from "./portal-ui";
import {
  ReviewHeader as Header,
  ReviewSection as Section,
  ReviewStats as Stats,
  ReviewTabs as Tabs,
  ReviewSearch as Search,
  ReviewEmpty as Empty,
  useReviewNavigation,
} from "./review-ui";
import {
  canManageUsers,
  currentDirectoryUser,
  initialUserFilters,
  permittedUserOrganizations,
  rolesForOrganization,
  scopedUsers,
  userRoles,
  type PortalUser,
  type UserAccess,
  type UserCommand,
  type UserFilters,
  type UserOrganization,
  type UserRole,
  type UserStatus,
} from "./user-data";
import "./user-management.css";

const organizationName = (organization: string) => liveBanks[organization]?.name ?? organization;
function Organization({ organization }: { organization: string }) {
  return (
    <span className="um-organization">
      {organization !== "LAPNET" ? (
        <span className="um-bank-logo" aria-hidden="true">
          <BankLogo bank={organization} />
        </span>
      ) : (
        <span className="um-org-icon">
          <Icon name="shield" size={18} />
        </span>
      )}
      <span>{organizationName(organization)}</span>
    </span>
  );
}
function Status({ status }: { status: UserStatus }) {
  return (
    <span
      className={`um-status um-status-${status === "Active" ? "active" : status === "Suspended" ? "suspended" : "pending"}`}
    >
      <Icon
        name={status === "Active" ? "check" : status === "Suspended" ? "ban" : "clock"}
        size={15}
      />
      {status}
    </span>
  );
}
function Stamp({ at }: { at: string | null }) {
  const locale = useLocale();
  if (!at) return <span className="text-sub">Never signed in</span>;
  const date = new Date(at);
  return (
    <time dateTime={at}>
      {translateText(
        new Intl.DateTimeFormat("en-GB", {
          dateStyle: "medium",
          calendar: "gregory",
          timeZone: "Asia/Vientiane",
        }).format(date),
        locale,
      )}
      <span className="um-time">
        {new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Vientiane",
        }).format(date)}{" "}
        · ICT
      </span>
    </time>
  );
}
function Capabilities({ role }: { role: UserRole }) {
  return (
    <ul className="um-capabilities">
      {userRoles
        .find((item) => item.name === role)
        ?.capabilities.map((capability) => (
          <li key={capability}>
            <Icon name="check" size={16} />
            {capability}
          </li>
        ))}
    </ul>
  );
}
function UserForm({
  o,
  access,
  record,
  close,
  done,
}: {
  o: Ops;
  access: UserAccess;
  record?: PortalUser;
  close: () => void;
  done: (id?: string) => void;
}) {
  const organizations = permittedUserOrganizations(access);
  const [name, setName] = useState(record?.name ?? "");
  const [email, setEmail] = useState(record?.email ?? "");
  const [organization, setOrganization] = useState<UserOrganization>(
    record?.organization ?? organizations[0] ?? "TEST_A",
  );
  const [role, setRole] = useState<UserRole>(
    record?.role ?? (organizations[0] === "LAPNET" ? "LAPNET Analyst" : "Bank Viewer"),
  );
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  return (
    <Dialog title={record ? "Edit user" : "Create user"} close={close}>
      <form
        className="um-form"
        onSubmit={(event) => {
          event.preventDefault();
          const command: UserCommand = record
            ? { type: "edit", id: record.id, name, role }
            : { type: "create", draft: { name, email, organization, role } };
          const result = o.onUserCommand(command);
          if (result.error) {
            setError(result.error);
            requestAnimationFrame(() => errorRef.current?.focus());
            return;
          }
          done(result.id);
        }}
      >
        <label className="rv-field">
          <span>Full name</span>
          <input
            className={field}
            name="fullName"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={100}
            autoComplete="name"
          />
        </label>
        <label className="rv-field">
          <span>Email</span>
          <input
            className={field}
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            maxLength={254}
            disabled={!!record}
            autoComplete="email"
          />
        </label>
        <label className="rv-field">
          <span>Organization</span>
          <select
            aria-label="Organization"
            className={field}
            value={organization}
            disabled={!!record || organizations.length === 1}
            onChange={(event) => {
              const next = event.target.value as UserOrganization;
              setOrganization(next);
              setRole(next === "LAPNET" ? "LAPNET Analyst" : "Bank Viewer");
            }}
          >
            {organizations.map((value) => (
              <option key={value} value={value}>
                {organizationName(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="rv-field">
          <span>User role</span>
          <select
            aria-label="User role"
            className={field}
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
          >
            {rolesForOrganization(organization).map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <Capabilities role={role} />
        {error && (
          <p tabIndex={-1} ref={errorRef} role="alert" className="text-block">
            {error}
          </p>
        )}
        <div className="rv-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit">
            {record ? "Save demo changes" : "Create demo user"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
export default function UserManagement({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: UserFilters;
  setFilters: Dispatch<SetStateAction<UserFilters>>;
}) {
  const locale = useLocale();
  const { root, reference } = useReviewNavigation(o, "[data-user-list-title]");
  const access = { actorId: o.person.id, scope: o.scope };
  const permitted = scopedUsers(o.userDirectory, access);
  const organizations = permittedUserOrganizations(access);
  const organization = organizations.length === 1 ? organizations[0] : filters.organization;
  const scoped = permitted.filter(
    (user) => organization === "All organizations" || user.organization === organization,
  );
  const availableRoles = userRoles.filter((role) => scoped.some((user) => user.role === role.name));
  const roleFilter = availableRoles.some((role) => role.name === filters.role)
    ? filters.role
    : "All roles";
  const record = permitted.find((user) => user.id === o.id);
  const self = currentDirectoryUser(o.person.id);
  const actorRecord = o.userDirectory.users.find((user) => user.id === self);
  const manage =
    canManageUsers(o.person.id) &&
    actorRecord?.status === "Active" &&
    actorRecord.role === (o.person.id === "LA-07" ? "LAPNET Admin" : "Bank Admin");
  const [modal, setModal] = useState<"create" | "edit" | "status" | null>(null);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    setModal(null);
    setError("");
  }, [o.person.id, o.scope, o.id]);
  const query = o.search.trim().toLowerCase();
  const rows = scoped
    .filter(
      (user) =>
        (filters.tab === "All users" || filters.tab === user.status) &&
        (roleFilter === "All roles" || roleFilter === user.role) &&
        [user.name, user.email, user.id, user.role, organizationName(user.organization)].some(
          (value) =>
            value.toLowerCase().includes(query) ||
            translateText(value, locale).toLowerCase().includes(query),
        ),
    )
    .sort((a, b) =>
      filters.sort === "newest"
        ? b.created.localeCompare(a.created) || b.id.localeCompare(a.id)
        : filters.sort === "login"
          ? (b.lastLogin ?? "").localeCompare(a.lastLogin ?? "") || a.name.localeCompare(b.name)
          : a.name.localeCompare(b.name),
    );
  const update = (key: keyof UserFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const statusTarget: UserStatus = record?.status === "Active" ? "Suspended" : "Active";
  const events = record
    ? o.userDirectory.events
        .filter((event) => event.userId === record.id)
        .slice()
        .reverse()
    : [];
  const close = () => {
    setModal(null);
    setError("");
  };
  return (
    <div ref={root} className="rv-page um-page">
      {o.id ? (
        record ? (
          <>
            <Button className="w-fit" onClick={() => o.go("User Management")}>
              <Icon name="left" size={15} />
              Back to users
            </Button>
            <Header
              title={record.name}
              action={
                manage && record.id !== self ? (
                  <div className="rv-actions">
                    <Button onClick={() => setModal("edit")}>Edit user</Button>
                    <Button onClick={() => setModal("status")}>
                      {record.status === "Active"
                        ? "Suspend user"
                        : record.status === "Pending setup"
                          ? "Activate demo user"
                          : "Reactivate user"}
                    </Button>
                  </div>
                ) : undefined
              }
            />
            <div className="um-context">
              <span>{record.id}</span>
              <Organization organization={record.organization} />
              <Status status={record.status} />
            </div>
            <div className="um-detail-grid">
              <Section title="User profile">
                <div className="rv-body">
                  <Facts
                    items={[
                      ["User ID", record.id],
                      ["Full name", <span data-i18n="off">{record.name}</span>],
                      ["Email", <span data-i18n="off">{record.email}</span>],
                      ["Organization", <Organization organization={record.organization} />],
                      ["User role", record.role],
                      ["User status", <Status status={record.status} />],
                      ["MFA enrollment", record.mfa],
                      ["Last sign-in", <Stamp at={record.lastLogin} />],
                      ["Created", <Stamp at={record.created} />],
                    ]}
                  />
                </div>
              </Section>
              <Section title="Demo role capabilities">
                <div className="rv-body">
                  <Capabilities role={record.role} />
                </div>
              </Section>
            </div>
            <Section title="User activity">
              <ol className="um-events">
                {events.map((event) => (
                  <li key={event.id}>
                    <span className="um-event-icon">
                      <Icon
                        name={event.action === "Demo user created" ? "users" : "shield"}
                        size={17}
                      />
                    </span>
                    <div>
                      <strong>{event.action}</strong>
                      <span data-i18n="off">{event.actor}</span>
                      <p>
                        {event.from} <span aria-hidden="true">→</span> {event.to}
                      </p>
                    </div>
                    <Stamp at={event.at} />
                  </li>
                ))}
                {!events.some((event) => event.action === "Demo user created") && (
                  <li>
                    <span className="um-event-icon">
                      <Icon name="users" size={17} />
                    </span>
                    <div>
                      <strong>Directory record created</strong>
                      <span>{record.id}</span>
                    </div>
                    <Stamp at={record.created} />
                  </li>
                )}
              </ol>
            </Section>
          </>
        ) : (
          <Empty title="Record unavailable in this scope" back={() => o.go("User Management")} />
        )
      ) : (
        <>
          <header className="rv-header" data-portal-reveal>
            <div>
              <h1 tabIndex={-1} data-user-list-title>
                User Management
              </h1>
            </div>
            {manage && (
              <Button primary onClick={() => setModal("create")}>
                <Icon name="users" size={17} />
                Create user
              </Button>
            )}
          </header>
          <Stats
            items={[
              { label: "Users", value: scoped.length },
              { label: "Active", value: scoped.filter((user) => user.status === "Active").length },
              {
                label: "Pending setup",
                value: scoped.filter((user) => user.status === "Pending setup").length,
              },
              {
                label: "Suspended",
                value: scoped.filter((user) => user.status === "Suspended").length,
              },
            ]}
          />
          <Section
            title="User directory"
            action={
              !manage ? (
                <span className="um-readonly">
                  <Icon name="eye" size={15} />
                  Read only
                </span>
              ) : undefined
            }
          >
            <Tabs
              label="User status filters"
              values={["All users", "Active", "Pending setup", "Suspended"]}
              value={filters.tab}
              onChange={(value) => update("tab", value)}
            />
            <div className="um-filters">
              <Search o={o} label="Search users" placeholder="Name, email or user ID" />
              <label className="rv-field">
                <span>Organization</span>
                <select
                  aria-label="Organization"
                  className={field}
                  value={organization}
                  disabled={organizations.length === 1}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      organization: event.target.value,
                      role: "All roles",
                    }))
                  }
                >
                  <option value="All organizations">All organizations</option>
                  {organizations.map((value) => (
                    <option key={value} value={value}>
                      {organizationName(value)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>User role</span>
                <select
                  aria-label="User role"
                  className={field}
                  value={roleFilter}
                  onChange={(event) => update("role", event.target.value)}
                >
                  <option value="All roles">All roles</option>
                  {availableRoles.map((role) => (
                    <option key={role.name} value={role.name}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="um-results">
              <span role="status">{message("{count} users", locale, { count: rows.length })}</span>
              <div>
                <label className="rv-field">
                  <span>Sort users</span>
                  <select
                    aria-label="Sort users"
                    className={field}
                    value={filters.sort}
                    onChange={(event) => update("sort", event.target.value)}
                  >
                    <option value="name">Name A–Z</option>
                    <option value="newest">Newest created</option>
                    <option value="login">Latest sign-in</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    setFilters(initialUserFilters);
                    o.setSearch("");
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </div>
            <DataTable
              compactAt="wide"
              caption="Portal user directory"
              columns={[
                { label: "User", width: 29 },
                { label: "Organization", width: 16 },
                { label: "User role", width: 19 },
                { label: "User status", width: 15 },
                { label: "Last sign-in", width: 21 },
              ]}
              rows={rows.map((user) => ({
                id: user.id,
                cells: [
                  <div className="um-person">
                    <span className="um-avatar" aria-hidden="true">
                      {user.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")}
                    </span>
                    <div>
                      {reference(user.id, <span data-i18n="off">{user.name}</span>)}
                      <span className="um-email" data-i18n="off">
                        {user.email}
                      </span>
                    </div>
                  </div>,
                  <Organization organization={user.organization} />,
                  <span className="um-role">{user.role}</span>,
                  <Status status={user.status} />,
                  <Stamp at={user.lastLogin} />,
                ],
              }))}
            />
          </Section>
        </>
      )}
      {manage && (modal === "create" || (modal === "edit" && record && record.id !== self)) && (
        <UserForm
          o={o}
          access={access}
          record={modal === "edit" ? record : undefined}
          close={close}
          done={(id) => {
            close();
            if (id) {
              o.setSearch("");
              o.go("User Management", id);
            }
          }}
        />
      )}
      {manage && modal === "status" && record && record.id !== self && (
        <Dialog
          title={
            statusTarget === "Suspended"
              ? "Suspend user"
              : record.status === "Pending setup"
                ? "Activate demo user"
                : "Reactivate user"
          }
          close={close}
        >
          <form
            className="um-form"
            onSubmit={(event) => {
              event.preventDefault();
              const result = o.onUserCommand({
                type: "status",
                id: record.id,
                status: statusTarget,
              });
              if (result.error) {
                setError(result.error);
                requestAnimationFrame(() => errorRef.current?.focus());
              } else close();
            }}
          >
            <Facts
              items={[
                ["User", <span data-i18n="off">{record.name}</span>],
                ["Email", <span data-i18n="off">{record.email}</span>],
                ["Organization", <Organization organization={record.organization} />],
                ["Current status", <Status status={record.status} />],
                ["New status", <Status status={statusTarget} />],
              ]}
            />
            {error && (
              <p tabIndex={-1} ref={errorRef} role="alert" className="text-block">
                {error}
              </p>
            )}
            <div className="rv-actions">
              <Button onClick={close}>Cancel</Button>
              <Button primary type="submit">
                Confirm demo change
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
