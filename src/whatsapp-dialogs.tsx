import { useEffect, useRef, useState } from "react";
import { Skeleton } from "./animation";
import { message, translateText, useLocale } from "./i18n/core";
import { Button, Dialog, Facts, Icon, field } from "./portal-ui";
import {
  waErrorText,
  waSessionPending,
  waSessionState,
  type WhatsAppService,
  type WaProvider,
  type WaConnection,
  type WaConfiguration,
  type WaDestination,
  type WaSession,
  type WaTestRun,
} from "./whatsapp-service";
import type { WhatsAppDemoService } from "./whatsapp-demo";
import WhatsAppMessage, { WhatsAppState } from "./whatsapp-ui";

export type WhatsAppModal =
  | { kind: "connect"; connectionId?: string }
  | { kind: "groups" | "disconnect"; connectionId: string }
  | { kind: "test"; connectionId: string; review?: boolean };
type DialogProps = { service: WhatsAppService; close: () => void };
function ConnectionDialog({
  service,
  providers,
  account,
  close,
  confirmed,
  chooseGroups,
}: DialogProps & {
  providers: WaProvider[];
  account?: WaConnection;
  confirmed: (account: WaConnection) => void;
  chooseGroups: (id: string) => void;
}) {
  const [providerId, setProviderId] = useState(
    account?.providerId ??
      providers.find((item) => item.capabilities.qrLogin)?.id ??
      providers[0]?.id ??
      "",
  );
  const provider = providers.find((item) => item.id === providerId);
  const [session, setSession] = useState<WaSession | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const live = useRef(true),
    sequence = useRef(0),
    current = useRef<WaSession | null>(null),
    reported = useRef("");
  const demo = service.environment === "demo" ? (service as WhatsAppDemoService) : null;
  const state = session ? waSessionState(session, now) : null;
  const receive = (value: WaSession) => {
    current.current = value;
    setSession(value);
    setNow(Date.now());
    if (
      value.state === "connected" &&
      value.connection &&
      reported.current !== value.connection.id
    ) {
      reported.current = value.connection.id;
      confirmed(value.connection);
    }
  };
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      sequence.current++;
      const value = current.current;
      current.current = null;
      if (value && waSessionPending(value)) void service.cancelSession(value.id).catch(() => {});
    };
  }, [service]);
  useEffect(() => {
    if (
      !session ||
      !state ||
      busy ||
      !["waiting-qr", "waiting-scan", "authorizing"].includes(state)
    )
      return;
    const controller = new AbortController(),
      serial = sequence.current;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const result = await service.session(session.id, controller.signal);
        if (!live.current || controller.signal.aborted || serial !== sequence.current) return;
        receive(result);
      } catch (issue) {
        if (controller.signal.aborted || !live.current || serial !== sequence.current) return;
        setError(waErrorText(issue));
      }
      if (!controller.signal.aborted && live.current) timer = setTimeout(poll, 1200);
    };
    timer = setTimeout(poll, 1000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [service, session?.id, session?.expiresAt, state, busy]);
  useEffect(() => {
    if (!state || !["waiting-qr", "waiting-scan", "authorizing"].includes(state)) return;
    const clock = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(clock);
  }, [state, session?.id]);
  const act = async (action: "begin" | "refresh" | "scan" | "expire" | "fail") => {
    const serial = ++sequence.current;
    setBusy(true);
    setError("");
    try {
      const result =
        action === "begin"
          ? await service.begin(providerId, account?.id)
          : action === "refresh"
            ? await service.refreshSession(current.current!.id)
            : await demo!.simulateSession(current.current!.id, action);
      if (!live.current || serial !== sequence.current) {
        if (waSessionPending(result)) void service.cancelSession(result.id).catch(() => {});
        return;
      }
      receive(result);
    } catch (issue) {
      if (live.current && serial === sequence.current) setError(waErrorText(issue));
    } finally {
      if (live.current && serial === sequence.current) setBusy(false);
    }
  };
  const seconds = session
    ? Math.max(0, Math.ceil((Date.parse(session.expiresAt) - now) / 1000))
    : 0;
  return (
    <Dialog title={account ? "Reconnect WhatsApp" : "Connect WhatsApp"} close={close}>
      <div className="wa-dialog-body">
        <label className="rv-field">
          <span>Provider</span>
          <select
            aria-label="Provider"
            className={field}
            value={providerId}
            disabled={!!account || !!session || busy}
            onChange={(event) => setProviderId(event.target.value)}
          >
            {providers.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {!provider?.capabilities.qrLogin && (
          <p className="wa-notice">QR onboarding is not supported by this provider.</p>
        )}
        {demo && <span className="wa-demo-badge">Interactive demo</span>}
        {busy && !session ? (
          <div aria-busy="true" role="status" aria-label="Creating connection session">
            <Skeleton className="h-48" />
          </div>
        ) : (
          session && (
            <>
              <div className="wa-session-status" role="status">
                <WhatsAppState value={state!} />
              </div>
              {state === "waiting-scan" && !demo && session.qrImageDataUrl && (
                <div className="wa-qr">
                  <img
                    alt="WhatsApp connection QR"
                    src={session.qrImageDataUrl}
                    referrerPolicy="no-referrer"
                    width={220}
                    height={220}
                    onError={() => {
                      setError("The provider QR could not be displayed. Refresh the session.");
                      current.current = { ...session, state: "failed", qrImageDataUrl: null };
                      setSession(current.current);
                    }}
                  />
                </div>
              )}
              {demo && ["waiting-scan", "authorizing", "expired"].includes(state!) && (
                <div className="wa-demo-onboarding">
                  <Icon name="whatsapp" size={46} />
                  <strong>No scannable QR in demo</strong>
                </div>
              )}
              {["waiting-qr", "waiting-scan", "authorizing"].includes(state!) && (
                <>
                  <ul className="wa-instructions">
                    {session.instructions.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                  <p className="wa-countdown" aria-live="off">
                    {message("Session expires in {seconds}s", undefined, { seconds })}
                  </p>
                </>
              )}
              {state === "expired" && (
                <p className="wa-notice">
                  This connection session has expired. Refresh to start again.
                </p>
              )}
              {state === "failed" && (
                <p role="alert" className="wa-error">
                  Connection failed. Refresh the session to try again.
                </p>
              )}
              {state === "connected" && (
                <p>Connection confirmed. Choose destination groups next.</p>
              )}
            </>
          )
        )}
        {error && (
          <p role="alert" className="wa-error">
            {error}
          </p>
        )}
        {demo && session && ["waiting-scan", "authorizing"].includes(state!) && (
          <div className="wa-demo-actions">
            <Button disabled={busy || state === "authorizing"} onClick={() => void act("scan")}>
              Simulate scan
            </Button>
            <Button disabled={busy} onClick={() => void act("expire")}>
              Expire demo session
            </Button>
            <Button disabled={busy} onClick={() => void act("fail")}>
              Simulate connection failure
            </Button>
          </div>
        )}
        <div className="rv-actions">
          <Button onClick={close}>{state === "connected" ? "Close" : "Cancel"}</Button>
          {!session && (
            <Button
              primary
              disabled={busy || !provider?.capabilities.qrLogin}
              onClick={() => void act("begin")}
            >
              {busy ? "Creating connection session" : "Start connection"}
            </Button>
          )}
          {session && ["expired", "failed", "waiting-qr", "waiting-scan"].includes(state!) && (
            <Button disabled={busy} onClick={() => void act("refresh")}>
              <Icon name="refresh" size={16} />
              Refresh session
            </Button>
          )}
          {state === "connected" && session?.connection && (
            <Button primary onClick={() => chooseGroups(session.connection!.id)}>
              Continue to destinations
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function DestinationDialog({
  service,
  account,
  provider,
  close,
  saved,
}: DialogProps & {
  account: WaConnection;
  provider: WaProvider;
  saved: (config: WaConfiguration, destinations: WaDestination[]) => void;
}) {
  const locale = useLocale();
  const [configuration, setConfiguration] = useState<WaConfiguration | null>(null),
    [groups, setGroups] = useState<WaDestination[]>([]),
    [draft, setDraft] = useState<string[]>([]),
    [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const sequence = useRef(0),
    live = useRef(true),
    errorRef = useRef<HTMLParagraphElement>(null);
  const supported = provider.capabilities.groups && account.status === "connected";
  const load = async (signal?: AbortSignal, preserveDraft = false) => {
    const serial = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      const [config, destinations] = await Promise.all([
        service.configuration(account.id, signal),
        service.destinations(account.id, signal),
      ]);
      if (!live.current || signal?.aborted || serial !== sequence.current) return;
      setConfiguration(config);
      setGroups(destinations);
      if (!preserveDraft) setDraft([...config.destinationIds]);
    } catch (issue) {
      if (live.current && !signal?.aborted && serial === sequence.current)
        setError(waErrorText(issue));
    } finally {
      if (live.current && !signal?.aborted && serial === sequence.current) setLoading(false);
    }
  };
  useEffect(() => {
    live.current = true;
    const controller = new AbortController();
    if (supported) void load(controller.signal);
    else setLoading(false);
    return () => {
      live.current = false;
      sequence.current++;
      controller.abort();
    };
  }, [service, account.id, account.status, supported]);
  const missing = draft
    .filter((id) => !groups.some((item) => item.id === id))
    .map((id): WaDestination => ({ id, name: "Destination unavailable", access: "lost" }));
  const visible = [...groups, ...missing].filter((group) =>
    [group.id, group.name, translateText(group.name, locale)].some((text) =>
      text.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  const invalid = draft.some(
    (id) => !groups.some((item) => item.id === id && item.access === "available"),
  );
  const save = async () => {
    if (!configuration || !supported || invalid || saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await service.saveDestinations(account.id, draft, configuration.revision);
      if (live.current) saved(result, groups);
    } catch (issue) {
      if (live.current) {
        setError(waErrorText(issue));
        requestAnimationFrame(() => errorRef.current?.focus());
      }
    } finally {
      if (live.current) setSaving(false);
    }
  };
  return (
    <Dialog title="Select destination groups" close={close} busy={saving}>
      <div className="wa-dialog-body">
        <strong data-i18n="off">{account.displayName}</strong>
        {!supported ? (
          <p className="wa-notice">
            {account.status !== "connected"
              ? "This account is disconnected. Reconnect to continue."
              : "Group messaging is not supported by this provider."}
          </p>
        ) : (
          <>
            <label className="rv-field">
              <span>Search groups</span>
              <input
                aria-label="Search groups"
                className={field}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Group name or destination ID"
              />
            </label>
            <div className="wa-group-toolbar">
              <span role="status">
                {message("{count} destinations selected", locale, { count: draft.length })}
              </span>
              <Button
                disabled={loading || saving}
                aria-label="Refresh destination groups"
                onClick={() => void load()}
              >
                <Icon name="refresh" size={16} />
              </Button>
            </div>
            {loading ? (
              <div aria-busy="true" aria-label="Loading destination groups">
                <Skeleton className="h-40" />
              </div>
            ) : (
              <>
                {!groups.length && !error && (
                  <p className="wa-notice">No groups were returned by this provider.</p>
                )}
                {!!groups.length && !visible.length && <p>No matching groups</p>}
                <ul className="wa-group-list">
                  {visible.map((group) => {
                    const checked = draft.includes(group.id);
                    return (
                      <li key={group.id}>
                        <label>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={saving || !!error || (group.access === "lost" && !checked)}
                            onChange={() =>
                              setDraft((previous) =>
                                checked
                                  ? previous.filter((id) => id !== group.id)
                                  : [...previous, group.id],
                              )
                            }
                          />
                          <span>
                            <strong>{group.name}</strong>
                            <span data-i18n="off" className="wa-secondary">
                              {group.id}
                            </span>
                            {group.access === "lost" && (
                              <span className="wa-lost">Access lost</span>
                            )}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            <p className="wa-notice">
              Saving destinations pauses automatic messages until you enable them.
            </p>
          </>
        )}
        {error && (
          <p ref={errorRef} tabIndex={-1} role="alert" className="wa-error">
            {error}
          </p>
        )}
        <div className="rv-actions">
          <Button disabled={saving} onClick={close}>
            Cancel
          </Button>
          <Button
            primary
            disabled={!supported || loading || saving || !!error || !configuration || invalid}
            onClick={() => void save()}
          >
            {saving ? "Saving destinations" : "Save destinations"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function TestDialog({
  service,
  account,
  configuration,
  groups,
  initial,
  close,
  changed,
}: DialogProps & {
  account: WaConnection;
  configuration: WaConfiguration;
  groups: WaDestination[];
  initial?: WaTestRun;
  changed: (run: WaTestRun) => void;
}) {
  const [run, setRun] = useState<WaTestRun | null>(initial ?? null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const receive = (value: WaTestRun) => {
    setRun(value);
    changed(value);
  };
  const check = async (signal?: AbortSignal) => {
    if (!run) return;
    try {
      const value = await service.testStatus(run.requestId, signal);
      if (live.current && !signal?.aborted) {
        receive(value);
        setError("");
      }
    } catch (issue) {
      if (live.current && !signal?.aborted) {
        receive({ ...run, status: "unknown" });
        setError(waErrorText(issue));
      }
    }
  };
  useEffect(() => {
    if (busy || !run || !["pending", "accepted"].includes(run.status)) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>,
      count = 0;
    const poll = async () => {
      if (controller.signal.aborted) return;
      if (++count > 20) {
        if (live.current) receive({ ...run, status: "unknown" });
        return;
      }
      await check(controller.signal);
      if (!controller.signal.aborted) timer = setTimeout(poll, 1200);
    };
    timer = setTimeout(poll, 1000);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [service, busy, run?.requestId, run?.status]);
  const send = async () => {
    if (run || busy) return;
    const pending: WaTestRun = {
      requestId:
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b, i) =>
              (i === 6 ? (b & 0x0f) | 0x40 : i === 8 ? (b & 0x3f) | 0x80 : b)
                .toString(16)
                .padStart(2, "0"),
            )
              .join("")
              .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"),
      connectionId: account.id,
      destinationIds: [...configuration.destinationIds],
      status: "pending",
      updatedAt: new Date().toISOString(),
    };
    receive(pending);
    setBusy(true);
    setError("");
    try {
      const result = await service.sendTest(
        account.id,
        pending.destinationIds,
        configuration.revision,
        pending.requestId,
      );
      if (live.current) {
        setError("");
        receive(result);
      }
    } catch {
      if (live.current) {
        receive({ ...pending, status: "unknown" });
        setError("The result is unknown. Check status before sending again.");
      }
    } finally {
      if (live.current) setBusy(false);
    }
  };
  return (
    <Dialog title="Send test message" close={close}>
      <div className="wa-dialog-body">
        <WhatsAppMessage />
        <ul className="wa-selected-targets">
          {(run?.destinationIds ?? configuration.destinationIds).map((id) => (
            <li key={id}>
              <Icon name="users" size={16} />
              <div>
                <strong>
                  {groups.find((group) => group.id === id)?.name ?? "Saved destination"}
                </strong>
                <span data-i18n="off" className="wa-secondary">
                  {id}
                </span>
              </div>
            </li>
          ))}
        </ul>
        {service.environment === "demo" && (
          <p className="wa-notice">Demo test only. No WhatsApp message will be sent.</p>
        )}
        {run && (
          <div role="status">
            <WhatsAppState value={run.status} />
            {run.status === "accepted" && <p>No delivery receipt has been confirmed yet.</p>}
            {run.status === "unknown" && <p>Check status before sending another test.</p>}
          </div>
        )}
        {error && (
          <p role="alert" className="wa-error">
            {error}
          </p>
        )}
        <div className="rv-actions">
          <Button onClick={close}>Close</Button>
          {!run && (
            <Button primary disabled={busy} onClick={() => void send()}>
              Send test message
            </Button>
          )}
          {run?.status === "unknown" && (
            <Button disabled={busy} onClick={() => void check()}>
              Check test status
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}

export default function WhatsAppDialogs({
  modal,
  service,
  providers,
  accounts,
  config,
  groups,
  lastRun,
  close,
  confirmed,
  chooseGroups,
  saved,
  disconnected,
  testChanged,
}: {
  modal: WhatsAppModal;
  service: WhatsAppService;
  providers: WaProvider[];
  accounts: WaConnection[];
  config: WaConfiguration | null;
  groups: WaDestination[];
  lastRun?: WaTestRun;
  close: () => void;
  confirmed: (account: WaConnection) => void;
  chooseGroups: (id: string) => void;
  saved: (config: WaConfiguration, destinations: WaDestination[]) => void;
  disconnected: (account: WaConnection) => void;
  testChanged: (run: WaTestRun) => void;
}) {
  const account = accounts.find((item) => item.id === modal.connectionId),
    provider = providers.find((item) => item.id === account?.providerId);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  if (modal.kind === "connect")
    return (
      <ConnectionDialog
        service={service}
        providers={providers}
        account={account}
        close={close}
        confirmed={confirmed}
        chooseGroups={chooseGroups}
      />
    );
  if (!account || !provider) return null;
  if (modal.kind === "groups")
    return (
      <DestinationDialog
        service={service}
        account={account}
        provider={provider}
        close={close}
        saved={saved}
      />
    );
  if (modal.kind === "test" && config && config.connectionId === account.id)
    return (
      <TestDialog
        service={service}
        account={account}
        configuration={config}
        groups={groups}
        initial={modal.review ? lastRun : undefined}
        close={close}
        changed={testChanged}
      />
    );
  if (modal.kind !== "disconnect") return null;
  const disconnect = async () => {
    setBusy(true);
    setError("");
    try {
      const value = await service.disconnect(account.id);
      if (live.current) disconnected(value);
    } catch (issue) {
      if (live.current) setError(waErrorText(issue));
    } finally {
      if (live.current) setBusy(false);
    }
  };
  return (
    <Dialog title="Disconnect WhatsApp" close={close} busy={busy}>
      <div className="wa-dialog-body">
        <Facts
          items={[
            ["Account", account.displayName],
            ["Phone", account.maskedPhone],
          ]}
        />
        <p>
          Disconnecting pauses automatic messages. Saved destinations are kept for review after
          reconnecting.
        </p>
        {error && (
          <p role="alert" className="wa-error">
            {error}
          </p>
        )}
        <div className="rv-actions">
          <Button disabled={busy} onClick={close}>
            Cancel
          </Button>
          <Button primary disabled={busy} onClick={() => void disconnect()}>
            {busy ? "Disconnecting" : "Disconnect"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
