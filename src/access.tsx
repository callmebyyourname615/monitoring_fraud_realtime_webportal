import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {
  canProposeGrant,
  grantRecords,
  grantReviewDenial,
  initialAccessFilters,
} from "./access-data";
import { canSee, groups, people } from "./demo-data";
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
  ReviewTabs as Tabs,
  ReviewTimeline as Timeline,
  useReviewNavigation,
} from "./review-ui";
type Filters = typeof initialAccessFilters;
export default function Access({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
}) {
  const { root, reference } = useReviewNavigation(o),
    [preview, setPreview] = useState<"proposal" | "review" | null>(null);
  const records = grantRecords(o.store).filter(
      (r) => o.scope === "All permitted members" || r.member === o.scope,
    ),
    record = records.find((r) => r.id === o.id),
    denial = record ? grantReviewDenial(record, o.person) : "";
  const matches = records
    .filter(
      (r) =>
        (filters.state === "All states" || r.state === filters.state) &&
        [r.id, r.subject, r.permission, r.member, r.author, r.reviewer]
          .join(" ")
          .toLowerCase()
          .includes(o.search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      filters.sort === "subject"
        ? a.subject.localeCompare(b.subject)
        : (a.expiry || "9999").localeCompare(b.expiry || "9999"),
    );
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? id;
  useEffect(() => setPreview(null), [o.id, o.scope, o.person.id, o.person.role]);
  useEffect(() => {
    if (o.search.trim()) setFilters((p) => ({ ...p, tab: "Grants" }));
  }, [o.search]);
  const complete = () => {
    if (
      (preview === "proposal" && !canProposeGrant(o.person)) ||
      (preview === "review" && (!record || grantReviewDenial(record, o.person)))
    )
      return;
    setPreview(null);
    o.announce(
      "Mock access preview only. No permission, grant, approval or audit record was changed.",
      "info",
    );
  };
  return (
    <div ref={root} className="rv-page">
      {o.id ? (
        record ? (
          <>
            <Button className="w-fit" onClick={() => o.go("Access")}>
              <Icon name="left" size={16} />
              Back to access
            </Button>
            <Header
              title={record.id}

              action={<State value={record.state} />}
            />

            <div className="rv-detail-grid">
              <div className="rv-stack">
                <Section title="Grant details">
                  <div className="rv-body">
                    <Facts
                      items={[
                        ["Subject", `${name(record.subject)} · ${record.subject}`],
                        ["Member scope", record.member],
                        ["Permission", record.permission],
                        ["Grant state", <State value={record.state} />],
                        ["Expiry", record.expiry || "Not supplied"],
                        ["Proposer", record.author],
                        ["Independent reviewer", record.reviewer],
                        ["Source", record.source],
                      ]}
                    />
                  </div>
                </Section>
                <Section title="Grant timeline">
                  <Timeline
                    items={[
                      {
                        at: record.created,
                        title: "Illustrative proposal",
                        actor: record.author,
                        text: record.reason,
                      },
                      {
                        at: "",
                        title: record.state,
                        actor: record.reviewer,
                        text: "Scenario metadata only. Original review timestamps and durable approval evidence are not attached.",
                      },
                    ]}
                  />
                </Section>
              </div>
              <aside className="rv-stack">
                <Section title="Independent review">
                  <div className="rv-body">
                    <p>
                      {denial ||
                        "You can preview an independent review of this exact grant and expiry."}
                    </p>
                    {record.state === "Pending review" && (
                      <Button
                        primary
                        disabled={!!denial}
                        onClick={() => {
                          if (!grantReviewDenial(record, o.person)) setPreview("review");
                        }}
                      >
                        <Icon name="check" size={15} />
                        Preview grant review
                      </Button>
                    )}
                    {canSee(o.person, "Approvals") && o.link("Review approvals", "Approvals")}
                  </div>
                </Section>
              </aside>
            </div>
          </>
        ) : (
          <Empty title="Record unavailable in this scope" back={() => o.go("Access")} />
        )
      ) : (
        <>
          <Header
            title="Access"

            action={
              canProposeGrant(o.person) && (
                <Button primary onClick={() => setPreview("proposal")}>
                  <Icon name="file" size={15} />
                  Preview access proposal
                </Button>
              )
            }
          />

          <Stats
            items={["Active", "Pending review", "Expired", "Revoked"].map((state) => ({
              label: state,
              value: records.filter((r) => r.state === state).length,
              note: "Illustrative grants in scope",
            }))}
          />

          <div className="rv-toolbar">
            <Tabs
              label="Access workspace views"
              values={["Grants", "Role matrix"]}
              value={filters.tab}
              onChange={(tab) => setFilters((p) => ({ ...p, tab }))}
            />
            <Scope o={o} />
          </div>
          {filters.tab === "Grants" ? (
            <Section title="Access grant register">
              <div className="rv-filters">
                <Search
                  o={o}
                  label="Search grants"
                  placeholder="Grant, subject, permission or reviewer"
                />
                <label className="rv-field">
                  <span>Grant state</span>
                  <select
                    className={field}
                    value={filters.state}
                    onChange={(e) => setFilters((p) => ({ ...p, state: e.target.value }))}
                  >
                    {["All states", ...new Set(records.map((r) => r.state))].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="rv-field">
                  <span>Sort grants</span>
                  <select
                    className={field}
                    value={filters.sort}
                    onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
                  >
                    <option value="expiry">Earliest expiry</option>
                    <option value="subject">Subject</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    o.setSearch("");
                    setFilters((p) => ({ ...initialAccessFilters, tab: p.tab }));
                  }}
                >
                  Reset filters
                </Button>
              </div>
              <DataTable
                compactAt="wide"
                columns={[
                  "Grant / permission",
                  "Subject",
                  "Member",
                  "State",
                  "Expiry",
                  "Proposer / reviewer",
                ]}
                rows={matches.map((r) => ({
                  id: r.id,
                  cells: [
                    <div className="rv-record">
                      {reference(r.id)}
                      <small>{r.permission}</small>
                    </div>,
                    <div className="rv-record">
                      <strong>{name(r.subject)}</strong>
                      <small>{r.subject}</small>
                    </div>,
                    r.member,
                    <State value={r.state} />,
                    <time className="rv-date">{r.expiry || "Not supplied"}</time>,
                    <div className="rv-record">
                      <strong>{r.author}</strong>
                      <small>{r.reviewer}</small>
                    </div>,
                  ],
                }))}
              />
            </Section>
          ) : (
            <Section title="Current demo role matrix">
              <DataTable
                compactAt="wide"
                columns={["Identity", "Role", "Organization scope", "Visible workspaces"]}
                rows={people.map((person) => ({
                  id: person.id,
                  cells: [
                    <div className="rv-record">
                      <strong>{person.name}</strong>
                      <small>{person.id}</small>
                    </div>,
                    person.role,
                    person.id === "MB-03" ? "TEST_A only" : "LAPNET internal",
                    <div className="rv-permissions">
                      {groups
                        .filter(
                          (group) =>
                            group.label !== "Replay" &&
                            group.pages.some((page) => canSee(person, page)),
                        )
                        .map((group) => (
                          <span key={group.label}>{group.label}</span>
                        ))}
                    </div>,
                  ],
                }))}
              />
            </Section>
          )}
        </>
      )}
      {preview && (preview === "proposal" ? canProposeGrant(o.person) : record && !denial) && (
        <Preview
          title={preview === "proposal" ? "Preview access proposal" : "Preview grant review"}
          close={() => setPreview(null)}
          complete={complete}
          validate={(data) =>
            preview === "proposal" && String(data.get("expiry") ?? "") <= "2026-12-17"
              ? "A future expiry is required."
              : ""
          }
        >
          {preview === "proposal" ? (
            <>
              <label className="rv-field">
                <span>Subject</span>
                <select name="subject" className={field}>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} · {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Requested member</span>
                <select className={field} name="member">
                  {(o.scope === "All permitted members" ? ["TEST_A", "TEST_B"] : [o.scope]).map(
                    (value) => (
                      <option key={value}>{value}</option>
                    ),
                  )}
                </select>
              </label>
              <label className="rv-field">
                <span>Requested permission</span>
                <select name="permission" className={field}>
                  {["Case review", "Model metadata read", "Service observation"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Expiry</span>
                <input
                  type="date"
                  name="expiry"
                  required
                  min="2026-12-18"
                  className={field}
                  defaultValue="2026-12-20"
                />
              </label>
            </>
          ) : (
            record && (
              <Facts
                items={[
                  ["Grant", record.id],
                  ["Subject", record.subject],
                  ["Member scope", record.member],
                  ["Expiry", record.expiry],
                  ["Proposer", record.author],
                  ["Reviewer", o.person.id],
                ]}
              />
            )
          )}
        </Preview>
      )}
    </div>
  );
}
