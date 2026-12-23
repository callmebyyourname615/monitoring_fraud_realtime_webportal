import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { auditRecords, initialAuditFilters } from "./audit-data";
import { canSee } from "./demo-data";
import type { Ops } from "./operations";
import { Button, DataTable, Facts, Icon, field } from "./portal-ui";
import {
  ReviewEmpty as Empty,
  ReviewHeader as Header,
  ReviewPreview as Preview,
  ReviewScope as Scope,
  ReviewSearch as Search,
  ReviewSection as Section,
  ReviewState as State,
  ReviewStats as Stats,
  useReviewNavigation,
} from "./review-ui";
type Filters = typeof initialAuditFilters;
export default function Audit({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
}) {
  const { root, reference } = useReviewNavigation(o),
    [preview, setPreview] = useState(false);
  const records = auditRecords(o.store).filter(
      (r) => o.scope === "All permitted members" || r.member === o.scope,
    ),
    record = records.find((r) => r.id === o.id);
  const matches = records
    .filter(
      (r) =>
        (filters.source === "All sources" || r.source === filters.source) &&
        (filters.result === "All results" || r.result === filters.result) &&
        [r.id, r.actor, r.role, r.member, r.event, r.entity, r.result]
          .join(" ")
          .toLowerCase()
          .includes(o.search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      filters.sort === "oldest"
        ? (a.at || "9999").localeCompare(b.at || "9999")
        : (b.at || "").localeCompare(a.at || ""),
    );
  useEffect(() => setPreview(false), [o.id, o.scope, o.person.id]);
  return (
    <div ref={root} className="rv-page">
      {o.id ? (
        record ? (
          <>
            <Button className="w-fit" onClick={() => o.go("Audit")}>
              <Icon name="left" size={16} />
              Back to audit
            </Button>
            <Header
              title={record.id}

              action={<State value={record.result} />}
            />

            <div className="rv-detail-grid">
              <div className="rv-stack">
                <Section title="Event evidence">
                  <div className="rv-body">
                    <Facts
                      items={[
                        ["Original event ID", record.original],
                        ["Actor", record.actor],
                        ["Role", record.role],
                        ["Member scope", record.member],
                        ["Event", record.event],
                        ["Result", <State value={record.result} />],
                        ["Entity", record.entity],
                        ["Occurred at", record.at || "Not recorded"],
                        ["Trace ID", record.trace],
                        ["Source", record.source],
                      ]}
                    />
                    <p>{record.reason}</p>
                    {record.page &&
                      canSee(o.person, record.page) &&
                      o.link("Inspect related record", record.page, record.target)}
                  </div>
                </Section>
                <Section title="Before and after">
                  {record.before.length ? (
                    <div className="rv-changes">
                      <div>
                        <h3>Before</h3>
                        <dl>
                          {record.before.map(([key, value]) => (
                            <div key={key}>
                              <dt>{key}</dt>
                              <dd>{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                      <Icon name="arrow" size={18} />
                      <div>
                        <h3>After</h3>
                        <dl>
                          {record.after.map(([key, value]) => (
                            <div key={key}>
                              <dt>{key}</dt>
                              <dd>{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  ) : null}
                </Section>
              </div>
              <aside className="rv-stack">
                <Section title="Integrity and retention">
                  <div className="rv-body">
                    <Facts
                      items={[
                        ["Durable storage", "Not connected"],
                        ["Tamper-evident verification", "Unavailable"],
                        ["Retention policy", "Not supplied"],
                        ["Mutation controls", "Read-only"],
                      ]}
                    />
                  </div>
                </Section>
              </aside>
            </div>
          </>
        ) : (
          <Empty title="Record unavailable in this scope" back={() => o.go("Audit")} />
        )
      ) : (
        <>
          <Header
            title="Audit"

            action={
              <Button onClick={() => setPreview(true)}>
                <Icon name="eye" size={15} />
                Preview scoped export
              </Button>
            }
          />

          <Stats
            items={[
              { label: "Events in scope", value: records.length },
              {
                label: "Seeded scenarios",
                value: records.filter((r) => r.source === "Seeded scenario").length,
              },
              {
                label: "Local session events",
                value: records.filter((r) => r.source === "Local session").length,
              },
              {
                label: "Denied events",
                value: records.filter((r) => r.result === "Denied").length,
              },
            ]}
          />

          <div className="rv-toolbar">
            <Scope o={o} />
          </div>
          <Section title="Event chronology">
            <div className="rv-filters">
              <Search
                o={o}
                label="Search audit events"
                placeholder="Event, actor, entity or scope"
              />
              <label className="rv-field">
                <span>Event source</span>
                <select
                  className={field}
                  value={filters.source}
                  onChange={(e) => setFilters((p) => ({ ...p, source: e.target.value }))}
                >
                  {["All sources", "Seeded scenario", "Local session"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Event result</span>
                <select
                  className={field}
                  value={filters.result}
                  onChange={(e) => setFilters((p) => ({ ...p, result: e.target.value }))}
                >
                  {["All results", ...new Set(records.map((r) => r.result))].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Sort events</span>
                <select
                  className={field}
                  value={filters.sort}
                  onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
                >
                  <option value="newest">Newest known time</option>
                  <option value="oldest">Oldest known time</option>
                </select>
              </label>
            </div>
            <div className="rv-result">
              <span>{matches.length} matching events</span>
              <Button
                onClick={() => {
                  o.setSearch("");
                  setFilters({ ...initialAuditFilters });
                }}
              >
                Reset filters
              </Button>
            </div>
            <DataTable
              compactAt="wide"
              columns={[
                "Event / entity",
                "Actor / role",
                "Member",
                "Result",
                "Time · ICT",
                "Source",
              ]}
              rows={matches.map((r) => ({
                id: r.id,
                cells: [
                  <div className="rv-record">
                    {reference(r.id, r.event)}
                    <small>
                      {r.id} · {r.entity}
                    </small>
                  </div>,
                  <div className="rv-record">
                    <strong>{r.actor}</strong>
                    <small>{r.role}</small>
                  </div>,
                  r.member,
                  <State value={r.result} />,
                  <time className="rv-date">{r.at || "Not recorded"}</time>,
                  r.source,
                ],
              }))}
            />
          </Section>
        </>
      )}
      {preview && (
        <Preview
          title="Preview scoped export"
          close={() => setPreview(false)}
          complete={() => {
            setPreview(false);
            o.announce(
              "Mock export preview only. No file, audit record or permission was changed.",
              "info",
            );
          }}
        >
          <Facts
            items={[
              ["Member scope", o.scope],
              ["Matching records", String(matches.length)],
              ["Source filter", filters.source],
              ["Result filter", filters.result],
              ["Export action", "Preview only"],
            ]}
          />
        </Preview>
      )}
    </div>
  );
}
