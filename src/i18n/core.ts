import { useSyncExternalStore } from "react";
import { messages, type PortalMessage } from "./catalog.ts";

export type Locale = "lo" | "en";
const storageKey = "lmps.portal.locale";
type LocaleStore = { current: Locale; listeners: Set<() => void> };
const globalStore = globalThis as typeof globalThis & { __lmpsLocale?: LocaleStore };
let saved: Locale = "lo";
try {
  if (localStorage.getItem(storageKey) === "en") saved = "en";
} catch {
  /* Storage is optional. */
}
const state = (globalStore.__lmpsLocale ??= { current: saved, listeners: new Set() });
export const getLocale = () => state.current;
export const subscribeLocale = (listener: () => void) => {
  state.listeners.add(listener);
  return () => {
    state.listeners.delete(listener);
  };
};
export const useLocale = () =>
  useSyncExternalStore(subscribeLocale, getLocale, () => "lo" as Locale);

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const lowerCase = new Map(
  Object.entries(messages).map(([key, value]) => [key.toLowerCase(), value]),
);
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const slots = /\{([a-zA-Z]\w*)\}/g;
type Pattern = {
  entry: PortalMessage;
  regex: RegExp;
  names: string[];
  anchor: string;
  specificity: number;
};
const patterns: Pattern[] = [];
for (const [key, entry] of Object.entries(messages)) {
  if (!/\{[a-zA-Z]\w*\}/.test(key)) continue;
  const parts = key.split(/\{[a-zA-Z]\w*\}/g);
  const names = [...key.matchAll(slots)].map((match) => match[1]);
  const anchor = [...parts].sort((a, b) => b.length - a.length)[0].trim();
  // Do not interpret arbitrary IDs or rich ECharts labels as message templates.
  if (!/[a-zA-Z]{2}/.test(anchor)) continue;
  const regex = new RegExp(
    "^" +
      parts
        .map(
          (part, index) =>
            escapeRegex(part) +
            (index < names.length
              ? /^(?:count\d*|total|page\d*|pageCount|hours|minutes|remaining|unread)$/.test(
                  names[index],
                )
                ? "([\\d,.]+)"
                : "([\\s\\S]*?)"
              : ""),
        )
        .join("") +
      "$",
  );
  patterns.push({ entry, regex, names, anchor, specificity: parts.join("").length });
}
patterns.sort(
  (a, b) =>
    b.specificity - a.specificity ||
    Number(b.entry.lo !== b.entry.en) - Number(a.entry.lo !== a.entry.en) ||
    a.names.length - b.names.length,
);

function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(slots, (original, name: string) =>
    values[name] === undefined ? original : String(values[name]),
  );
}
/** Stable keys stay in code; both displayed language values come from locales/translations.properties. */
export function message(
  key: string,
  locale: Locale = state.current,
  values: Record<string, string | number> = {},
) {
  return interpolate(messages[key]?.[locale] ?? key, values);
}
export function setLocale(locale: Locale) {
  state.current = locale;
  try {
    localStorage.setItem(storageKey, locale);
  } catch {
    /* Keep the in-memory preference. */
  }
  installLocale();
  state.listeners.forEach((listener) => listener());
}
export function installLocale() {
  document.documentElement.lang = state.current;
  document.title = message("Portal document title");
}

export function translateText(source: string, locale: Locale = state.current, depth = 0): string {
  if (!source || !/[A-Za-z\u0e80-\u0eff]/.test(source) || depth > 12) return source;
  const trimmed = source.trim(),
    normalized = normalize(source);
  const exact =
    (Object.hasOwn(messages, normalized) ? messages[normalized] : undefined) ??
    lowerCase.get(normalized.toLowerCase());
  if (exact) return source.replace(trimmed, exact[locale]);
  const nested = (value: string) => translateText(value, locale, depth + 1);
  for (const pattern of patterns) {
    if (!normalized.includes(pattern.anchor)) continue;
    const match = normalized.match(pattern.regex);
    if (!match) continue;
    const values = Object.fromEntries(
      pattern.names.map((name, index) => [name, nested(match[index + 1])]),
    );
    return source.replace(trimmed, interpolate(pattern.entry[locale], values));
  }
  const date = normalized.match(
    /^(.*?)(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})(.*)$/,
  );
  if (date)
    return `${nested(date[1])}${message("Calendar date", locale, { day: date[2], month: nested(date[3]), year: date[4] })}${nested(date[5])}`;
  // Composite data labels are translated part by part; identities and amounts stay data.
  const parts = source.split(/(\n| · |: | — | \/ | → )/);
  if (parts.length > 1)
    return parts.map((part, index) => (index % 2 ? part : nested(part))).join("");
  return source;
}
