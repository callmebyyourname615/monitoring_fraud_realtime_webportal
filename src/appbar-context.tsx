import { message, translateText, useLocale } from "./i18n/core";
import { slug } from "./demo-data";
import { Icon } from "./portal-ui";

const pageIcons: Record<string, string> = {
  Overview: "overview",
  "Realtime Monitor": "activity",
  Transactions: "file",
  Reconciliation: "refresh",
  "Reversal Monitoring": "reversal",
  "Member Bank Monitoring": "users",
  "SLA & Latency Monitoring": "clock",
  "Reports & Analytics": "file",
  Notifications: "bell",
  "Alert Delivery Monitoring": "mail",
  Alerts: "bell",
  Cases: "briefcase",
  Appeals: "shield",
  Accounts: "users",
  Relationships: "graph",
  Lists: "list",
  "Rules & policies": "sliders",
  Simulations: "play",
  Approvals: "check",
  "Member reports": "file",
  Labels: "layers",
  "User Management": "users",
  "Health & rollout": "activity",
  Access: "shield",
  Audit: "file",
  "Transaction monitor": "activity",
  WhatsApp: "whatsapp",
};

export default function AppbarContext({
  page,
  id,
  group,
  groupPage,
  parentPage,
  enabled,
  go,
}: {
  page: string;
  id: string;
  group?: { label: string; icon: string };
  groupPage?: string;
  parentPage?: string;
  enabled: boolean;
  go: (page: string) => void;
}) {
  const locale = useLocale();
  const link = (destination: string, label: string) => (
    <a
      href={`#${slug(destination)}`}
      className="inline-flex min-h-11 max-w-full items-center hover:text-ink"
      onClick={(event) => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        go(destination);
      }}
    >
      <span className="truncate">{label}</span>
    </a>
  );
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 max-[480px]:gap-2">
      <button
        type="button"
        disabled={!enabled || !parentPage}
        aria-label={message("Back to {entity}", locale, {
          entity: translateText(parentPage ?? page, locale),
        })}
        onClick={() => parentPage && go(parentPage)}
        className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-control text-sub transition-colors hover:bg-panel hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 max-[480px]:hidden"
      >
        <Icon name="left" size={21} />
      </button>
      <span className="grid size-11 shrink-0 place-items-center rounded-control border border-edge bg-panel text-focus-ring max-[480px]:size-9">
        <Icon name={pageIcons[page] ?? group?.icon ?? "overview"} size={25} />
      </span>
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex min-w-0 items-center gap-2 text-sub">
          {group && group.label !== page && (
            <li className="hidden min-w-0 items-center gap-2 min-[1100px]:flex">
              {enabled && groupPage ? (
                link(groupPage, group.label)
              ) : (
                <span className="truncate">{group.label}</span>
              )}
              <Icon name="right" size={14} />
            </li>
          )}
          <li
            className="min-w-0 text-base font-bold text-ink max-[480px]:text-label"
            aria-current={!id ? "page" : undefined}
          >
            {id && enabled ? link(page, page) : <span className="block truncate">{page}</span>}
          </li>
          {id && (
            <li className="hidden min-w-0 items-center gap-2 min-[800px]:flex" aria-current="page">
              <Icon name="right" size={14} />
              <span data-i18n="off" className="truncate">
                {id}
              </span>
            </li>
          )}
        </ol>
      </nav>
    </div>
  );
}
