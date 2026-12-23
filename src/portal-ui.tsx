import {
  Activity,
  ArrowRight,
  Ban,
  Banknote,
  Bell,
  BriefcaseBusiness,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleMinus,
  Clock,
  Copy,
  Eye,
  FileText,
  Globe,
  Info,
  Layers,
  LayoutDashboard,
  List,
  LogOut,
  Mail,
  MailOpen,
  Maximize,
  Minimize,
  Network,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Users,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { animateIn, gsap, motion, useGSAP } from "./animation";

// Keep semantic names stable across pages while sharing one Lucide icon family.
const icons: Record<string, LucideIcon> = {
  expand: Maximize,
  compress: Minimize,
  shield: ShieldCheck,
  activity: Activity,
  overview: LayoutDashboard,
  briefcase: BriefcaseBusiness,
  graph: Network,
  file: FileText,
  layers: Layers,
  settings: Settings,
  search: Search,
  bell: Bell,
  globe: Globe,
  down: ChevronDown,
  right: ChevronRight,
  left: ChevronLeft,
  arrow: ArrowRight,
  play: Play,
  stop: Square,
  pause: Pause,
  clock: Clock,
  check: CircleCheck,
  eye: Eye,
  ban: Ban,
  info: Info,
  close: X,
  sliders: SlidersHorizontal,
  list: List,
  copy: Copy,
  refresh: RefreshCw,
  users: Users,
  money: Banknote,
  minus: CircleMinus,
  logout: LogOut,
  mail: Mail,
  "mail-open": MailOpen,
  reversal: Undo2,
};

export function Icon({
  name,
  size = 18,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  if (name === "whatsapp")
    return (
      <img
        src="/icons/whatsapp.svg"
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      />
    );
  const Glyph = icons[name] ?? Info;
  return (
    <Glyph
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      size={size}
      strokeWidth={1.65}
    />
  );
}
export const field =
  "min-h-11 w-full min-w-0 rounded-field border border-line bg-panel px-3 text-label text-ink placeholder:text-sub hover:border-sub";
export const linkStyle =
  "inline-flex min-h-11 items-center gap-2 text-focus-ring font-bold hover:underline";
export function Button({
  primary,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[var(--layout-button-height)] max-[800px]:min-h-11 items-center justify-center gap-2 rounded-control border px-3.5 text-label font-bold disabled:cursor-not-allowed disabled:opacity-45 ${primary ? "border-blue bg-blue text-ink shadow-[var(--shadow-button)] hover:border-blue-hover hover:bg-blue-hover" : "border-line bg-panel hover:border-sub"} ${className}`}
      {...props}
    />
  );
}
export function Badge({ value }: { value: string }) {
  const key = value.toUpperCase();
  const type =
    key === "ALLOW" || key === "SUCCESS" || key === "VERIFIED"
      ? ["check", "text-allow bg-allow/10"]
      : key === "MONITOR" || key === "PENDING"
        ? ["eye", "text-monitor bg-monitor/10"]
        : key === "BLOCK" || key === "FAILED"
          ? ["ban", "text-block bg-block/10"]
          : key.startsWith("WOULD")
            ? ["eye", "text-focus-ring border-dashed border-focus-ring/60"]
            : ["info", "text-sub bg-line/45"];
  const label: Record<string, string> = {
    ALLOW: "Allow",
    MONITOR: "Monitor",
    BLOCK: "Block",
    UNKNOWN: "Unknown",
  };
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-[var(--radius-tag)] border border-transparent px-2 py-0.5 text-xs font-bold ${type[1]}`}
    >
      <Icon name={type[0]} size={14} />
      {label[key] ?? value}
    </span>
  );
}
export function Panel({
  title,
  children,
  right,
}: {
  title?: string;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <section data-portal-reveal className="min-w-0 rounded-panel border border-edge bg-panel">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h2 className="text-section font-bold">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}
export function PageTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div
      data-portal-reveal
      className="flex items-end justify-between gap-4 max-[1150px]:flex-col max-[1150px]:items-start"
    >
      <div className="min-w-0">
        <h1 className="text-title font-black leading-tight tracking-tight">{title}</h1>
      </div>
      {action}
    </div>
  );
}
export function Metrics({
  items,
}: {
  items: {
    label: string;
    value: string | number;
    icon?: string;
    tone?: string;
    note?: string;
    action?: () => void;
  }[];
}) {
  return (
    <div
      data-portal-reveal
      className="grid grid-cols-4 gap-[var(--layout-grid-gap)] max-[1050px]:grid-cols-2 max-[480px]:gap-2 max-[365px]:grid-cols-1"
    >
      {items.map((item) => {
        const inner = (
          <>
            <span className="flex items-center justify-between gap-2 text-label text-sub">
              <span>{item.label}</span>
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-[var(--radius-tag)] max-[480px]:hidden ${item.tone ?? "bg-focus-ring/10 text-focus-ring"}`}
              >
                <Icon name={item.icon ?? "activity"} size={17} />
              </span>
            </span>
            <span className="mt-1 block text-title leading-tight font-black tracking-tight">
              {item.value}
            </span>
          </>
        );
        const cls =
          "min-w-0 rounded-panel border border-edge bg-panel px-4 py-3 text-left max-[480px]:px-3";
        return item.action ? (
          <button
            key={item.label}
            className={`${cls} hover:border-focus-ring`}
            onClick={item.action}
          >
            {inner}
          </button>
        ) : (
          <div key={item.label} className={cls}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
export function Tabs({
  values,
  value,
  onChange,
}: {
  values: string[];
  value: string;
  onChange: (x: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} role="group" aria-label="View filters" className="flex flex-wrap gap-1.5">
      {values.map((x, i) => (
        <button
          key={x}
          aria-pressed={x === value}
          onClick={() => onChange(x)}
          onKeyDown={(e) => {
            const ix =
              e.key === "ArrowRight"
                ? (i + 1) % values.length
                : e.key === "ArrowLeft"
                  ? (i + values.length - 1) % values.length
                  : e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? values.length - 1
                      : -1;
            if (ix >= 0) {
              e.preventDefault();
              onChange(values[ix]);
              ref.current?.querySelectorAll("button")[ix]?.focus();
            }
          }}
          className={`min-h-11 rounded-control border px-3 text-label font-bold ${x === value ? "border-focus-ring/30 bg-focus-ring/12 text-focus-ring" : "border-transparent text-sub hover:bg-line/50 hover:text-ink"}`}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
export function DataTable({
  columns,
  rows,
  empty = "No matching records.",
  compactAt = "standard",
  caption,
}: {
  columns: (
    | string
    | {
        label: string;
        right?: boolean;
        width?: number;
        sort?: { direction: "ascending" | "descending" | "none"; onClick: () => void };
      }
  )[];
  rows: { id: string; cells: ReactNode[] }[];
  empty?: string;
  compactAt?: "standard" | "wide";
  caption?: string;
}) {
  if (!rows.length)
    return (
      <div className="px-5 py-10 text-center text-label text-sub">
        <Icon name="search" className="mx-auto mb-2" size={22} />
        {empty}
      </div>
    );
  const desktop = compactAt === "wide" ? "min-[1250px]:table" : "min-[991px]:table";
  const mobile = compactAt === "wide" ? "min-[1250px]:hidden" : "min-[991px]:hidden";
  return (
    <>
      <table className={`hidden w-full table-fixed text-label ${desktop}`}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="border-y border-line bg-shell/30 text-sub">
          <tr>
            {columns.map((x, i) => (
              <th
                scope="col"
                key={i}
                style={typeof x !== "string" && x.width ? { width: `${x.width}%` } : undefined}
                aria-sort={typeof x !== "string" ? x.sort?.direction : undefined}
                className={`px-3 ${typeof x !== "string" && x.sort ? "py-0" : "py-2.5"} font-bold first:pl-5 last:pr-5 ${typeof x !== "string" && x.right ? "text-right" : "text-left"}`}
              >
                {typeof x !== "string" && x.sort ? (
                  <button
                    type="button"
                    onClick={x.sort.onClick}
                    className={`inline-flex min-h-11 max-w-full items-center gap-1.5 ${x.right ? "justify-end text-right" : "text-left"}`}
                  >
                    {x.label}
                    <Icon
                      name="down"
                      size={12}
                      className={x.sort.direction === "ascending" ? "rotate-180" : ""}
                    />
                  </button>
                ) : typeof x === "string" ? (
                  x
                ) : (
                  x.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line/70 last:border-0 hover:bg-line/20">
              {row.cells.map((c, i) => (
                <td
                  key={i}
                  className={`break-words px-3 py-1.5 first:pl-5 last:pr-5 ${typeof columns[i] !== "string" && (columns[i] as { right?: boolean }).right ? "text-right" : ""}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className={`divide-y divide-line ${mobile}`}>
        {rows.map((row) => (
          <li
            key={row.id}
            className="grid grid-cols-2 items-start gap-x-3 gap-y-2 px-4 py-3 max-[365px]:px-3"
          >
            {row.cells.map((c, i) => (
              <div className="min-w-0 break-words" key={i}>
                {i !== 0 && (
                  <span className="block text-label text-sub">
                    {typeof columns[i] === "string"
                      ? columns[i]
                      : (columns[i] as { label: string }).label}
                  </span>
                )}
                {c}
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}
export function Dialog({
  title,
  children,
  close,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(
        motion.media.motion,
        () => {
          if (ref.current) animateIn(ref.current, "dialog");
        },
        ref,
      );
      return () => media.revert();
    },
    { scope: ref },
  );
  useEffect(() => {
    const node = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    node?.showModal();
    return () => {
      node?.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      aria-busy={busy || undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100vw-32px))] overflow-y-auto rounded-[var(--radius-shell)] border border-line bg-panel p-[var(--space-6)] text-ink shadow-[var(--shadow-shell)] backdrop:bg-black/90"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id={id} className="text-section font-black">
          {title}
        </h2>
        <Button aria-label="Close dialog" disabled={busy} onClick={close}>
          <Icon name="close" />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 text-label text-sub">
      <span className="mb-1 block">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-2">
      {items.map(([key, value]) => (
        <div
          className="flex flex-wrap justify-between gap-x-4 border-b border-line/80 py-2 last:border-0"
          key={key}
        >
          <dt className="text-sub">{key}</dt>
          <dd className="max-w-full min-w-0 break-words text-left font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export const fmt = (n: number) => n.toLocaleString("en-US");
export const lak = (n: number) => `${fmt(n)} LAK`;
