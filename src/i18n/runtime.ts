import { jsx as createElement, jsxs as createElements } from "react/jsx-runtime";
import { Children, Fragment, type ElementType, type ReactNode } from "react";
import { translateText, useLocale } from "./core";

const excluded = new Set([
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "g",
  "defs",
  "mask",
  "clipPath",
  "linearGradient",
  "radialGradient",
  "stop",
  "filter",
  "feGaussianBlur",
  "text",
  "tspan",
  "style",
  "script",
  "code",
  "pre",
]);
const textAttributes = [
  "aria-label",
  "aria-description",
  "aria-valuetext",
  "placeholder",
  "title",
  "alt",
];
function childrenText(value: ReactNode, locale: "lo" | "en"): ReactNode {
  if (typeof value === "string") return translateText(value, locale);
  if (!Array.isArray(value)) return value;
  const result: ReactNode[] = [];
  let text = "";
  const flush = () => {
    if (text) result.push(translateText(text, locale));
    text = "";
  };
  for (const child of Children.toArray(value)) {
    if (typeof child === "string" || typeof child === "number") text += String(child);
    else {
      flush();
      result.push(child);
    }
  }
  flush();
  return result;
}
function LocalizedFragment({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const next = childrenText(children, locale);
  return (Array.isArray(next) ? createElements : createElement)(Fragment, { children: next });
}
function LocalizedElement({
  tag,
  attributes,
}: {
  tag: string;
  attributes: Record<string, unknown>;
}) {
  const locale = useLocale();
  const props = { ...attributes };
  for (const name of textAttributes)
    if (typeof props[name] === "string") props[name] = translateText(props[name] as string, locale);
  // Native option values must remain canonical when their visible labels change.
  if (
    tag === "option" &&
    props.value === undefined &&
    (typeof props.children === "string" || typeof props.children === "number")
  )
    props.value = String(props.children);
  props.children = childrenText(props.children as ReactNode, locale);
  return (Array.isArray(props.children) ? createElements : createElement)(
    tag as ElementType,
    props,
  );
}
export function localizeElement(type: Parameters<typeof createElement>[0], original: unknown) {
  const props = (original ?? {}) as Record<string, unknown>;
  if (type === Fragment)
    return { type: LocalizedFragment, props: { children: props.children }, wrapped: true };
  if (typeof type !== "string" || excluded.has(type) || props?.["data-i18n"] === "off")
    return { type, props, wrapped: false };
  const containsText = (value: unknown): boolean =>
    typeof value === "string"
      ? /[A-Za-z]/.test(value)
      : Array.isArray(value) && value.some(containsText);
  const hasText =
    containsText(props.children) || textAttributes.some((name) => typeof props[name] === "string");
  return hasText
    ? { type: LocalizedElement, props: { tag: type, attributes: props }, wrapped: true }
    : { type, props, wrapped: false };
}
