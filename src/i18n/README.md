# Portal translations — one editable file

Edit `src/i18n/locales/translations.properties` (UTF-8).
Each pair is **Lao = English**:

```properties
# key: "number"
ເລກ = Number

# key: "Overview"
ພາບລວມ = Overview

# key: "{count} requests"
{count} ຄຳຂໍ = {count} requests
```

Edit either language on its own side of `=`. Keep the `# key:` line unchanged:
it identifies the message used by the portal, independently of either translation.
Several messages can have the same Lao wording and still retain different English
wording. Preserve placeholder names such as `{count}`, `{token}` and `{total}`;
you can reorder placeholders to suit the language.

Use `\=` for a literal equals sign, `\n` for a line break and `\\` for a literal
backslash. Escape an initial `#` or `!` as `\#` or `\!`. Quotes and apostrophes
in translation values need no escaping. Blank lines and comment lines are ignored;
every translation pair must have its own unique `# key: "identifier"` comment.
Do not leave either language blank. TODO comments mark existing English fallback
values awaiting Lao wording review.

All portal pages, accessibility labels, dialogs, chart labels and dynamic text
read the same file through `catalog.ts`. The two former per-language properties
files have been replaced. Do not put editable copy in the bridge or create another
language dictionary. Routes, canonical enums, IDs, names and external/user-entered
content remain data. Lao remains the default, and the language dialog retains the
existing locale preference. Vite hot reload applies file edits.

For new UI text, add a unique stable identifier and one Lao = English pair. Run:

```sh
pnpm i18n:check
pnpm test:i18n
pnpm exec tsc --noEmit
pnpm build
```
