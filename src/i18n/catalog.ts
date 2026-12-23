/** Runtime bridge. Edit both languages in locales/translations.properties. */
import translations from "./locales/translations.properties?raw";
import { parseBilingualText } from "./properties.ts";

export type PortalMessage = { en: string; lo: string };
export const messages: Record<string, PortalMessage> = parseBilingualText(translations);

// Stable application identifiers whose English display label differs from the ID.
// Display values on both sides still come exclusively from the supplied text.
const identifiers: Record<string, string> = {
  "{jobs} deliveries · {alerts} alerts": "Deliveries {jobs} · Alerts {alerts}",
  "Calendar date": "{day} {month} {year}",
  "Language name English": "English",
  "Language name Lao": "ພາສາລາວ",
  "Portal document title": "LMPS Secure · Monitoring portal",
  "Every transaction. A clearer view.": "Easily monitor every transaction in one place.",
  number: "Number",
  "&gt;": ">",
  "&lt;": "<",
};
for (const [id, english] of Object.entries(identifiers)) {
  if (!Object.hasOwn(messages, english)) throw new Error(`Missing locale identifier: ${id}`);
  messages[id] = messages[english];
}
