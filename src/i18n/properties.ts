/** UTF-8 key = value parser. Escape = in keys and use \n for multiline text. */
export function parseLocaleProperties(source: string): Record<string, string> {
  const values: Record<string, string> = Object.create(null);
  const decode = (value: string) =>
    value.replace(/\\(.)/g, (_, char: string) =>
      char === "n" ? "\n" : char === "r" ? "\r" : char === "t" ? "\t" : char,
    );
  for (const [index, raw] of source.split("\n").entries()) {
    const line = raw.replace(/\r$/, "");
    if (!line.trim() || /^\s*[#!]/.test(line)) continue;
    let separator = -1;
    for (let position = 0; position < line.length; position++) {
      if (line[position] === "\\") {
        position++;
        continue;
      }
      if (line[position] === "=") {
        separator = position;
        break;
      }
    }
    if (separator < 1) throw new Error(`Invalid locale entry at line ${index + 1}`);
    const key = decode(line.slice(0, separator).trim());
    const value = decode(line.slice(separator + 1).replace(/^ /, ""));
    if (!key || !value.trim() || Object.hasOwn(values, key))
      throw new Error(`Invalid or duplicate locale key at line ${index + 1}`);
    values[key] = value;
  }
  return values;
}

/** Each editable Lao = English pair has an independent, stable # key: identifier. */
export function parseBilingualProperties(
  source: string,
): Record<string, { en: string; lo: string }> {
  const entries: Record<string, { en: string; lo: string }> = Object.create(null);
  const decode = (value: string) =>
    value.replace(/\\(.)/g, (_, char: string) =>
      char === "n" ? "\n" : char === "r" ? "\r" : char === "t" ? "\t" : char,
    );
  let key: string | null = null;
  for (const [index, raw] of source.split("\n").entries()) {
    const line = raw.replace(/\r$/, "");
    if (line.startsWith("# key: ")) {
      if (key !== null) throw new Error(`Missing locale pair at line ${index + 1}`);
      const parsed: unknown = JSON.parse(line.slice(7));
      if (typeof parsed !== "string" || !parsed || Object.hasOwn(entries, parsed))
        throw new Error(`Invalid or duplicate locale key at line ${index + 1}`);
      key = parsed;
      continue;
    }
    if (!line.trim() || /^\s*[#!]/.test(line)) continue;
    let separator = -1;
    for (let position = 0; position < line.length; position++) {
      if (line[position] === "\\") {
        position++;
        continue;
      }
      if (line[position] === "=") {
        separator = position;
        break;
      }
    }
    if (key === null || separator < 1) throw new Error(`Invalid locale pair at line ${index + 1}`);
    const lo = decode(line.slice(0, separator).replace(/ $/, ""));
    const en = decode(line.slice(separator + 1).replace(/^ /, ""));
    if (!lo.trim() || !en.trim()) throw new Error(`Empty locale value at line ${index + 1}`);
    entries[key] = { en, lo };
    key = null;
  }
  if (key !== null) throw new Error("Missing final locale pair");
  return entries;
}

/** Translator-supplied text without identifiers: Lao = English. */
export function parseBilingualText(source: string): Record<string, { en: string; lo: string }> {
  const entries: Record<string, { en: string; lo: string }> = Object.create(null);
  const decode = (value: string) =>
    value.replace(/\\(.)/g, (_, char: string) =>
      char === "n" ? "\n" : char === "r" ? "\r" : char === "t" ? "\t" : char,
    );
  for (const [index, raw] of source.split("\n").entries()) {
    const line = raw.replace(/\r$/, "");
    if (!line.trim() || /^\s*[#!]/.test(line)) continue;
    const separator = line.indexOf(" = ");
    if (separator < 1) throw new Error(`Invalid locale pair at line ${index + 1}`);
    const lo = decode(line.slice(0, separator));
    const en = decode(line.slice(separator + 3));
    if (!lo.trim() || !en.trim()) throw new Error(`Empty locale value at line ${index + 1}`);
    // Repeated sections may follow an edited translation; retain the first pair.
    if (!Object.hasOwn(entries, en)) entries[en] = { en, lo };
  }
  return entries;
}
