import { useEffect, useState, type Dispatch, type SetStateAction, type ReactNode } from "react";
import BankLogo, { liveBanks } from "./bank-logo";
import { message, translateText, useLocale } from "./i18n/core";
import type { Ops } from "./operations";
import { Button, DataTable, Facts, Icon, field, lak } from "./portal-ui";
import {
  ReviewHeader as Header,
  ReviewSection as Section,
  ReviewStats as Stats,
  ReviewTabs as Tabs,
  ReviewSearch as Search,
  ReviewEmpty as Empty,
  ReviewPreview as Preview,
  useReviewNavigation,
} from "./review-ui";
import {
  canOperateDelivery,
  deliveryAgeSeconds,
  deliveryDate,
  deliveryDecision,
  deliveryDestination,
  deliveryDestinations,
  deliveryInPeriod,
  deliveryNeedsAttention,
  deliveryPreviewAllowed,
  deliverySnapshot,
  deliveryStatuses,
  deliverySummary,
  deliveryTime,
  initialDeliveryFilters,
  scopedDeliveryJobs,
  type DeliveryAccess,
  type DeliveryCommand,
  type DeliveryFilters,
  type DeliveryJob,
  type DeliveryStatus,
} from "./delivery-data";
import "./alert-delivery.css";

const bankName = (bank: string) => liveBanks[bank]?.name ?? bank;
const statusStyles: Record<DeliveryStatus, { tone: string; icon: string }> = {
  Queued: { tone: "neutral", icon: "clock" },
  Processing: { tone: "primary", icon: "activity" },
  "Retry scheduled": { tone: "warning", icon: "refresh" },
  Unknown: { tone: "warning", icon: "info" },
  "Dead letter": { tone: "error", icon: "ban" },
  "Provider accepted": { tone: "primary", icon: "check" },
  "Delivery confirmed": { tone: "success", icon: "check" },
  "Partial delivery": { tone: "warning", icon: "eye" },
};
function DeliveryState({ value }: { value: DeliveryStatus }) {
  const style = statusStyles[value];
  return (
    <span className={`dl-state dl-tone-${style.tone}`}>
      <Icon name={style.icon} size={15} />
      <span>{value}</span>
    </span>
  );
}
function Bank({ bank }: { bank: string }) {
  return (
    <span className="dl-bank">
      <span aria-hidden="true">
        <BankLogo bank={bank} />
      </span>
      {bankName(bank)}
    </span>
  );
}
function Stamp({ value }: { value: string }) {
  return (
    <time dateTime={value}>
      <span>{deliveryTime(value)}</span>
      <span className="dl-date">{deliveryDate(value)}</span>
    </time>
  );
}
function Age({ seconds }: { seconds: number | null }) {
  return seconds === null ? (
    <span>—</span>
  ) : seconds < 60 ? (
    <span>{seconds} s</span>
  ) : (
    <span>{Math.floor(seconds / 60)} min</span>
  );
}
function Timeline({ job }: { job: DeliveryJob }) {
  const decision = deliveryDecision(job);
  const events = [
    { time: decision.recordedAt, title: "Decision recorded", detail: decision.id, tone: "primary" },
    { time: job.created, title: "Outbox job recorded", detail: job.id, tone: "primary" },
    ...job.attempts.flatMap((attempt) => [
      {
        time: attempt.started,
        title: "Delivery attempt started",
        detail: message("Attempt {number}", undefined, { number: attempt.number }),
        tone: "neutral",
      },
      ...(attempt.finished
        ? [
            {
              time: attempt.finished,
              title: attempt.result,
              detail: attempt.error ?? attempt.providerId ?? "—",
              tone: attempt.result === "Provider accepted" ? "primary" : "warning",
            },
          ]
        : []),
    ]),
    ...(job.receipt
      ? [
          {
            time: job.receipt.observedAt,
            title: job.status,
            detail: message("{delivered} of {expected} mock recipients confirmed", undefined, {
              delivered: job.receipt.delivered,
              expected: job.receipt.expected,
            }),
            tone: job.status === "Delivery confirmed" ? "success" : "warning",
          },
        ]
      : []),
    ...(["Retry scheduled", "Unknown", "Dead letter"].includes(job.status)
      ? [
          {
            time: job.updated,
            title: job.status,
            detail: job.nextAttempt
              ? message("Next attempt at {time}", undefined, {
                  time: deliveryTime(job.nextAttempt),
                })
              : (job.error ?? "—"),
            tone: job.status === "Dead letter" ? "error" : "warning",
          },
        ]
      : []),
  ];
  return (
    <ol className="dl-timeline">
      {events.map((event, index) => (
        <li key={`${event.time}-${index}`}>
          <span className={`dl-timeline-dot dl-tone-${event.tone}`}>
            <Icon name={event.tone === "success" ? "check" : "clock"} size={14} />
          </span>
          <div>
            <strong>{event.title}</strong>
            <p>{event.detail}</p>
          </div>
          <Stamp value={event.time} />
        </li>
      ))}
    </ol>
  );
}
function DeliveryDetail({
  o,
  job,
  access,
  preview,
}: {
  o: Ops;
  job: DeliveryJob;
  access: DeliveryAccess;
  preview: (kind: DeliveryCommand) => void;
}) {
  const decision = deliveryDecision(job),
    destination = deliveryDestination(job);
  const canRetry = deliveryPreviewAllowed(job, access, "retry"),
    canCheck = deliveryPreviewAllowed(job, access, "check");
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Alert Delivery Monitoring")}>
        <Icon name="left" size={15} />
        Back to deliveries
      </Button>
      <Header
        title="Delivery Detail"
        action={
          <div className="rv-actions">
            {canRetry && (
              <Button primary onClick={() => preview("retry")}>
                <Icon name="refresh" size={16} />
                Retry delivery preview
              </Button>
            )}
            {canCheck && (
              <Button onClick={() => preview("check")}>
                <Icon name="search" size={16} />
                Check outcome preview
              </Button>
            )}
          </div>
        }
      />
      <div className="dl-detail-context">
        <strong>{job.id}</strong>
        <DeliveryState value={job.status} />
        <span className="dl-chip">{decision.mode}</span>
        <span>{o.core?.active ? "Production" : "Sandbox"}</span>
      </div>
      <div className="dl-detail-grid">
        <div className="dl-stack">
          <Section title="Delivery status">
            <div className="rv-body">
              <div className="dl-destination-heading">
                <Bank bank={decision.bank} />
                <span>
                  <strong>{destination.name}</strong>
                  <span data-i18n="off">{destination.address}</span>
                </span>
              </div>
              <Facts
                items={[
                  ["Transport", "Local mock receiver"],
                  ["Latest observation", <Stamp value={job.updated} />],
                  ["Provider message ID", job.providerId ?? "Not recorded"],
                  [
                    "Delivery receipts",
                    job.receipt
                      ? message("{delivered} of {expected} mock recipients confirmed", undefined, {
                          delivered: job.receipt.delivered,
                          expected: job.receipt.expected,
                        })
                      : "No delivery receipt",
                  ],
                  ...(job.nextAttempt
                    ? [["Next attempt", <Stamp value={job.nextAttempt} />] as [string, ReactNode]]
                    : []),
                ]}
              />
              {job.error && (
                <p
                  className={`dl-observation dl-tone-${job.status === "Dead letter" ? "error" : "warning"}`}
                >
                  <Icon name="info" size={17} />
                  {job.error}
                </p>
              )}
            </div>
          </Section>
          <Section title="Delivery timeline">
            <Timeline job={job} />
          </Section>
          <Section title="Delivery attempts">
            <DataTable
              caption="Delivery attempt history"
              compactAt="standard"
              columns={[
                { label: "Attempt", width: 10 },
                { label: "Started · ICT", width: 26 },
                { label: "Attempt result", width: 26 },
                { label: "Response evidence", width: 38 },
              ]}
              empty="No delivery attempts recorded"
              rows={job.attempts.map((attempt) => ({
                id: `${job.id}-${attempt.number}`,
                cells: [
                  attempt.number,
                  <Stamp value={attempt.started} />,
                  <span>{attempt.result}</span>,
                  <div className="dl-attempt-evidence">
                    <span>
                      {attempt.error ?? attempt.providerId ?? "Awaiting receiver response"}
                    </span>
                    {attempt.finished && (
                      <span className="dl-date">{deliveryTime(attempt.finished)}</span>
                    )}
                  </div>,
                ],
              }))}
            />
          </Section>
          <Section title="Message preview">
            <div className="rv-body">
              <div className="dl-message">
                <header>
                  <Icon name="mail" size={18} />
                  <strong>Candidate risk alert</strong>
                </header>
                <Facts
                  items={[
                    ["Alert ID", decision.alertId ?? "—"],
                    ["Masked reference", decision.reference],
                    ["Member bank", bankName(decision.bank)],
                    ["Candidate score", `${decision.candidate} / 100`],
                    ["Rule version", decision.ruleVersion],
                    ["Decision time", <Stamp value={decision.recordedAt} />],
                  ]}
                />
                <ul>
                  {decision.reasons.map((reason) => (
                    <li key={reason.rule}>{reason.label}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Section>
        </div>
        <div className="dl-stack">
          <Section title="Decision evidence">
            <div className="rv-body">
              <div className="dl-score">
                <strong>
                  {decision.candidate}
                  <small>/ 100</small>
                </strong>
                <span>
                  <Icon name="check" size={15} />
                  Complete
                </span>
              </div>
              <Facts
                items={[
                  ["Score source", decision.source],
                  ["Score enforcement", decision.enforcement],
                  ["Transaction ID", decision.transactionId],
                  ["Masked reference", decision.reference],
                  ["Requested value", lak(decision.amount)],
                  ["Gateway action", decision.gateway],
                  ["Payment route", decision.route],
                  ["Core outcome", decision.outcome],
                  ["Rule version", decision.ruleVersion],
                ]}
              />
              <ul className="dl-reasons">
                {decision.reasons.map((reason) => (
                  <li key={reason.rule}>
                    <span>
                      <strong>{reason.rule}</strong>
                      {reason.label}
                    </span>
                    <b>+{reason.points}</b>
                  </li>
                ))}
              </ul>
            </div>
          </Section>
          <Section title="Delivery trace">
            <div className="rv-body">
              <Facts
                items={[
                  ["Decision ID", decision.id],
                  ["Alert ID", decision.alertId ?? "—"],
                  ["Outbox ID", job.id],
                  ["Commit reference", job.commit],
                  ["Deduplication reference", job.deduplication],
                  ["Destination ID", destination.id],
                  ["Channel", "WhatsApp"],
                  ["Environment", o.core?.active ? "Production" : "Sandbox"],
                  ["Worker", job.worker ?? "Unassigned"],
                  ["Attempts / Limit", `${job.attempts.length} / ${job.maxAttempts}`],
                  ...(job.leaseUntil
                    ? [
                        ["Worker lease until", <Stamp value={job.leaseUntil} />] as [
                          string,
                          ReactNode,
                        ],
                      ]
                    : []),
                  ["Created", <Stamp value={job.created} />],
                ]}
              />
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

export default function AlertDelivery({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: DeliveryFilters;
  setFilters: Dispatch<SetStateAction<DeliveryFilters>>;
}) {
  const locale = useLocale();
  const { root, reference } = useReviewNavigation(o, "[data-delivery-list-title]");
  const access = { actorId: o.person.id, bank: o.scope };
  const liveCore = Boolean(o.core?.active);
  const permitted = liveCore
    ? (o.core?.deliveries ?? []).filter(
        (item) =>
          o.scope === "All permitted members" || deliveryDecision(item).bank === o.scope,
      )
    : scopedDeliveryJobs(access);
  const bank = o.scope === "All permitted members" ? filters.bank : o.scope;
  const scoped = permitted.filter(
    (job) =>
      (bank === "All permitted members" || deliveryDecision(job).bank === bank) &&
      (liveCore
        ? filters.period !== "Last 15 minutes" || Date.now() - Date.parse(job.created) <= 900_000
        : deliveryInPeriod(job, filters.period)),
  );
  const summary = deliverySummary(scoped);
  const liveAgeSec = (job: DeliveryJob) =>
    liveCore
      ? Math.max(0, Math.floor((Date.now() - Date.parse(job.created)) / 1000))
      : deliveryAgeSeconds(job);
  const oldestPendingSec = (() => {
    if (!liveCore) return summary.oldest;
    const out = scoped.filter((item) =>
      ["Queued", "Processing", "Retry scheduled"].includes(item.status),
    );
    return out.length ? Math.max(...out.map(liveAgeSec)) : null;
  })();
  const snapshotStamp = liveCore ? new Date().toISOString() : deliverySnapshot;
  const destinations = liveCore
    ? [...new Map(scoped.map((job) => [job.destinationId, deliveryDestination(job)])).values()]
    : deliveryDestinations.filter((destination) =>
        scoped.some((job) => job.destinationId === destination.id),
      );
  const selectedDestination = destinations.some(
    (destination) => destination.id === filters.destination,
  )
    ? filters.destination
    : "All destinations";
  const query = o.search.trim().toLowerCase();
  const matches = scoped
    .filter((job) => {
      const decision = deliveryDecision(job),
        destination = deliveryDestination(job);
      return (
        (filters.status === "All statuses" || job.status === filters.status) &&
        (selectedDestination === "All destinations" || destination.id === selectedDestination) &&
        (filters.tab === "All deliveries" ||
          (filters.tab === "Needs attention"
            ? deliveryNeedsAttention(job)
            : filters.tab === "Completed deliveries"
              ? job.status === "Delivery confirmed"
              : !deliveryNeedsAttention(job) && job.status !== "Delivery confirmed")) &&
        [
          job.id,
          decision.alertId ?? "",
          decision.transactionId,
          decision.reference,
          decision.id,
          decision.ruleVersion,
          job.providerId ?? "",
          destination.name,
          bankName(decision.bank),
          job.status,
        ].some(
          (text) =>
            text.toLowerCase().includes(query) ||
            translateText(text, locale).toLowerCase().includes(query),
        )
      );
    })
    .sort((a, b) =>
      filters.sort === "oldest"
        ? a.created.localeCompare(b.created) || a.id.localeCompare(b.id)
        : filters.sort === "attention"
          ? Number(deliveryNeedsAttention(b)) - Number(deliveryNeedsAttention(a)) ||
            a.created.localeCompare(b.created)
          : b.created.localeCompare(a.created) || a.id.localeCompare(b.id),
    );
  const record = permitted.find((job) => job.id === o.id);
  const [preview, setPreview] = useState<DeliveryCommand | null>(null);
  useEffect(() => setPreview(null), [o.id, o.person.id, o.scope]);
  const update = (key: keyof DeliveryFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  return (
    <div ref={root} className="rv-page dl-page">
      {o.id ? (
        record ? (
          <DeliveryDetail o={o} job={record} access={access} preview={setPreview} />
        ) : (
          <Empty
            title="Record unavailable in this scope"
            back={() => o.go("Alert Delivery Monitoring")}
          />
        )
      ) : (
        <>
          <header className="rv-header" data-portal-reveal>
            <div>
              <h1 tabIndex={-1} data-delivery-list-title>
                Alert Delivery Monitoring
              </h1>
            </div>
            <Button
              onClick={() => {
                if (liveCore && o.core) {
                  o.core.refresh();
                  o.announce("Delivery list refreshed.", "success");
                  return;
                }
                o.announce(
                  "Delivery snapshot preview refreshed. No provider request was sent.",
                  "info",
                );
              }}
            >
              <Icon name="refresh" size={16} />
              Refresh snapshot
            </Button>
          </header>
          <Stats
            items={[
              { label: "Pending jobs", value: summary.outstanding },
              { label: "Retry scheduled", value: summary.retries },
              { label: "Unknown", value: summary.unknown },
              { label: "Dead letter", value: summary.dead },
            ]}
          />
          <Section title="Delivery queue" action={<span className="dl-chip">Alert Only</span>}>
            <Tabs
              label="Delivery queue filters"
              values={["All deliveries", "In progress", "Needs attention", "Completed deliveries"]}
              value={filters.tab}
              onChange={(value) => update("tab", value)}
            />
            <div className="dl-filters">
              <Search
                o={o}
                label="Search deliveries"
                placeholder="Delivery, alert or masked reference"
              />
              <label className="rv-field">
                <span>Member bank</span>
                <select
                  className={field}
                  aria-label="Member bank"
                  value={bank}
                  disabled={o.scope !== "All permitted members"}
                  onChange={(event) => update("bank", event.target.value)}
                >
                  <option value="All permitted members">All permitted members</option>
                  {Object.entries(liveBanks)
                    .filter(([id]) => permitted.some((job) => deliveryDecision(job).bank === id))
                    .map(([id, info]) => (
                      <option key={id} value={id}>
                        {info.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Delivery status</span>
                <select
                  className={field}
                  aria-label="Delivery status"
                  value={filters.status}
                  onChange={(event) => update("status", event.target.value)}
                >
                  <option value="All statuses">All statuses</option>
                  {deliveryStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Destination</span>
                <select
                  className={field}
                  aria-label="Destination"
                  value={selectedDestination}
                  onChange={(event) => update("destination", event.target.value)}
                >
                  <option value="All destinations">All destinations</option>
                  {destinations.map((destination) => (
                    <option key={destination.id} value={destination.id}>
                      {destination.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="dl-results">
              <div className="dl-counts">
                <span role="status">
                  {message("{jobs} deliveries · {alerts} alerts", locale, {
                    jobs: matches.length,
                    alerts: new Set(matches.map((job) => deliveryDecision(job).alertId)).size,
                  })}
                </span>
                <span>
                  Oldest pending <Age seconds={oldestPendingSec} />
                </span>
                <time dateTime={snapshotStamp}>
                  {deliveryDate(snapshotStamp)} · {deliveryTime(snapshotStamp)}
                </time>
              </div>
              <div className="dl-result-actions">
                <label className="rv-field">
                  <span>Created period</span>
                  <select
                    className={field}
                    aria-label="Created period"
                    value={filters.period}
                    onChange={(event) => update("period", event.target.value)}
                  >
                    {["All time", "Last 15 minutes"].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="rv-field">
                  <span>Sort deliveries</span>
                  <select
                    className={field}
                    aria-label="Sort deliveries"
                    value={filters.sort}
                    onChange={(event) => update("sort", event.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="attention">Attention first</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    setFilters(initialDeliveryFilters);
                    o.setSearch("");
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </div>
            <DataTable
              compactAt="wide"
              caption="Alert delivery queue"
              columns={[
                { label: "Delivery / Transaction", width: 18 },
                { label: "Created · ICT", width: 13 },
                { label: "Member bank", width: 12 },
                { label: "Destination", width: 18 },
                { label: "Delivery status", width: 18 },
                { label: "Attempts", width: 8 },
                { label: "Age / Next attempt", width: 13 },
              ]}
              rows={matches.map((job) => {
                const decision = deliveryDecision(job);
                return {
                  id: job.id,
                  cells: [
                    <div className="dl-reference">
                      {reference(job.id)}
                      <span className="dl-date" data-i18n="off">
                        {decision.reference}
                      </span>
                    </div>,
                    <Stamp value={job.created} />,
                    <Bank bank={decision.bank} />,
                    <span className="dl-destination-name">{deliveryDestination(job).name}</span>,
                    <DeliveryState value={job.status} />,
                    <span className="dl-numeric">
                      {job.attempts.length} / {job.maxAttempts}
                    </span>,
                    <div className="dl-age">
                      {job.status !== "Delivery confirmed" && job.status !== "Dead letter" ? (
                        <Age seconds={liveAgeSec(job)} />
                      ) : (
                        "—"
                      )}
                      {job.nextAttempt && (
                        <span className="dl-date">{deliveryTime(job.nextAttempt)}</span>
                      )}
                    </div>,
                  ],
                };
              })}
            />
          </Section>
        </>
      )}
      {preview &&
        record &&
        canOperateDelivery(o.person.id) &&
        deliveryPreviewAllowed(record, access, preview) && (
          <Preview
            title={preview === "retry" ? "Retry delivery preview" : "Check outcome preview"}
            close={() => setPreview(null)}
            complete={() => {
              if (!deliveryPreviewAllowed(record, access, preview)) return;
              setPreview(null);
              o.announce(
                preview === "retry"
                  ? "Delivery retry previewed. No message was sent or payment changed."
                  : "Outcome check previewed. No provider request was sent.",
                "info",
              );
            }}
          >
            <Facts
              items={[
                ["Outbox ID", record.id],
                ["Destination", deliveryDestination(record).name],
                ["Delivery status", <DeliveryState value={record.status} />],
                ["Financial action", "None"],
                ["Command scope", "Notification delivery only"],
                [
                  "Review requirement",
                  preview === "retry" && record.status === "Dead letter"
                    ? "Destination review required"
                    : "Inspect the latest delivery evidence",
                ],
              ]}
            />
          </Preview>
        )}
    </div>
  );
}
