import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { canSee } from "./demo-data";
import {
  canReviewModel,
  initialModelFilters,
  modelChecks,
  modelMetrics,
  modelRecords,
  modelVerified,
} from "./model-data";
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
type Filters = typeof initialModelFilters;
export default function Models({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
}) {
  const { root, reference } = useReviewNavigation(o),
    [preview, setPreview] = useState(false),
    [detailTab, setDetailTab] = useState("Model card");
  const records = modelRecords.filter(
      (r) => o.scope === "All permitted members" || r.member === o.scope,
    ),
    record = records.find((r) => r.id === o.id),
    verified = modelVerified(o.scope, o.store);
  const matches = records
    .filter(
      (r) =>
        (filters.state === "All states" || r.state === filters.state) &&
        [r.id, r.name, r.algorithm, r.member]
          .join(" ")
          .toLowerCase()
          .includes(o.search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      filters.sort === "name" ? a.name.localeCompare(b.name) : b.updated.localeCompare(a.updated),
    );
  useEffect(() => {
    setPreview(false);
    setDetailTab("Model card");
  }, [o.id, o.scope, o.person.id, o.person.role]);
  useEffect(() => {
    if (o.search.trim()) setFilters((p) => ({ ...p, tab: "Registry" }));
  }, [o.search]);
  const validation = (
    <DataTable
      columns={["Evaluation metric", "Observed value", "Evidence required"]}
      rows={modelMetrics.map((metric) => ({
        id: metric,
        cells: [metric, "Unavailable", "Mature verified cohort and independent validation"],
      }))}
    />
  );
  const checks = (
    <div className="rv-checks">
      {modelChecks.map(([title, text]) => (
        <article key={title}>
          <Icon name="clock" size={18} />
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
          <State value="Incomplete" />
        </article>
      ))}
    </div>
  );
  return (
    <div ref={root} className="rv-page">
      {o.id ? (
        record ? (
          <>
            <Button className="w-fit" onClick={() => o.go("Models")}>
              <Icon name="left" size={16} />
              Back to models
            </Button>
            <Header
              title={record.name}

              action={<State value={record.state} />}
            />

            <Tabs
              label="Model detail views"
              values={["Model card", "Validation", "History"]}
              value={detailTab}
              onChange={setDetailTab}
            />
            {detailTab === "Model card" && (
              <div className="rv-detail-grid">
                <div className="rv-stack">
                  <Section title="Model card">
                    <div className="rv-body">
                      <Facts
                        items={[
                          ["Model ID", record.id],
                          ["Algorithm", record.algorithm],
                          ["Version", record.version],
                          ["Member scope", record.member],
                          ["Owner", record.owner],
                          ["Stage", record.state],
                          ["Production activation", "Not approved"],
                          ["Signed artifact", "Not supplied"],
                        ]}
                      />
                    </div>
                  </Section>
                  <Section title="Eligibility requirements">{checks}</Section>
                </div>
                <aside className="rv-stack">
                  <Section title="Review boundary">
                    <div className="rv-body">
                      {canReviewModel(o.person) && (
                        <Button onClick={() => setPreview(true)}>
                          <Icon name="eye" size={15} />
                          Preview model review
                        </Button>
                      )}
                      {canSee(o.person, "Approvals") && o.link("Review approvals", "Approvals")}
                    </div>
                  </Section>
                  <Section title="Evidence trace">
                    <div className="rv-body">
                      <p>
                        No frozen dataset, evaluated artifact or production model is represented in
                        this fixture.
                      </p>
                      {canSee(o.person, "Member reports") &&
                        o.link(
                          "View source reports",
                          "Member reports",
                          record.member === "TEST_A" ? "REP-BATCH-01" : "REP-BATCH-02",
                        )}
                      {record.member === "TEST_A" &&
                        canSee(o.person, "Labels") &&
                        o.link("Review current label evidence", "Labels", "LBL-01")}
                    </div>
                  </Section>
                </aside>
              </div>
            )}
            {detailTab === "Validation" && (
              <>
                <Section title="Validation coverage">{validation}</Section>
                <Section title="Chronological evaluation">
                  <div className="rv-body">
                    <Facts
                      items={[
                        ["Dataset manifest", "Not supplied"],
                        ["Label maturity window", "Not supplied"],
                        ["Locked test evaluation", "Unavailable"],
                        ["Independent validator", "Unassigned"],
                      ]}
                    />
                  </div>
                </Section>
              </>
            )}
            {detailTab === "History" && (
              <Section title="Model metadata history">
                <Timeline
                  items={[
                    {
                      at: record.updated,
                      title: "Candidate metadata prepared",
                      actor: record.owner,
                      text: "Illustrative registry metadata only. No training run, artifact upload or production activation occurred.",
                    },
                    {
                      at: "17 Dec 2026 · 10:00 ICT",
                      title: "Evidence gap recorded",
                      actor: "ML-04",
                      text: "Verified coverage and independent validation remain insufficient.",
                    },
                  ]}
                />
              </Section>
            )}
          </>
        ) : (
          <Empty title="Record unavailable in this scope" back={() => o.go("Models")} />
        )
      ) : (
        <>
          <Header title="Models" />

          <Stats
            items={[
              { label: "Candidates in scope", value: records.length },
              {
                label: "Approved production models",
                value: 0,
                note: "No production approval attached",
              },
              {
                label: "Current verified outcomes",
                value: verified,
                note: "Archived label scenarios excluded",
              },
              { label: "Frozen datasets", value: 0, note: "No validated manifest attached" },
            ]}
          />
          <div className="rv-toolbar">
            <Tabs
              label="Model workspace views"
              values={["Readiness", "Registry", "Performance", "Drift"]}
              value={filters.tab}
              onChange={(tab) => setFilters((p) => ({ ...p, tab }))}
            />
            <Scope o={o} />
          </div>
          {filters.tab === "Readiness" && (
            <>
              <div className="rv-detail-grid">
                <Section title="Readiness path">{checks}</Section>
                <Section title="Current evidence">
                  <div className="rv-body">
                    <Facts
                      items={[
                        ["Verified outcomes in authorized fixture", String(verified)],
                        ["Class balance", "Unavailable"],
                        ["Frozen dataset manifest", "Not supplied"],
                        ["Independent validation", "Not supplied"],
                        ["Eligible production scope", "None"],
                      ]}
                    />
                    <Button onClick={() => setFilters((p) => ({ ...p, tab: "Registry" }))}>
                      View model registry
                    </Button>
                    {canSee(o.person, "Labels") && o.link("Review labels", "Labels")}
                  </div>
                </Section>
              </div>
            </>
          )}
          {filters.tab === "Registry" && (
            <Section title="Model registry">
              <div className="rv-filters">
                <Search o={o} label="Search models" placeholder="Model, algorithm or member" />
                <label className="rv-field">
                  <span>Candidate stage</span>
                  <select
                    className={field}
                    value={filters.state}
                    onChange={(e) => setFilters((p) => ({ ...p, state: e.target.value }))}
                  >
                    {["All states", "Metadata only", "Shadow plan", "Blocked"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="rv-field">
                  <span>Sort models</span>
                  <select
                    className={field}
                    value={filters.sort}
                    onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
                  >
                    <option value="updated">Recently updated</option>
                    <option value="name">Model name</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    o.setSearch("");
                    setFilters((p) => ({ ...initialModelFilters, tab: p.tab }));
                  }}
                >
                  Reset filters
                </Button>
              </div>
              <DataTable
                compactAt="wide"
                columns={["Model / version", "Algorithm", "Stage", "Member", "Updated"]}
                rows={matches.map((r) => ({
                  id: r.id,
                  cells: [
                    <div className="rv-record">
                      {reference(r.id, r.name)}
                      <small>{r.version}</small>
                    </div>,
                    r.algorithm,
                    <State value={r.state} />,
                    r.member,
                    <time className="rv-date">{r.updated}</time>,
                  ],
                }))}
              />
            </Section>
          )}
          {filters.tab === "Performance" && (
            <>
              <Section title="Evaluation coverage">{validation}</Section>
            </>
          )}
          {filters.tab === "Drift" && (
            <Section title="Drift observation">
              <DataTable
                columns={["Observation", "Status", "Required evidence"]}
                rows={[
                  "Feature distribution",
                  "Missingness",
                  "Score distribution",
                  "Delayed outcomes",
                ].map((name) => ({
                  id: name,
                  cells: [name, "Unavailable", "Approved reference cohort and observation window"],
                }))}
              />
            </Section>
          )}
        </>
      )}
      {preview && record && canReviewModel(o.person) && (
        <Preview
          title="Preview model review"
          close={() => setPreview(false)}
          complete={() => {
            if (!canReviewModel(o.person)) return;
            setPreview(false);
            o.announce(
              "Mock model review only. No model, dataset, approval or payment was changed.",
              "info",
            );
          }}
        >
          <Facts
            items={[
              ["Model ID", record.id],
              ["Member scope", record.member],
              ["Version", record.version],
              ["Production activation", "Not approved"],
            ]}
          />
        </Preview>
      )}
    </div>
  );
}
