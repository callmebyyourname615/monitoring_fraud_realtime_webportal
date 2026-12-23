import { translateText, type Locale } from "./core.ts";

export function localizeChart(value: unknown, locale: Locale, key = ""): unknown {
  if (typeof value === "function") {
    if (key !== "formatter" && key !== "valueFormatter") return value;
    return (...args: unknown[]) => {
      const result = value(...args);
      return typeof result === "string" ? translateText(result, locale) : result;
    };
  }
  if (Array.isArray(value)) return value.map((item) => localizeChart(item, locale, key));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => [name, localizeChart(item, locale, name)]),
    );
  if (typeof value === "string" && ["name", "formatter", "description", "data"].includes(key))
    return translateText(value, locale);
  return value;
}
export function chartNameMap(
  option: unknown,
  locale: Locale,
  result = new Map<string, string>(),
): Map<string, string> {
  if (Array.isArray(option)) option.forEach((item) => chartNameMap(item, locale, result));
  else if (option && typeof option === "object")
    for (const [key, value] of Object.entries(option)) {
      if (key === "name" && typeof value === "string")
        result.set(translateText(value, locale), value);
      else if (typeof value === "object") chartNameMap(value, locale, result);
    }
  return result;
}
