import { type Dispatch, type SetStateAction } from "react";
import { canSee, groups } from "./demo-data";
import BankLogo, { liveBanks } from "./bank-logo";
import { message, translateText, useLocale } from "./i18n/core";
import type { Ops } from "./operations";
import { Button, DataTable, Facts, Icon, field } from "./portal-ui";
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
  canReadNotification,
  inNotificationPeriod,
  initialNotificationFilters,
  notificationAllBanks,
  notificationDate,
  notificationRank,
  notificationTime,
  scopedNotifications,
  type NotificationAccess,
  type NotificationFilters,
  type PortalNotification,
} from "./notification-data";
import "./notifications.css";
const categoryIcon = (category: string) =>
  category === "Fraud" ? "shield" : category === "Reversal" ? "reversal" : "activity";
const bankName = (bank: string) => liveBanks[bank]?.name ?? bank;
function Banks({ banks }: { banks: string[] }) {
  return banks.length ? (
    <span className="nt-banks">
      {banks.map((bank, index) => (
        <span className="nt-bank-pair" key={bank}>
          {index > 0 && <Icon name="arrow" size={13} />}
          <span className="nt-bank">
            <span className="nt-bank-logo" aria-hidden="true">
              <BankLogo bank={bank} />
            </span>
            <span>{bankName(bank)}</span>
          </span>
        </span>
      ))}
    </span>
  ) : (
    <span>Shared infrastructure</span>
  );
}
function Priority({ priority }: { priority: string }) {
  return (
    <span
      className={`nt-priority nt-tone-${priority === "High" ? "error" : priority === "Medium" ? "warning" : "neutral"}`}
    >
      <span aria-hidden="true" />
      {priority}
    </span>
  );
}
function Reading({ read }: { read: boolean }) {
  return (
    <span className={`nt-reading${read ? " nt-reading-read" : ""}`}>
      <Icon name={read ? "mail-open" : "mail"} size={15} />
      <span>{read ? "Read" : "Unread"}</span>
    </span>
  );
}
function Detail({
  record,
  o,
  access,
}: {
  record: PortalNotification;
  o: Ops;
  access: NotificationAccess;
}) {
  const read = o.notificationRead.includes(record.id);
  const related = record.related.filter((link) => access.pages.includes(link.page));
  return (
    <>
      <Button className="w-fit" onClick={() => o.go("Notifications")}>
        <Icon name="left" size={15} />
        Back to notifications
      </Button>
      <Header
        title={record.title}
        action={
          <Button onClick={() => o.onNotificationReadChange([record.id], !read)}>
            <Icon name={read ? "mail" : "mail-open"} size={16} />
            {read ? "Mark as unread" : "Mark as read"}
          </Button>
        }
      />
      <div className="nt-detail-context">
        <span>{record.id}</span>
        <span className="nt-category">
          <Icon name={categoryIcon(record.category)} size={15} />
          {record.category}
        </span>
        <Priority priority={record.priority} />
        <Reading read={read} />
      </div>
      <div className="nt-detail-grid">
        <div className="nt-stack">
          <Section title="Notification event">
            <div className="rv-body nt-event">
              <Banks banks={record.banks} />
              <p>{record.body}</p>
            </div>
          </Section>
          <Section title="Related records">
            <ul className="nt-related">
              {related.map((link) => (
                <li key={`${link.page}-${link.id}`}>
                  <span className="nt-related-icon">
                    <Icon
                      name={
                        link.page === "Alerts"
                          ? "shield"
                          : link.page === "Reversal Monitoring"
                            ? "reversal"
                            : link.page === "Transactions"
                              ? "file"
                              : "activity"
                      }
                      size={18}
                    />
                  </span>
                  <div>
                    <span>{link.page}</span>
                    <strong>{link.id}</strong>
                  </div>
                  <Button
                    aria-label={message("Open {page} record {id}", undefined, {
                      page: translateText(link.page),
                      id: link.id,
                    })}
                    onClick={() => {
                      o.setSearch("");
                      o.go(link.page, link.id);
                    }}
                  >
                    {link.label}
                    <Icon name="arrow" size={14} />
                  </Button>
                </li>
              ))}
            </ul>
          </Section>
        </div>
        <Section title="Notification information">
          <div className="rv-body">
            <Facts
              items={[
                ["Notification ID", record.id],
                ["Category", record.category],
                ["Priority", record.priority],
                ["Received date", notificationDate(record.received)],
                ["Received · ICT", notificationTime(record.received)],
                ["Reading status", <Reading read={read} />],
                ["Source reference", record.source],
                ["Channel", "Portal inbox"],
                ["Visibility", record.internal ? "Internal" : "Member scoped"],
              ]}
            />
          </div>
        </Section>
      </div>
    </>
  );
}
export default function Notifications({
  o,
  filters,
  setFilters,
}: {
  o: Ops;
  filters: NotificationFilters;
  setFilters: Dispatch<SetStateAction<NotificationFilters>>;
}) {
  const locale = useLocale();
  const { root, reference } = useReviewNavigation(o, "[data-notification-list-title]");
  const access: NotificationAccess = {
    bank: ["MB-03", "BA-08"].includes(o.person.id) ? "TEST_A" : o.scope,
    bankStaff: ["MB-03", "BA-08"].includes(o.person.id),
    pages: groups.flatMap((group) => group.pages).filter((page) => canSee(o.person, page)),
  };
  const coreActive = Boolean(o.core?.active);
  const permitted = coreActive ? (o.core?.notifications ?? []) : scopedNotifications(access);
  const bank = access.bankStaff ? (coreActive ? "BCEL" : "TEST_A") : filters.bank;
  const scoped = permitted.filter(
    (record) =>
      (coreActive || inNotificationPeriod(record, filters.period)) &&
      (bank === notificationAllBanks ||
        (bank === "Shared infrastructure" ? !record.banks.length : record.banks.includes(bank))),
  );
  const read = new Set(o.notificationRead),
    query = o.search.trim().toLowerCase();
  const matches = scoped
    .filter(
      (record) =>
        (filters.category === "All categories" || record.category === filters.category) &&
        (filters.priority === "All priorities" || record.priority === filters.priority) &&
        (filters.reading === "All notifications" ||
          (filters.reading === "Read" ? read.has(record.id) : !read.has(record.id))) &&
        [
          record.id,
          record.title,
          record.category,
          record.priority,
          record.source,
          ...record.banks.map(bankName),
        ].some(
          (text) =>
            text.toLowerCase().includes(query) ||
            translateText(text, locale).toLowerCase().includes(query),
        ),
    )
    .sort((a, b) => {
      const newest = b.received.localeCompare(a.received) || a.id.localeCompare(b.id);
      return filters.sort === "priority"
        ? notificationRank(a.priority) - notificationRank(b.priority) || newest
        : filters.sort === "unread"
          ? Number(read.has(a.id)) - Number(read.has(b.id)) || newest
          : filters.sort === "oldest"
            ? -newest
            : newest;
    });
  const record = permitted.find((item) => item.id === o.id && canReadNotification(item, access));
  const unreadMatches = matches.filter((item) => !read.has(item.id));
  const focusListTitle = () => {
    root.current?.closest("main")?.scrollTo(0, 0);
    root.current
      ?.querySelector<HTMLHeadingElement>("[data-notification-list-title]")
      ?.focus({ preventScroll: true });
  };
  const update = (key: keyof NotificationFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  return (
    <div ref={root} className="rv-page nt-page">
      {o.id ? (
        record ? (
          <Detail record={record} o={o} access={access} />
        ) : (
          <Empty title="Record unavailable in this scope" back={() => o.go("Notifications")} />
        )
      ) : (
        <>
          <header className="rv-header" data-portal-reveal>
            <div>
              <h1 tabIndex={-1} data-notification-list-title>
                Notification Center
              </h1>
            </div>
            <Button
              disabled={!unreadMatches.length}
              onClick={() => {
                o.onNotificationReadChange(
                  unreadMatches.map((item) => item.id),
                  true,
                );
                requestAnimationFrame(focusListTitle);
              }}
            >
              <Icon name="mail-open" size={16} />
              Mark shown as read
            </Button>
          </header>
          <Stats
            items={[
              { label: "Notifications", value: scoped.length },
              { label: "Unread", value: scoped.filter((item) => !read.has(item.id)).length },
              {
                label: "High priority",
                value: scoped.filter((item) => item.priority === "High").length,
              },
              {
                label: "Reversal notices",
                value: scoped.filter((item) => item.category === "Reversal").length,
              },
            ]}
          />
          <Section title="Notification inbox">
            <Tabs
              label="Reading filters"
              values={["All notifications", "Unread", "Read"]}
              value={filters.reading}
              onChange={(value) => update("reading", value)}
            />
            <div className="nt-filters">
              <Search
                o={o}
                label="Search notifications"
                placeholder="Notification, reference or bank"
              />
              <label className="rv-field">
                <span>Category</span>
                <select
                  aria-label="Category"
                  className={field}
                  value={filters.category}
                  onChange={(event) => update("category", event.target.value)}
                >
                  {["All categories", "Fraud", "System", "Reversal"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Priority</span>
                <select
                  aria-label="Priority"
                  className={field}
                  value={filters.priority}
                  onChange={(event) => update("priority", event.target.value)}
                >
                  {["All priorities", "High", "Medium", "Low"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="rv-field">
                <span>Member bank</span>
                <select
                  aria-label="Member bank"
                  className={field}
                  value={bank}
                  disabled={access.bankStaff}
                  onChange={(event) => update("bank", event.target.value)}
                >
                  <option value={notificationAllBanks}>All permitted members</option>
                  {Object.entries(liveBanks)
                    .filter(([id]) => permitted.some((item) => item.banks.includes(id)))
                    .map(([id, info]) => (
                      <option key={id} value={id}>
                        {info.name}
                      </option>
                    ))}
                  {permitted.some((item) => !item.banks.length) && (
                    <option>Shared infrastructure</option>
                  )}
                </select>
              </label>
            </div>
            <div className="nt-results">
              <span role="status" aria-live="polite" aria-atomic="true">
                {message("{count} notifications · {unread} unread", locale, {
                  count: matches.length,
                  unread: unreadMatches.length,
                })}
              </span>
              <div>
                <label className="rv-field">
                  <span className="sr-only">Notification period</span>
                  <select
                    aria-label="Notification period"
                    className={field}
                    value={filters.period}
                    onChange={(event) => update("period", event.target.value)}
                  >
                    {["All time", "Last 5 minutes", "Last 15 minutes"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="rv-field">
                  <span className="sr-only">Sort notifications</span>
                  <select
                    aria-label="Sort notifications"
                    className={field}
                    value={filters.sort}
                    onChange={(event) => update("sort", event.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="priority">Priority first</option>
                    <option value="unread">Unread first</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    o.setSearch("");
                    setFilters(initialNotificationFilters);
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </div>
            <DataTable
              compactAt="wide"
              caption="Scoped notification inbox"
              empty="No matching notifications"
              columns={[
                { label: "Notification", width: 34 },
                { label: "Category", width: 11 },
                { label: "Priority", width: 10 },
                { label: "Member bank", width: 20 },
                { label: "Received · ICT", width: 13 },
                { label: "Reading status", width: 12 },
              ]}
              rows={matches.map((item) => ({
                id: item.id,
                cells: [
                  <div className={`nt-record${read.has(item.id) ? " nt-record-read" : ""}`}>
                    {reference(item.id, item.title)}
                    <span className="nt-reference-id">{item.id}</span>
                  </div>,
                  <span className="nt-category">
                    <Icon name={categoryIcon(item.category)} size={15} />
                    {item.category}
                  </span>,
                  <Priority priority={item.priority} />,
                  <Banks banks={item.banks} />,
                  <time dateTime={item.received}>
                    {notificationTime(item.received)}
                    <span className="nt-date">{notificationDate(item.received)}</span>
                  </time>,
                  <div className="nt-read-control">
                    <Button
                      className="nt-toggle"
                      aria-label={message(
                        read.has(item.id)
                          ? "Mark notification {id} as unread"
                          : "Mark notification {id} as read",
                        locale,
                        { id: item.id },
                      )}
                      title={read.has(item.id) ? "Mark as unread" : "Mark as read"}
                      onClick={(event) => {
                        const button = event.currentTarget;
                        o.onNotificationReadChange([item.id], !read.has(item.id));
                        // In a filtered queue the clicked row may disappear; retain a useful focus target.
                        requestAnimationFrame(() => {
                          if (!button.isConnected) focusListTitle();
                        });
                      }}
                    >
                      <Reading read={read.has(item.id)} />
                    </Button>
                  </div>,
                ],
              }))}
            />
          </Section>
        </>
      )}
    </div>
  );
}
