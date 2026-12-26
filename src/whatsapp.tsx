import { useEffect, useMemo, useRef, useState } from "react";
import { Skeleton } from "./animation";
import { message, useLocale } from "./i18n/core";
import type { Ops } from "./operations";
import { Button, DataTable, Icon, field } from "./portal-ui";
import { ReviewHeader as Header, ReviewSection as Section } from "./review-ui";
import {
  canManageWhatsApp,
  createWhatsAppHttpService,
  waConfigurationUsable,
  waErrorText,
  WaError,
  type WhatsAppService,
  type WaBootstrap,
  type WaConnection,
  type WaConfiguration,
  type WaDestination,
  type WaTestRun,
} from "./whatsapp-service";
import { waDemoScenarios, type WhatsAppDemoService, type WaDemoScenario } from "./whatsapp-demo";
import WhatsAppDialogs, { type WhatsAppModal } from "./whatsapp-dialogs";
import WhatsAppMessage, { WhatsAppState, WhatsAppTime } from "./whatsapp-ui";
import "./whatsapp.css";

type AccountSettings = {
  loading: boolean;
  configuration: WaConfiguration | null;
  destinations: WaDestination[];
  error: string;
};
function WhatsAppWorkspace({ o, service }: { o: Ops; service: WhatsAppService }) {
  const locale = useLocale(),
    manage = canManageWhatsApp(o.person.id);
  const demo = service.environment === "demo" ? (service as WhatsAppDemoService) : null;
  const [scenario, setScenario] = useState<WaDemoScenario>(demo?.scenario ?? "Ready");
  const [snapshot, setSnapshot] = useState<WaBootstrap | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [selected, setSelected] = useState(""),
    [modal, setModal] = useState<WhatsAppModal | null>(null);
  const [settings, setSettings] = useState<AccountSettings>({
    loading: false,
    configuration: null,
    destinations: [],
    error: "",
  });
  const [automationBusy, setAutomationBusy] = useState(false),
    [refreshKey, setRefreshKey] = useState(0),
    [runs, setRuns] = useState<Record<string, WaTestRun>>({});
  const live = useRef(true),
    request = useRef(0),
    settingsRequest = useRef(0);
  const account = snapshot?.connections.find((item) => item.id === selected),
    provider = snapshot?.providers.find((item) => item.id === account?.providerId);
  const config = settings.configuration?.connectionId === selected ? settings.configuration : null;
  const lastRun = runs[selected] ?? config?.lastTest ?? undefined;
  const groupSupport =
    !!account && account.status === "connected" && !!provider?.capabilities.groups;
  const canEnable =
    !!account &&
    !!provider &&
    !!config &&
    !settings.error &&
    waConfigurationUsable(account, provider, config, settings.destinations);
  const effectiveEnabled = canEnable && config?.enabled === true;
  const currentTestPending = lastRun && ["pending", "accepted", "unknown"].includes(lastRun.status);
  const canTest =
    !!account &&
    !!provider?.capabilities.testMessages &&
    !!config &&
    config.destinationIds.length > 0 &&
    account.status === "connected" &&
    !settings.error &&
    config.destinationIds.every((id) =>
      settings.destinations.some(
        (destination) => destination.id === id && destination.access === "available",
      ),
    );
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      request.current++;
      settingsRequest.current++;
    };
  }, []);
  const load = async (signal?: AbortSignal) => {
    const serial = ++request.current;
    setLoading(true);
    setError("");
    setModal(null);
    try {
      const value = await service.bootstrap(signal);
      if (!live.current || signal?.aborted || serial !== request.current) return;
      setSnapshot(value);
      setSelected((previous) =>
        value.connections.some((item) => item.id === previous)
          ? previous
          : (value.connections.find((item) => item.status === "connected")?.id ??
            value.connections[0]?.id ??
            ""),
      );
    } catch (issue) {
      if (live.current && !signal?.aborted && serial === request.current) {
        setError(waErrorText(issue));
        setSnapshot(null);
        setSelected("");
      }
    } finally {
      if (live.current && !signal?.aborted && serial === request.current) setLoading(false);
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [service]);
  useEffect(() => {
    const serial = ++settingsRequest.current,
      controller = new AbortController();
    setSettings({ loading: !!account, configuration: null, destinations: [], error: "" });
    if (!account) return () => controller.abort();
    void Promise.all([
      service.configuration(account.id, controller.signal),
      groupSupport ? service.destinations(account.id, controller.signal) : Promise.resolve([]),
    ])
      .then(([configuration, destinations]) => {
        if (live.current && !controller.signal.aborted && serial === settingsRequest.current)
          setSettings({ loading: false, configuration, destinations, error: "" });
      })
      .catch((issue) => {
        if (live.current && !controller.signal.aborted && serial === settingsRequest.current)
          setSettings({
            loading: false,
            configuration: null,
            destinations: [],
            error: waErrorText(issue),
          });
      });
    return () => controller.abort();
  }, [service, selected, account?.status, groupSupport, refreshKey]);
  const updateAccount = (value: WaConnection) => {
    setSnapshot((previous) =>
      previous
        ? {
            ...previous,
            connections: previous.connections.some((item) => item.id === value.id)
              ? previous.connections.map((item) => (item.id === value.id ? value : item))
              : [...previous.connections, value],
          }
        : previous,
    );
    setSelected(value.id);
    setRefreshKey((value) => value + 1);
  };
  const automation = async () => {
    if (
      !manage ||
      !account ||
      !config ||
      !provider ||
      automationBusy ||
      (!config.enabled && !canEnable)
    )
      return;
    const id = account.id,
      serial = settingsRequest.current;
    setAutomationBusy(true);
    try {
      const result = await service.setAutomation(id, !config.enabled, config.revision);
      if (live.current && serial === settingsRequest.current) {
        setSettings((previous) => ({ ...previous, configuration: result, error: "" }));
        o.announce(
          service.environment === "demo"
            ? "Demo automation configuration saved. No production dispatch was enabled."
            : "WhatsApp automation configuration saved.",
          "success",
        );
      }
    } catch (issue) {
      if (live.current && serial === settingsRequest.current)
        setSettings((previous) => ({ ...previous, error: waErrorText(issue) }));
    } finally {
      if (live.current) setAutomationBusy(false);
    }
  };
  return (
    <div className="rv-page wa-page">
      <Header
        title="WhatsApp"
        action={
          manage ? (
            <Button
              primary
              disabled={loading || !snapshot?.providers.length}
              onClick={() => setModal({ kind: "connect" })}
            >
              <Icon name="whatsapp" size={20} />
              Connect WhatsApp
            </Button>
          ) : (
            <span className="wa-readonly">
              <Icon name="eye" size={16} />
              Read only
            </span>
          )
        }
      />
      <div className={`wa-environment ${demo ? "wa-demo-environment" : ""}`}>
        <Icon name={demo ? "info" : "shield"} size={19} />
        <p>
          {demo
            ? "Interactive demo. No WhatsApp account is linked and no messages leave this portal."
            : "Production connection. Status and capabilities must come from the backend."}
        </p>
      </div>
      {demo && (
        <details className="wa-demo-controls">
          <summary>Demo scenarios</summary>
          <label className="rv-field">
            <span>Demo scenario</span>
            <select
              aria-label="Demo scenario"
              className={field}
              value={scenario}
              onChange={(event) => {
                const value = event.target.value as WaDemoScenario;
                demo.setScenario(value);
                setScenario(value);
                setRuns({});
                setRefreshKey((value) => value + 1);
                void load();
              }}
            >
              {waDemoScenarios.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </details>
      )}
      <Section
        title="Connections"
        action={
          <Button
            disabled={loading}
            aria-label="Refresh WhatsApp connections"
            onClick={() => {
              setRefreshKey((value) => value + 1);
              void load();
            }}
          >
            <Icon name="refresh" size={16} />
            Refresh
          </Button>
        }
      >
        {loading ? (
          <div className="rv-body" aria-busy="true" aria-label="Loading WhatsApp connections">
            <Skeleton className="h-40" />
          </div>
        ) : error ? (
          <div className="wa-empty" role="status">
            <Icon name="info" size={26} />
            <h2>Connections unavailable</h2>
            <p>{error}</p>
          </div>
        ) : snapshot?.connections.length ? (
          <DataTable
            compactAt="wide"
            caption="WhatsApp connections"
            columns={[
              { label: "Connected account", width: 29 },
              { label: "Connection status", width: 18 },
              { label: "Masked phone", width: 16 },
              { label: "Last connection activity", width: 18 },
              { label: "Actions", width: 19 },
            ]}
            rows={snapshot.connections.map((connection) => ({
              id: connection.id,
              cells: [
                <div className="wa-account">
                  <Icon name="whatsapp" size={30} />
                  <div>
                    <button
                      aria-pressed={selected === connection.id}
                      onClick={() => {
                        if (selected === connection.id) return;
                        setSelected(connection.id);
                        setSettings({
                          loading: true,
                          configuration: null,
                          destinations: [],
                          error: "",
                        });
                      }}
                      className="wa-account-name"
                      data-wa-account={connection.id}
                    >
                      <span data-i18n="off">{connection.displayName}</span>
                    </button>
                    <span className="wa-secondary">
                      {snapshot.providers.find((provider) => provider.id === connection.providerId)
                        ?.name ?? "Provider unavailable"}
                    </span>
                  </div>
                </div>,
                <WhatsAppState value={connection.status} />,
                <span data-i18n="off">{connection.maskedPhone}</span>,
                <WhatsAppTime value={connection.lastActivityAt} />,
                <div className="wa-row-actions">
                  <Button onClick={() => setSelected(connection.id)}>Manage</Button>
                  {manage && (
                    <Button
                      onClick={() =>
                        setModal(
                          connection.status === "connected"
                            ? { kind: "disconnect", connectionId: connection.id }
                            : { kind: "connect", connectionId: connection.id },
                        )
                      }
                    >
                      {connection.status === "connected" ? "Disconnect" : "Reconnect"}
                    </Button>
                  )}
                </div>,
              ],
            }))}
          />
        ) : (
          <div className="wa-empty">
            <Icon name="whatsapp" size={39} />
            <h2>No WhatsApp connections</h2>
            {manage && (
              <Button onClick={() => setModal({ kind: "connect" })}>Connect WhatsApp</Button>
            )}
          </div>
        )}
      </Section>
      {!loading && !error && account && provider && (
        <Section
          title="Automatic messages"
          action={
            settings.loading ? (
              <span>Loading configuration</span>
            ) : (
              <WhatsAppState
                value={
                  settings.error || !config
                    ? "unavailable"
                    : effectiveEnabled
                      ? "enabled"
                      : config.enabled && account.status === "connected"
                        ? "Review required"
                        : "paused"
                }
              />
            )
          }
        >
          <div className="rv-body wa-account-settings">
            <div className="wa-selected-account">
              <Icon name="whatsapp" size={26} />
              <strong data-i18n="off">{account.displayName}</strong>
              <WhatsAppState value={account.status} />
            </div>
            {settings.loading ? (
              <div aria-busy="true" aria-label="Loading WhatsApp configuration">
                <Skeleton className="h-48" />
              </div>
            ) : settings.error ? (
              <>
                <p role="alert" className="wa-error">
                  {settings.error}
                </p>
                <Button className="w-fit" onClick={() => setRefreshKey((value) => value + 1)}>
                  Reload configuration
                </Button>
              </>
            ) : (
              <>
                {account.status !== "connected" ? (
                  <p className="wa-notice">This account is disconnected. Reconnect to continue.</p>
                ) : !provider.capabilities.groups ? (
                  <p className="wa-notice">Group messaging is not supported by this provider.</p>
                ) : (
                  <div className="wa-settings-grid">
                    <div className="wa-destinations-summary">
                      <h3>Selected destinations</h3>
                      {config?.destinationIds.length ? (
                        <ul className="wa-selected-targets">
                          {config.destinationIds.map((id) => {
                            const destination = settings.destinations.find(
                              (item) => item.id === id,
                            );
                            return (
                              <li key={id}>
                                <Icon name="users" size={17} />
                                <div>
                                  <strong>{destination?.name ?? "Destination unavailable"}</strong>
                                  <span data-i18n="off" className="wa-secondary">
                                    {id}
                                  </span>
                                  {(!destination || destination.access === "lost") && (
                                    <span className="wa-lost">Access lost</span>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="wa-notice">No destinations selected</p>
                      )}
                      {manage && (
                        <Button
                          onClick={() => setModal({ kind: "groups", connectionId: account.id })}
                        >
                          Select groups
                        </Button>
                      )}
                    </div>
                    <div className="wa-automation-panel">
                      <h3>Message preview</h3>
                      <WhatsAppMessage />
                      <p className="wa-notice">
                        Connecting WhatsApp does not enable fraud scoring or production alert
                        dispatch.
                      </p>
                      <div className="rv-actions">
                        {manage && (
                          <>
                            <Button
                              primary
                              disabled={
                                automationBusy ||
                                !provider.capabilities.automaticMessages ||
                                (!config?.enabled && !canEnable)
                              }
                              onClick={() => void automation()}
                            >
                              <Icon name={effectiveEnabled ? "pause" : "play"} size={16} />
                              {automationBusy
                                ? "Saving configuration"
                                : config?.enabled
                                  ? "Pause automatic messages"
                                  : "Enable automatic messages"}
                            </Button>
                            <Button
                              disabled={!canTest && !currentTestPending}
                              onClick={() =>
                                setModal({
                                  kind: "test",
                                  connectionId: account.id,
                                  review: !!currentTestPending,
                                })
                              }
                            >
                              {currentTestPending ? "Review latest test" : "Send test message"}
                            </Button>
                          </>
                        )}
                      </div>
                      {!provider.capabilities.automaticMessages && (
                        <p className="wa-notice">
                          Automatic messages are not supported by this provider.
                        </p>
                      )}
                      {lastRun && (
                        <div className="wa-test-result" role="status">
                          <WhatsAppState value={lastRun.status} />
                          <WhatsAppTime value={lastRun.updatedAt} />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Section>
      )}
      {modal && manage && snapshot && (
        <WhatsAppDialogs
          key={`${modal.kind}:${modal.connectionId ?? "new"}`}
          modal={modal}
          service={service}
          providers={snapshot.providers}
          accounts={snapshot.connections}
          config={config}
          groups={settings.destinations}
          lastRun={lastRun}
          close={() => setModal(null)}
          confirmed={updateAccount}
          chooseGroups={(id) => {
            setSelected(id);
            setModal({ kind: "groups", connectionId: id });
          }}
          saved={(configuration, destinations) => {
            setSettings({ loading: false, configuration, destinations, error: "" });
            setModal(null);
            o.announce("Destinations saved. Automatic messages are paused.", "success");
          }}
          disconnected={(connection) => {
            updateAccount(connection);
            setModal(null);
            o.announce("WhatsApp disconnected. Automatic messages are paused.", "info");
          }}
          testChanged={(run) => setRuns((previous) => ({ ...previous, [run.connectionId]: run }))}
        />
      )}
    </div>
  );
}

export default function WhatsApp({ o, demo }: { o: Ops; demo: WhatsAppDemoService | null }) {
  const coreActive = Boolean(o.core?.active);
  const [mode, setMode] = useState<"demo" | "production">(
    coreActive ? "production" : import.meta.env.DEV && demo ? "demo" : "production",
  );
  useEffect(() => {
    if (coreActive) setMode("production");
  }, [coreActive]);
  const production = useMemo(() => createWhatsAppHttpService(o.scope), [o.scope]);
  const service = import.meta.env.DEV && mode === "demo" && demo ? demo : production;
  if (o.id)
    return (
      <div className="rv-page">
        <Header title="Record unavailable in this scope" />
        <Button className="w-fit" onClick={() => o.go("WhatsApp")}>
          Return to settings
        </Button>
      </div>
    );
  return (
    <div className="wa-shell">
      {import.meta.env.DEV && !coreActive && demo && (
        <div className="wa-mode">
          <label className="rv-field">
            <span>Environment</span>
            <select
              aria-label="WhatsApp environment"
              className={field}
              value={service.environment}
              onChange={(event) => setMode(event.target.value as "demo" | "production")}
            >
              <option value="demo">Interactive demo</option>
              <option value="production">Production</option>
            </select>
          </label>
        </div>
      )}
      <WhatsAppWorkspace
        key={`${service.environment}:${o.person.id}:${o.scope}`}
        o={o}
        service={service}
      />
    </div>
  );
}
