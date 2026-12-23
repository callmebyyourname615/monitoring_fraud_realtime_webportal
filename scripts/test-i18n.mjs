import assert from "node:assert/strict";
import { chartNameMap, localizeChart } from "../src/i18n/chart.ts";
import { messages } from "../src/i18n/catalog.ts";
import { message, translateText } from "../src/i18n/core.ts";
assert.equal(translateText("Overview", "lo"), "ພາບລວມ");
assert.equal(translateText("2 requests", "lo"), "2 ຄຳຂໍ");
assert.equal(translateText("5m left", "lo"), "ຍັງເຫຼືອ 5 ນາທີ");
assert.equal(translateText("3 visible · 8 retained", "lo"), "ສະແດງ 3 · ເກັບໄວ້ 8");
assert.equal(translateText("17 Dec 2026", "lo"), "17 ທ.ວ. 2026");
assert.equal(translateText("Open A-03 profile", "lo"), "ເປີດໂປຣໄຟລ໌ A-03");
assert.equal(translateText("TEST_A", "lo"), "TEST_A");
assert.equal(translateText("RV-REQ-006", "en"), "RV-REQ-006");
assert.equal(translateText("constructor", "lo"), "constructor");
assert.equal(translateText("2 requests", "en"), "2 requests");
// Editing the central values changes BOTH languages while the source key stays stable.
const before = { ...messages.Overview };
try {
  messages.Overview.en = "Operations summary";
  messages.Overview.lo = "ສະຫຼຸບການດຳເນີນງານ";
  assert.equal(translateText("Overview", "en"), "Operations summary");
  assert.equal(translateText("Overview", "lo"), "ສະຫຼຸບການດຳເນີນງານ");
  assert.equal(message("Overview", "en"), "Operations summary");
} finally {
  Object.assign(messages.Overview, before);
}
assert.equal(message("Language name Lao", "en"), "ພາສາລາວ");
console.log(
  "Locale behavior passed: central edits, dynamic counts, dates, identities and fallbacks.",
);

const countKey = "{count} visible · {total} retained";
const countBefore = { ...messages[countKey] };
try {
  messages[countKey].en = "{count} shown / {total} kept";
  messages[countKey].lo = "ເກັບ {total} · ສະແດງ {count}";
  assert.equal(translateText("3 visible · 8 retained", "en"), "3 shown / 8 kept");
  assert.equal(translateText("3 visible · 8 retained", "lo"), "ເກັບ 8 · ສະແດງ 3");
} finally {
  Object.assign(messages[countKey], countBefore);
}
const actionBefore = { ...messages.Allow };
try {
  messages.Allow.en = "Permitted";
  const option = { series: [{ name: "Allow", data: [4] }] };
  assert.equal(chartNameMap(option, "en").get("Permitted"), "Allow");
  assert.equal(localizeChart(option, "en").series[0].name, "Permitted");
} finally {
  Object.assign(messages.Allow, actionBefore);
}

const { parseLocaleProperties } = await import("../src/i18n/properties.ts");
assert.equal(messages.number.lo, "ເລກ");
assert.deepEqual(
  {
    ...parseLocaleProperties(
      "# Comment\nnumber = ເລກ\nscore \\= 100 = equals=100\nmultiline = first\\nsecond\npath = a\\\\b\n",
    ),
  },
  { number: "ເລກ", "score = 100": "equals=100", multiline: "first\nsecond", path: "a\\b" },
);
assert.throws(() => parseLocaleProperties("number = One\nnumber = Two"), /duplicate/);
assert.throws(() => parseLocaleProperties("number = "), /Invalid/);
console.log(
  "Properties parsing passed: UTF-8, escaped keys, multiline values and duplicate detection.",
);

const { parseBilingualProperties } = await import("../src/i18n/properties.ts");
const pairs = parseBilingualProperties(
  '# key: "first"\nຄືກັນ = First\n\n# key: "second"\nຄືກັນ = Second\n# key: "equation"\nຄະແນນ \\= 100 = Score \\= 100\n# key: "multiline"\nແຖວໜຶ່ງ\\nແຖວສອງ = Line one\\nLine two\n',
);
assert.equal(pairs.first.en, "First");
assert.equal(pairs.second.en, "Second");
assert.equal(pairs.first.lo, pairs.second.lo);
assert.equal(pairs.equation.lo, "ຄະແນນ = 100");
assert.equal(pairs.multiline.en, "Line one\nLine two");
const edited = parseBilingualProperties('# key: "Overview"\nສະຫຼຸບ = Summary\n');
assert.deepEqual(edited.Overview, { lo: "ສະຫຼຸບ", en: "Summary" });
assert.throws(
  () => parseBilingualProperties('# key: "same"\nກ = A\n# key: "same"\nຂ = B'),
  /duplicate/,
);
assert.throws(() => parseBilingualProperties('# key: "empty"\nກ = '), /Empty/);
assert.throws(() => parseBilingualProperties('# key: "missing"'), /Missing/);
assert.throws(() => parseBilingualProperties("ກ = A"), /Invalid/);
console.log(
  "Single-file bilingual parsing passed: editable Lao/English, duplicate Lao text, stable keys, escaping and invalid-entry detection.",
);
