import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from "react";
import { AlertPill as Pill } from "./alert-ui";
import "./alerts.css";
import {
  canManageLists,
  initialListFilters,
  listActionLabels,
  listDate,
  listStateTone,
  scopedListEntries,
  type ListAction,
  type ListEntry,
  type ListFilters,
} from "./list-data";
import ListDetail from "./list-detail";
import ListDialog from "./list-dialog";
import "./lists.css";
import type { Ops } from "./operations";
import { Button, Icon, PageTitle } from "./portal-ui";

export default function Lists({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: ListFilters;
  setFilters: Dispatch<SetStateAction<ListFilters>>;
}) {
  const { id, scope, search, setSearch, go } = o;
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(id);
  const returning = useRef<{ id: string; scroll: number } | null>(null);
  const [dialog, setDialog] = useState<ListAction | null>(null);
  useEffect(() => setDialog(null), [id]);
  const manage = canManageLists(o.person);
  const liveCore = Boolean(o.core?.active);
  const permitted = liveCore
    ? (o.core?.lists ?? []).filter(
        (entry) => scope === "All permitted members" || entry.member === scope,
      )
    : scopedListEntries(scope);
  const record = permitted.find((entry) => entry.id === id);
  const issuers = [...new Set(permitted.map((entry) => entry.issuer))].sort();
  const q = search.trim().toLowerCase();
  const matches = permitted
    .filter(
      (entry) =>
        [
          entry.id,
          entry.token,
          entry.member,
          entry.issuer,
          entry.authority,
          ...entry.evidence.map((item) => item.id),
        ].some((value) => value.toLowerCase().includes(q)) &&
        (filters.kind === "All entries" || entry.kind === filters.kind) &&
        (filters.status === "All states" ||
          entry.status === filters.status ||
          (filters.status === "Inactive" && ["Expired", "Revoked"].includes(entry.status))) &&
        (filters.issuer === "All issuers" || entry.issuer === filters.issuer),
    )
    .sort((a, b) =>
      filters.sort === "expiry"
        ? a.validUntil.localeCompare(b.validUntil)
        : filters.sort === "token"
          ? a.token.localeCompare(b.token)
          : b.updatedAt.localeCompare(a.updatedAt),
    );
  const update = (key: keyof ListFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const reset = () => {
    setSearch("");
    setFilters({ ...initialListFilters });
  };
  const filtered =
    !!q ||
    filters.kind !== "All entries" ||
    filters.status !== "All states" ||
    filters.issuer !== "All issuers";
  const metric = (values: Partial<ListFilters>) => {
    setSearch("");
    setFilters({ ...initialListFilters, ...values });
  };
  const open = (event: MouseEvent<HTMLAnchorElement>, entry: ListEntry) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    returning.current = { id: entry.id, scroll: root.current?.closest("main")?.scrollTop ?? 0 };
    go("Lists", entry.id);
  };
  useLayoutEffect(() => {
    const saved = previous.current && !id ? returning.current : null;
    previous.current = id;
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      const main = root.current?.closest("main");
      if (main) main.scrollTop = saved.scroll;
      [...(root.current?.querySelectorAll<HTMLAnchorElement>("[data-list-link]") ?? [])]
        .find((element) => element.dataset.listLink === saved.id && element.getClientRects().length)
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  const reference = (entry: ListEntry) => (
    <a
      href={`#lists/${entry.id}`}
      className="ls-reference"
      data-list-link={entry.id}
      aria-label={`Open ${entry.id}, ${entry.member}`}
      onClick={(event) => open(event, entry)}
    >
      {entry.id}
      <Icon name="right" size={14} />
    </a>
  );
  const status = (entry: ListEntry) => (
    <Pill
      tone={listStateTone(entry.status)}
      icon={entry.status === "Active" ? "check" : entry.status === "Revoked" ? "ban" : "clock"}
    >
      {entry.status}
    </Pill>
  );
  const type = (entry: ListEntry) => (
    <Pill
      tone={entry.kind === "Watchlist" ? "warning" : "error"}
      icon={entry.kind === "Watchlist" ? "eye" : "shield"}
    >
      {entry.kind}
    </Pill>
  );
  return (
    <div ref={root} className="al-page ls-page workspace-minimal">
      {id ? (
        record ? (
          <ListDetail
            key={record.id}
            o={o}
            entry={record}
            siblings={matches}
            manage={manage}
            action={setDialog}
          />
        ) : (
          <>
            <Button className="w-fit" onClick={() => go("Lists")}>
              <Icon name="left" size={16} />
              Back to lists
            </Button>
            <div className="al-card al-unavailable">
              <Icon name="shield" size={28} />
              <h1>Record unavailable in this scope</h1>

              <Button onClick={() => go("Lists")}>Return to lists</Button>
            </div>
          </>
        )
      ) : (
        <>
          <PageTitle
            title="Lists"

            action={
              manage && (
                <Button primary onClick={() => setDialog("propose")}>
                  <Icon name="list" size={16} />
                  Propose entry
                </Button>
              )
            }
          />

          <div data-portal-reveal className="al-metrics">
            {[
              {
                label: "Active entries",
                value: permitted.filter((entry) => entry.status === "Active").length,
                note: "Within the sample validity period",
                icon: "check",
                tone: "success",
                run: () => metric({ status: "Active" }),
              },
              {
                label: "Active restrictions",
                value: permitted.filter(
                  (entry) => entry.kind === "Authorized restriction" && entry.status === "Active",
                ).length,
                note: "Fictional authority references",
                icon: "shield",
                tone: "error",
                run: () => metric({ kind: "Authorized restriction", status: "Active" }),
              },
              {
                label: "Pending review",
                value: permitted.filter((entry) => entry.status === "Pending").length,
                note: "Independent approval required",
                icon: "clock",
                tone: "warning",
                run: () => metric({ status: "Pending" }),
              },
              {
                label: "Inactive entries",
                value: permitted.filter((entry) => ["Expired", "Revoked"].includes(entry.status))
                  .length,
                note: "Historical examples retained",
                icon: "file",
                tone: "neutral",
                run: () => metric({ status: "Inactive" }),
              },
            ].map((item) => (
              <button
                key={item.label}
                className={`al-metric al-tone-${item.tone}`}
                onClick={item.run}
              >
                <span>
                  {item.label}
                  <Icon name={item.icon} size={18} />
                </span>
                <strong>{item.value}</strong>
              </button>
            ))}
          </div>

          <section className="al-card" aria-labelledby="list-library-title">
            <div className="al-card-heading">
              <div>
                <h2 id="list-library-title">Scoped list library</h2>
              </div>
              <span className="ls-count">{permitted.length} entries</span>
            </div>
            <div className="ls-views" role="group" aria-label="List types">
              {["All entries", "Watchlist", "Authorized restriction"].map((kind) => (
                <button
                  key={kind}
                  aria-pressed={filters.kind === kind}
                  onClick={() => update("kind", kind)}
                >
                  {kind}
                  <span>
                    {
                      permitted.filter((entry) => kind === "All entries" || entry.kind === kind)
                        .length
                    }
                  </span>
                </button>
              ))}
            </div>
            <div className="ls-filters">
              <label className="al-field ls-search">
                <span>Search entries</span>
                <div>
                  <Icon name="search" size={16} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Entry, token, authority or evidence"
                  />
                </div>
              </label>
              <label className="al-field">
                <span>Member scope</span>
                <select value={scope} onChange={(event) => o.changeScope(event.target.value)}>
                  {["All permitted members", "TEST_A", "TEST_B"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="al-field">
                <span>Entry status</span>
                <select
                  value={filters.status}
                  onChange={(event) => update("status", event.target.value)}
                >
                  {["All states", "Pending", "Active", "Expired", "Revoked", "Inactive"].map(
                    (value) => (
                      <option key={value}>{value}</option>
                    ),
                  )}
                </select>
              </label>
              <label className="al-field">
                <span>Issuer</span>
                <select
                  value={filters.issuer}
                  onChange={(event) => update("issuer", event.target.value)}
                >
                  <option>All issuers</option>
                  {issuers.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="ls-queue-tools">
              <span role="status">
                {matches.length} matching {matches.length === 1 ? "entry" : "entries"}
              </span>
              {filtered && <Button onClick={reset}>Clear filters</Button>}
              <label className="al-field">
                <span className="sr-only">Sort entries</span>
                <select
                  aria-label="Sort entries"
                  value={filters.sort}
                  onChange={(event) => update("sort", event.target.value)}
                >
                  <option value="updated">Recently updated</option>
                  <option value="expiry">Earliest expiry</option>
                  <option value="token">Token A–Z</option>
                </select>
              </label>
            </div>
            {matches.length ? (
              <>
                <table className="ls-table">
                  <caption className="sr-only">List entries in the selected member scope</caption>
                  <thead>
                    <tr>
                      {[
                        "Entry / token",
                        "Type",
                        "Member",
                        "Status",
                        "Authority",
                        "Valid until",
                      ].map((label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          {reference(entry)}
                          <small>{entry.token}</small>
                        </td>
                        <td>{type(entry)}</td>
                        <td>
                          <strong>{entry.member}</strong>
                          <small>{entry.direction}</small>
                        </td>
                        <td>{status(entry)}</td>
                        <td>
                          <strong>{entry.authority || "Monitoring only"}</strong>
                          <small>
                            {entry.authority ? "Illustrative reference" : "No blocking authority"}
                          </small>
                        </td>
                        <td>
                          <strong>{listDate(entry.validUntil)}</strong>
                          <small>
                            {entry.validUntil.slice(11, 16)} ICT
                            {entry.status === "Pending" ? " · Proposed" : ""}
                          </small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="ls-mobile-list">
                  {matches.map((entry) => (
                    <li key={entry.id}>
                      <div className="ls-mobile-top">
                        {reference(entry)}
                        {status(entry)}
                      </div>
                      <h3>
                        {entry.token} · {entry.member}
                      </h3>
                      {type(entry)}
                      <p>{entry.direction}</p>
                      <div className="ls-mobile-bottom">
                        <span>{entry.authority || "Monitoring only"}</span>
                        <span>Until {listDate(entry.validUntil)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="ls-empty">
                <Icon name="search" size={28} />
                <h3>No entries match this view</h3>

                <Button onClick={reset}>Clear filters</Button>
              </div>
            )}
            <footer className="ls-queue-footer">
              <span>
                Showing {matches.length} of {permitted.length} scoped entries
              </span>
            </footer>
          </section>
        </>
      )}
      {dialog && manage && (dialog === "propose" || record) && (
        <ListDialog
          kind={dialog}
          entry={dialog === "propose" ? undefined : record}
          scope={scope}
          members={o.core?.members}
          liveCore={liveCore}
          close={() => setDialog(null)}
          preview={(values) => {
            if (liveCore && o.core) {
              const reason = values.reason || listActionLabels[dialog];
              if (dialog === "propose") {
                const entryKind = (
                  values.kind === "restriction" ? "restriction" : "watch"
                ).toUpperCase() as "WATCH" | "RESTRICTION";
                void o.core
                  .createListEntry({
                    kind: entryKind,
                    member: values.member || (scope !== "All permitted members" ? scope : "BCEL"),
                    entityHashPrefix12: (values.token || "").toLowerCase(),
                    reason,
                  })
                  .then((res) =>
                    o.announce(res.ok ? "List updated." : "Action failed.", res.ok ? "success" : "error"),
                  );
              } else if (record && (dialog === "renew" || dialog === "revoke")) {
                void o.core
                  .commandListEntry(record.id, {
                    command: dialog,
                    expectedRevision: record.revision ?? 1,
                    reason,
                  })
                  .then((res) =>
                    o.announce(res.ok ? "List updated." : "Action failed.", res.ok ? "success" : "error"),
                  );
              }
              setDialog(null);
              return;
            }
            o.announce(
              `${listActionLabels[dialog]} preview only. No entry, approval or payment was changed.`,
              "info",
            );
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
