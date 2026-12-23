import { useId, useRef, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
import { gsap, motion, useGSAP } from "./animation";
import { Icon } from "./portal-ui";
import "./sidebar.css";

type NavGroup = { label: string; icon: string; pages: string[]; direct?: boolean };
const subscribeCompact = (listener: () => void) => {
  const media = matchMedia("(max-width: 800px)");
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};
const compactSnapshot = () => matchMedia("(max-width: 800px)").matches;

function SidebarGroup({
  group,
  active,
  expanded,
  compact,
  page,
  toggle,
  navigate,
}: {
  group: NavGroup;
  active: boolean;
  expanded: boolean;
  compact: boolean;
  page: string;
  toggle: () => void;
  navigate: (page: string) => void;
}) {
  const scope = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const previousExpanded = useRef(expanded);
  const id = useId();
  const direct = group.direct && group.pages.length === 1;

  useGSAP(
    () => {
      const opening = expanded && !previousExpanded.current;
      previousExpanded.current = expanded;
      if (!expanded && panel.current?.contains(document.activeElement)) {
        trigger.current?.focus({ preventScroll: true });
      }
      if (!opening) return;
      const media = gsap.matchMedia();
      media.add(
        motion.media.motion,
        () => {
          // Reveal all labels together in place. Layout is natural, with no sliding rows.
          gsap.fromTo(
            inner.current,
            { opacity: motion.sidebar.revealOpacity },
            {
              opacity: 1,
              duration: motion.sidebar.revealDuration,
              ease: motion.ease.standard,
            },
          );
        },
        scope,
      );
      return () => media.revert();
    },
    { scope, dependencies: [expanded], revertOnUpdate: true },
  );

  return (
    <div ref={scope} className="sidebar-section">
      <button
        ref={trigger}
        data-sidebar-trigger={group.label}
        aria-label={group.label}
        aria-current={(compact || direct) && group.pages.includes(page) ? "location" : undefined}
        title={compact ? group.label : undefined}
        aria-expanded={compact || direct ? undefined : expanded}
        aria-controls={compact || direct ? undefined : id}
        onClick={direct ? () => navigate(group.pages[0]) : toggle}
        className={`sidebar-group-trigger${active ? " sidebar-group-active" : ""}`}
      >
        <Icon name={group.icon} size={18} />
        <span className="sidebar-group-label">{group.label}</span>
        {!direct && <span className="sidebar-group-chevron">
          <Icon name="right" size={14} />
        </span>}
      </button>
      {!direct && <div
        ref={panel}
        id={id}
        hidden={!expanded}
        aria-hidden={!expanded}
        inert={!expanded}
        className="sidebar-submenu"
      >
        <div
          ref={inner}
          className="sidebar-submenu-inner"
          role="group"
          aria-label={`${group.label} pages`}
        >
          {group.pages.map((name) => (
            <button
              data-sidebar-page
              key={name}
              aria-current={page === name ? "page" : undefined}
              onClick={() => navigate(name)}
              className="sidebar-page-button"
            >
              {name === "WhatsApp" && <Icon name="whatsapp" size={18} className="mr-2" />}
              <span>{name}</span>
            </button>
          ))}
        </div>
      </div>}
    </div>
  );
}

export default function SidebarNavigation({
  groups,
  activeGroup,
  page,
  selectedGroup,
  onSelectedGroupChange,
  expandedGroups,
  onExpandedGroupsChange,
  onNavigate,
  replay,
  onOpenOperations,
}: {
  groups: NavGroup[];
  activeGroup?: string;
  page: string;
  selectedGroup: string;
  onSelectedGroupChange: (group: string) => void;
  expandedGroups: string[];
  onExpandedGroupsChange: Dispatch<SetStateAction<string[]>>;
  onNavigate: (page: string) => void;
  replay: boolean;
  onOpenOperations: () => void;
}) {
  const compact = useSyncExternalStore(subscribeCompact, compactSnapshot, () => false);
  const highlightedGroup = groups.some((group) => group.label === selectedGroup)
    ? selectedGroup
    : activeGroup;
  const toggle = (group: NavGroup) => {
    onSelectedGroupChange(group.label);
    if (compact || group.label === "Replay") {
      onNavigate(group.pages[0]);
      return;
    }
    onExpandedGroupsChange((open) =>
      open.includes(group.label)
        ? open.filter((label) => label !== group.label)
        : [...open, group.label],
    );
  };
  return (
    <nav aria-label="Workspace" className="sidebar-navigation">
      <div className="sidebar-groups">
        {groups.map((group) => (
          <SidebarGroup
            key={group.label}
            group={group}
            active={highlightedGroup === group.label}
            expanded={!compact && expandedGroups.includes(group.label)}
            compact={compact}
            page={page}
            toggle={() => toggle(group)}
            navigate={onNavigate}
          />
        ))}
      </div>
      {replay && groups.length > 0 && (
        <div className="sidebar-demo-workspace">
          <button
            className="sidebar-group-trigger"
            onClick={onOpenOperations}
            aria-label="Open Operations demo"
          >
            <Icon name="overview" size={18} />
            <span className="sidebar-group-label">Operations demo</span>
            <Icon name="right" size={14} className="sidebar-demo-chevron" />
          </button>
        </div>
      )}
    </nav>
  );
}
