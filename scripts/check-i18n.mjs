import assert from "node:assert/strict";
import fs from "node:fs";
import { messages } from "../src/i18n/catalog.ts";
import { collectSourceCopy } from "./lib/i18n-source.mjs";
const templateShape = (text) => text.replace(/\{\w+\}/g, "{}");
const shapes = new Set(
  Object.keys(messages)
    .filter((key) => /\{\w+\}/.test(key))
    .map(templateShape),
);
const missing = [...collectSourceCopy()].filter(
  ([key]) => !Object.hasOwn(messages, key) && !shapes.has(templateShape(key)),
);
const slots = (text) => [...text.matchAll(/\{([a-zA-Z]\w*)\}/g)].map((match) => match[1]);
const invalid = [];
const uniqueTemplates = new Set();
for (const [key, entry] of Object.entries(messages)) {
  if (/\{\w+\}/.test(key)) {
    const shape = templateShape(key);
    if (uniqueTemplates.has(shape)) invalid.push(`${key}: ambiguous duplicate template`);
    uniqueTemplates.add(shape);
  }
  for (const locale of ["en", "lo"]) {
    if (typeof entry[locale] !== "string" || !entry[locale].trim())
      invalid.push(`${key}: empty ${locale}`);
    const allowed = new Set([...slots(key), ...slots(entry.en)]);
    for (const name of slots(entry[locale]))
      if (!allowed.has(name)) invalid.push(`${key}: unknown ${locale} placeholder {${name}}`);
  }
}
if (missing.length)
  console.error(
    "Missing catalog entries:",
    missing.map(([key, files]) => ({ key, files: [...files] })),
  );
if (invalid.length) console.error("Invalid entries:", invalid);
assert.equal(missing.length, 0, "Add new source copy to src/i18n/locales/translations.properties");
assert.equal(invalid.length, 0, "Fix catalog values/placeholders");
console.log(
  `Catalog coverage passed: ${Object.keys(messages).length} messages; no missing source entries.`,
);
console.log(
  `Lao review markers: ${(fs.readFileSync(new URL("../src/i18n/locales/translations.properties", import.meta.url), "utf8").match(/TODO: review Lao wording/g) || []).length} (English fallback retained).`,
);
