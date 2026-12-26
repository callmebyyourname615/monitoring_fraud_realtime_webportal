import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PortalLoader, Skeleton, animateIn, gsap, motion, useGSAP } from "./animation";
import {
  canSee,
  embeddedPages,
  groups,
  initial,
  parentSidebarPage,
  people,
  slug,
  type Store,
} from "./demo-data";
import { message, setLocale, useLocale } from "./i18n/core";
import LanguageFlag from "./language-flag";
import AppbarContext from "./appbar-context";
import Operations from "./operations";
import { applyUserCommand, initialUserDirectory, type UserCommand } from "./user-data";
import { Button, Dialog, Facts, Icon, Select } from "./portal-ui";
import {
  initialNotificationRead,
  scopedNotifications,
  updateNotificationRead,
  type NotificationAccess,
} from "./notification-data";
import Replay from "./replay";
import SidebarNavigation from "./sidebar";
import { useToast } from "./toast";
import { useCorePortalState } from "./core-adapter/use-core-portal";

const readRoute = () => decodeURIComponent(location.hash.slice(1) || "overview").split("/");
const allNavPages = [...groups.flatMap((g) => g.pages), ...embeddedPages];
const locate = (key: string) => allNavPages.find((p) => slug(p) === key);
const AuthUI = lazy(() => import("@/components/ui/auth-fuse"));
// Start the prototype with its administrator demo; other identities remain selectable.
const defaultDemoPerson = people.find((person) => person.id === "LA-07") ?? people[0];

export default function App() {
  const locale = useLocale();
  const [route, setRoute] = useState(readRoute);
  const routePage = useRef(route[0]);
  const prodCoreMode =
    !import.meta.env.DEV || import.meta.env.VITE_DEFAULT_DATASET === "Core connection";
  const defaultDataset = prodCoreMode ? "Core connection" : "Operations demo";
  const [mode, setMode] = useState(
    !prodCoreMode && readRoute()[0] === "transaction-monitor" ? "Synthetic replay" : defaultDataset,
  );
  const [person, setPerson] = useState(defaultDemoPerson);
  const [role, setRole] = useState(defaultDemoPerson.role);
  const [scope, setScope] = useState("All permitted members");
  const [observationWindow, setObservationWindow] = useState("09:15–10:15 ICT");
  const [session, setSession] = useState("Active");
  const [search, setSearch] = useState("");
  const [selectedNavGroup, setSelectedNavGroup] = useState(
    () => {
      const initialPage = parentSidebarPage(locate(readRoute()[0]) ?? "");
      return groups.find((g) => g.pages.includes(initialPage))?.label ?? "";
    },
  );
  const [openGroups, setOpenGroups] = useState<string[]>(() =>
    selectedNavGroup ? [selectedNavGroup] : [],
  );
  const revealNavigationGroup = (label: string) => {
    setSelectedNavGroup(label);
    setOpenGroups((open) => (open.includes(label) ? open : [...open, label]));
  };
  const [overlay, setOverlay] = useState("");
  const [version, setVersion] = useState(0);
  const [store, setStore] = useState<Store>(initial);
  const [notificationReads, setNotificationReads] = useState<Record<string, string[]>>({});
  const [userDirectory, setUserDirectory] = useState(initialUserDirectory);
  const { notify: announce, clear: clearToasts } = useToast();
  const [readyView, setReadyView] = useState<string | null>(null);
  const [blocking, setBlocking] = useState(true);
  const initialLoad = useRef(true);
  const content = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const page = locate(route[0]) ?? "Unavailable";
  const sidebarPage = parentSidebarPage(page);
  const isLogin = route[0] === "login";
  const group = groups.find((g) => g.pages.includes(sidebarPage));
  const replay = mode === "Synthetic replay";
  const coreMode = mode === "Core connection";
  const core = useCorePortalState(coreMode && session === "Active", person.id);
  const bankIdentity = person.id === "MB-03" || person.id === "BA-08";
  const memberScope = bankIdentity ? (core.active ? "BCEL" : "TEST_A") : scope;
  const effectiveUserDirectory = core.active ? core.userDirectory : userDirectory;
  const effectiveStore: Store = core.active
    ? {
        ...store,
        alerts: core.alertStates,
        cases: core.cases,
      }
    : store;
  // A graph focus is an in-place selection, including browser Back/Forward.
  const transitionRoute = route[0] === "relationships" ? [route[0]] : route;
  const view = JSON.stringify([
    transitionRoute,
    mode,
    person.id,
    role,
    memberScope,
    session,
    version,
  ]);
  const loading = readyView !== view;
  const actor = { ...person, role };
  const full = (name: string, id?: string) =>
    `${slug(name)}${id ? `/${encodeURIComponent(id)}` : ""}`;
  const go = (name: string, id?: string, replace = false) => {
    const hash = full(name, id);
    const nextPage = slug(name);
    const preserveViewport = routePage.current === "relationships" && nextPage === "relationships";
    if (location.hash !== `#${hash}`)
      history[replace ? "replaceState" : "pushState"](null, "", `#${hash}`);
    routePage.current = nextPage;
    setRoute([nextPage, id ?? ""]);
    setOverlay("");
    if (!preserveViewport) main.current?.scrollTo(0, 0);
    const next = groups.find((g) => g.pages.includes(parentSidebarPage(name)));
    if (next) revealNavigationGroup(next.label);
  };
  useEffect(() => {
    const sync = () => {
      const next = readRoute();
      const preserveViewport = routePage.current === "relationships" && next[0] === "relationships";
      routePage.current = next[0];
      setRoute(next);
      setOverlay("");
      const resolved = parentSidebarPage(locate(next[0]) ?? "");
      const found = groups.find((g) => g.pages.includes(resolved));
      if (found) revealNavigationGroup(found.label);
      if (!preserveViewport) main.current?.scrollTo(0, 0);
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  const clear = () => {
    setSearch("");
    setVersion((x) => x + 1);
    setOverlay("");
    clearToasts();
  };
  function land(p = person, m = mode) {
    const first =
      m === "Synthetic replay"
        ? "Transaction monitor"
        : (groups
            .slice(1)
            .flatMap((g) => g.pages)
            .find(
              (x) => !["Notifications", "Alert Delivery Monitoring"].includes(x) && canSee(p, x),
            ) ?? "Notifications");
    go(first, undefined, true);
  }
  const changeMode = (next: string) => {
    setMode(next);
    clear();
    land(person, next);
  };
  const changePerson = (value: string) => {
    const p = people.find((x) => value.startsWith(x.id)) ?? defaultDemoPerson;
    const nextMode = coreMode ? "Core connection" : "Operations demo";
    setPerson(p);
    setRole(p.role);
    setScope("All permitted members");
    setMode(nextMode);
    clear();
    land(p, nextMode);
  };
  const visibleGroups = groups.filter((g) =>
    replay ? g.label === "Replay" : g.label !== "Replay" && g.pages.some((p) => canSee(person, p)),
  );
  const notificationsAllowed = !replay && session === "Active" && canSee(actor, "Alerts");
  const notificationAccess: NotificationAccess = {
    bank: memberScope,
    bankStaff: bankIdentity,
    pages: groups.flatMap((group) => group.pages).filter((name) => canSee(actor, name)),
  };
  const notificationRead = core.active
    ? core.notificationReadIds
    : (notificationReads[person.id] ?? initialNotificationRead);
  const visibleNotifications = notificationsAllowed
    ? core.active
      ? core.notifications
      : scopedNotifications(notificationAccess)
    : [];
  const unread = core.active
    ? core.alerts.filter(
        (item) =>
          (memberScope === "All permitted members" || item.member === memberScope) &&
          core.alertStates[item.id] !== "Closed",
      ).length
    : visibleNotifications.filter((item) => !notificationRead.includes(item.id)).length;
  const changeNotificationRead = (ids: string[], read: boolean) => {
    if (!notificationsAllowed) return;
    if (core.active) void core.markNotificationsRead(ids, read);
    setNotificationReads((previous) => ({
      ...previous,
      [person.id]: updateNotificationRead(
        previous[person.id] ?? initialNotificationRead,
        ids,
        read,
        visibleNotifications.map((item) => item.id),
      ),
    }));
  };
  const openNotifications = () => {
    setSearch("");
    go("Alerts");
  };
  const changeUserDirectory = (command: UserCommand): { error?: string; id?: string } => {
    if (session !== "Active" || replay || !canSee(person, "User Management"))
      return { error: "User management is read only for this identity." };
    const result = applyUserCommand(
      effectiveUserDirectory,
      { actorId: person.id, scope: memberScope },
      command,
      new Date().toISOString(),
    );
    if (result.error) return { error: result.error };
    setUserDirectory(result.directory);
    if (core.active) void core.applyUserCommand(command);
    announce("Demo user directory updated. No login account or email was created.", "success");
    return { id: command.type === "create" ? result.directory.users.at(-1)?.id : undefined };
  };
  const allowed =
    session === "Active" &&
    ((replay && page === "Transaction monitor" && !route[1]) ||
      (!replay && page !== "Transaction monitor" && canSee(person, page)));
  const homePage = replay
    ? "Transaction monitor"
    : groups
        .slice(1)
        .flatMap((item) => item.pages)
        .find(
          (name) =>
            !["Notifications", "Alert Delivery Monitoring"].includes(name) && canSee(person, name),
        );
  const groupPage = group?.pages.find((name) =>
    replay ? name === "Transaction monitor" : canSee(person, name),
  );
  const parentPage = route[1]
    ? page
    : groupPage !== page
      ? (groupPage ?? homePage)
      : homePage !== page
        ? homePage
        : undefined;
  useEffect(() => {
    if (!isLogin && session === "Active" && !replay && !allowed)
      setStore((s) => ({
        ...s,
        audit: [
          ...s.audit,
          {
            id: `AU-${s.audit.length + 1}`,
            actor: actor.id,
            role: actor.role,
            event: "Access denied",
            entity: "Restricted workspace",
            member: memberScope,
            result: "Denied",
            reason: "Not available in the current role or scope",
          },
        ],
      }));
  }, [isLogin, session, replay, allowed, page, memberScope, actor.id, actor.role]);
  useGSAP(
    () => {
      if (loading) return;
      const media = gsap.matchMedia();
      media.add(
        motion.media.motion,
        () => {
          const targets = main.current?.querySelectorAll("[data-portal-reveal]");
          if (targets?.length) animateIn(targets, "content");
        },
        main,
      );
      return () => media.revert();
    },
    { scope: main, dependencies: [view, loading], revertOnUpdate: true },
  );
  if (isLogin)
    return (
      <Suspense
        fallback={
          <div
            className="grid min-h-dvh place-items-center bg-shell"
            role="status"
            aria-label="Loading sign-in"
          >
            <Skeleton className="h-96 w-[350px] max-w-[calc(100%-48px)]" />
          </div>
        }
      >
        <AuthUI
          onSignIn={() => {
            setSession("Active");
            setMode(defaultDataset);
            clear();
            land(person, defaultDataset);
            announce("Demo sign-in complete.", "success");
          }}
          onSignUp={() => announce("Account request previewed. No account was created.", "info")}
          onGoogle={() =>
            announce("Google sign-in preview. No identity provider is connected.", "info")
          }
        />
      </Suspense>
    );
  return (
    <>
      <div
        ref={content}
        inert={blocking}
        aria-busy={loading}
        className="grid h-dvh grid-cols-[240px_minmax(0,1fr)] grid-rows-[var(--layout-header-height)_minmax(0,1fr)] overflow-hidden max-[1100px]:grid-cols-[216px_minmax(0,1fr)] max-[800px]:grid-cols-[76px_minmax(0,1fr)] max-[480px]:grid-cols-[60px_minmax(0,1fr)]"
      >
        <a
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            main.current?.focus();
          }}
          className="fixed top-2 left-2 z-30 -translate-y-20 rounded-control bg-blue px-4 py-3 focus:translate-y-0"
        >
          Skip to content
        </a>
        <aside className="portal-sidebar">
          <div className="sidebar-brand">
            <img
              src="/favicon_io/android-chrome-512x512.png"
              alt="LAP Net"
              width={36}
              height={36}
              className="sidebar-brand-logo"
            />
            <span className="sidebar-brand-name">LMPS Secure</span>
          </div>
          <SidebarNavigation
            groups={
              session === "Active"
                ? visibleGroups.map((g) => ({
                    ...g,
                    pages: g.pages.filter((p) => canSee(person, p) || replay),
                  }))
                : []
            }
            activeGroup={group?.label}
            page={sidebarPage}
            selectedGroup={selectedNavGroup}
            onSelectedGroupChange={setSelectedNavGroup}
            expandedGroups={openGroups}
            onExpandedGroupsChange={setOpenGroups}
            onNavigate={go}
            replay={replay}
            onOpenOperations={() => changeMode(defaultDataset)}
          />

          <div className="sidebar-footer">
            <button
              onClick={() => {
                clear();
                setSession("Signed out");
                go("Login");
              }}
              aria-label="Log out"
              className="sidebar-logout"
            >
              <Icon name="logout" size={18} />
              <span className="sidebar-group-label">Log out</span>
            </button>
          </div>
        </aside>
        <header
          className="flex min-w-0 items-center justify-between gap-2 border-b border-edge bg-shell px-[var(--layout-content-inset)] max-[480px]:px-3"
          aria-label="Portal toolbar"
        >
          <AppbarContext
            page={page}
            id={route[1] ?? ""}
            group={group}
            groupPage={groupPage}
            parentPage={parentPage}
            enabled={allowed}
            go={(destination) => {
              if (destination !== page) setSearch("");
              go(destination);
            }}
          />
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {!prodCoreMode && (
              <Button
                aria-label="Demo controls"
                onClick={() => setOverlay("Demo controls")}
                className="max-[630px]:px-2.5"
              >
                <Icon name="sliders" size={16} />
                <span className="max-[630px]:hidden">Demo controls</span>
                <Icon name="down" size={13} className="max-[630px]:hidden" />
              </Button>
            )}
            <button
              aria-label={message("Notifications, {count} unread", locale, { count: unread })}
              aria-current={sidebarPage === "Alerts" ? "page" : undefined}
              disabled={!notificationsAllowed}
              onClick={openNotifications}
              className="relative grid min-h-11 min-w-11 place-items-center rounded-control text-sub hover:bg-line/60 hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed max-[480px]:hidden"
            >
              <Icon name="bell" size={19} />
              {unread > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-0 rounded-full bg-blue px-1 text-xs font-bold text-ink"
                >
                  {unread}
                </span>
              )}
            </button>
            <button
              aria-label="Language"
              onClick={() => setOverlay("Language")}
              className="grid min-h-11 min-w-11 place-items-center rounded-control text-sub hover:bg-line/60 hover:text-ink "
            >
              <Icon name="globe" size={19} />
              <span className="text-xs font-bold">{locale.toUpperCase()}</span>
            </button>
            <button
              aria-label="Demo profile"
              onClick={() => setOverlay("Profile")}
              className="grid min-h-11 min-w-11 place-items-center rounded-control"
            >
              <span className="grid size-[var(--layout-avatar-profile)] place-items-center rounded-full border border-focus-ring/25 bg-focus-ring/10 text-label font-black text-focus-ring">
                {person.initials}
              </span>
            </button>
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          ref={main}
          className="min-w-0 overflow-y-auto overscroll-contain px-[var(--layout-content-inset)] py-5 max-[480px]:px-3"
        >
          {session === "Active" && allowed && !replay && group && (
            <nav
              aria-label={`${group.label} pages`}
              className="mb-4 hidden flex-wrap gap-1 max-[800px]:flex"
            >
              {group.pages
                .filter((p) => canSee(person, p))
                .map((p) => (
                  <Button
                    key={p}
                    aria-current={p === page ? "page" : undefined}
                    onClick={() => go(p)}
                    className={p === page ? "text-focus-ring" : ""}
                  >
                    {p}
                  </Button>
                ))}
            </nav>
          )}
          {session !== "Active" ? (
            <div className="mx-auto mt-10 grid max-w-lg justify-items-start gap-4 rounded-panel border border-line bg-panel p-6">
              <Icon name="shield" size={24} />
              <h1 className="text-title font-black">{session}</h1>
              <Button
                primary
                onClick={() => {
                  setSession("Active");
                  clear();
                  land();
                }}
              >
                Continue as demo user
              </Button>
            </div>
          ) : !allowed ? (
            <div className="grid gap-4">
              <h1 className="text-title font-black">Record unavailable in this scope</h1>
              <Button className="w-fit" onClick={() => land()}>
                Return to workspace
              </Button>
            </div>
          ) : replay ? (
            <Replay key={version} search={search} setSearch={setSearch} />
          ) : (
            <Operations
              observationWindow={observationWindow}
              onObservationWindowChange={setObservationWindow}
              key={version}
              page={page}
              id={route[1] ?? ""}
              group={group?.label ?? ""}
              person={actor}
              scope={memberScope}
              search={search}
              setSearch={setSearch}
              go={go}
              store={effectiveStore}
              setStore={setStore}
              notificationRead={notificationRead}
              onNotificationReadChange={changeNotificationRead}
              userDirectory={effectiveUserDirectory}
              onUserCommand={changeUserDirectory}
              core={core}
              announce={announce}
              changeScope={(x) => {
                setScope(x);
                clear();
                go(page, undefined, true);
              }}
            />
          )}
        </main>
        {overlay && (
          <Dialog title={overlay} close={() => setOverlay("")}>
            {!prodCoreMode && overlay === "Demo controls" && (
              <div className="grid gap-3">
                <Select
                  label="Dataset"
                  value={mode}
                  options={["Synthetic replay", "Operations demo", "Core connection"]}
                  onChange={changeMode}
                />
                <Select
                  label="Fictional identity"
                  value={`${person.id} · ${person.role}`}
                  options={people.map((p) => `${p.id} · ${p.role}`)}
                  onChange={changePerson}
                />
                {(person.id === "AN-01" || person.id === "SUP-02") && (
                  <Select
                    label="Displayed role (identity unchanged)"
                    value={role}
                    options={["Analyst", "Supervisor"]}
                    onChange={(x) => {
                      setRole(x);
                      clear();
                      land();
                    }}
                  />
                )}
                <Button onClick={() => setOverlay("Reset demo")}>Reset demo</Button>
              </div>
            )}
            {overlay === "Reset demo" && (
              <div className="grid gap-3">
                <p>
                  Restore the original synthetic samples and discard all local workflow changes?
                </p>
                <Button
                  primary
                  onClick={() => {
                    setStore(initial());
                    setNotificationReads({});
                    setUserDirectory(initialUserDirectory());
                    setSession("Active");
                    setPerson(defaultDemoPerson);
                    setRole(defaultDemoPerson.role);
                    setScope("All permitted members");
                    setMode("Synthetic replay");
                    clear();
                    land(defaultDemoPerson, "Synthetic replay");
                  }}
                >
                  Confirm reset
                </Button>
              </div>
            )}
            {overlay === "Profile" && (
              <div className="grid gap-3">
                <Facts
                  items={
                    prodCoreMode
                      ? [
                          ["Identity", `${person.name} · ${person.id}`],
                          ["Role", role],
                          ["Organization", bankIdentity ? memberScope : "LAPNET"],
                          ["Permitted scope", memberScope],
                          ["Session", session],
                        ]
                      : [
                          ["Identity", `${person.name} · ${person.id}`],
                          ["Role", role],
                          ["Organization", bankIdentity ? "Member bank · TEST_A" : "LAPNET"],
                          ["Dataset", mode],
                          ["Permitted scope", replay ? "Synthetic fixture" : memberScope],
                          ["Session", session],
                          ["Demo expiry", "17 Dec 2026 · 11:00 ICT"],
                        ]
                  }
                />
                <Button onClick={() => go("Login")}>Open login</Button>
                {!prodCoreMode && (
                  <Button onClick={() => setOverlay("Session states")}>Session states</Button>
                )}
                <Button
                  className="min-[481px]:hidden"
                  disabled={!notificationsAllowed}
                  onClick={openNotifications}
                >
                  {message("Notifications ({count})", locale, { count: unread })}
                </Button>
                <Button className="min-[631px]:hidden" onClick={() => setOverlay("Language")}>
                  Language
                </Button>
              </div>
            )}
            {overlay === "Session states" && (
              <div className="grid gap-2">
                {[
                  "Signed out",
                  "SSO redirect",
                  "MFA required",
                  "Access denied",
                  "Session expired",
                  "Signed out successfully",
                ].map((x) => (
                  <Button
                    key={x}
                    onClick={() => {
                      clear();
                      setSession(x);
                      land();
                    }}
                  >
                    {x}
                  </Button>
                ))}
              </div>
            )}
            {overlay === "Language" && (
              <div className="grid gap-3">
                {(
                  [
                    { code: "lo", label: message("Language name Lao", "en") },
                    { code: "en", label: message("Language name English", "en") },
                  ] as const
                ).map((language) => (
                  <Button
                    key={language.code}
                    aria-pressed={locale === language.code}
                    onClick={() =>
                      flushSync(() => {
                        setLocale(language.code);
                        setOverlay("");
                      })
                    }
                    className="w-full px-4 py-3"
                  >
                    <span className="flex w-full items-center gap-3">
                      <LanguageFlag locale={language.code} />
                      <span data-i18n="off" className="flex-1 text-left">
                        {language.label}
                      </span>
                      {locale === language.code && (
                        <Icon name="check" size={19} className="text-focus-ring" />
                      )}
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </Dialog>
        )}
      </div>
      {loading && (
        <PortalLoader
          key={view}
          content={content}
          initial={initialLoad.current}
          onBlock={() => setBlocking(true)}
          onComplete={() => {
            initialLoad.current = false;
            setReadyView(view);
            setBlocking(false);
          }}
        />
      )}
    </>
  );
}
