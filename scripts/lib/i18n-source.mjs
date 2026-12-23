import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
export const normalizeCopy = (text) => text.replace(/\s+/g, " ").trim();
export function isCopy(text, allowLowercase = false) {
  const value = normalizeCopy(text);
  if (!/[A-Za-z]/.test(value) || value.length < 2) return false;
  if (/^(?:[./#@]|https?:|data:)/.test(value)) return false;
  if (/^[\w./-]+\.(?:tsx?|jsx?|css|json|svg|png|webp|ico|csv|woff2?)$/.test(value)) return false;
  if (/^(?:TEST_[A-Z]|[A-Z]+-\d|SYN-[A-Z]|RV-|EV-|REP-|LBL-|SVC-|ROUTE-|LAT-)/.test(value))
    return false;
  if (
    /^[A-Z][A-Z0-9_]*(?:-[A-Z0-9{}._]+)+$/.test(value) ||
    /^(?:[\d\s:./–—-]|ICT|LAK)+$/.test(value)
  )
    return false;
  if (
    /^(?:url\(|reveal[+-]=|M\d|LEGACY-|AUD-|DEMO-|· TEST_)/.test(value) ||
    /\.(?:png|svg|csv)$/.test(value)
  )
    return false;
  if (!allowLowercase && /^(?:[a-z][\w-]*|[A-Z_]+_[A-Z_\d]+)$/.test(value)) return false;
  if (
    /(?:className|querySelector|var\(--|\.current|=>|<svg|xmlns|rgba?\(|color-mix\(|\[data-|prefers-reduced-motion)/.test(
      value,
    )
  )
    return false;
  if (
    /(?:^|\s)(?:min-h-|max-h-|min-w-|max-w-|max-\[|min-\[|bg-|text-|border-|rounded-|items-|justify-|gap-|space-|p-|m-|px-|py-|pt-|pb-|pl-|pr-|w-|h-|size-|shadow-|hover:|focus:|absolute|relative|grid|flex|inline-flex|inline-block|sr-only)(?:\S|$)/.test(
      value,
    )
  )
    return false;
  if (/^(?:\([\w-]+:|\{[\w]+\|)|[<>]=?/.test(value)) return false;
  return true;
}
export function collectSourceCopy(root = process.cwd()) {
  const entries = new Map();
  const add = (text, file, allowLowercase = false) => {
    const key = normalizeCopy(text);
    if (!isCopy(key, allowLowercase)) return;
    if (!entries.has(key)) entries.set(key, new Set());
    entries.get(key).add(path.relative(root, file));
  };
  const files = [];
  function find(dir) {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name);
      if (item.isDirectory()) {
        if (item.name !== "i18n") find(file);
      } else if (/\.(?:tsx?|json)$/.test(item.name) && !/^tokens\./.test(item.name))
        files.push(file);
    }
  }
  find(path.join(root, "src"));
  for (const file of files) {
    if (file.endsWith(".json")) {
      const visit = (value) => {
        if (typeof value === "string") add(value, file);
        else if (Array.isArray(value)) value.forEach(visit);
        else if (value && typeof value === "object") Object.values(value).forEach(visit);
      };
      visit(JSON.parse(fs.readFileSync(file, "utf8")));
      continue;
    }
    const source = fs.readFileSync(file, "utf8");
    const sf = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const excludedAttributes = new Set([
      "className",
      "class",
      "style",
      "id",
      "key",
      "value",
      "defaultValue",
      "href",
      "src",
      "ref",
      "role",
      "name",
      "type",
      "data-i18n",
      "aria-labelledby",
      "aria-describedby",
      "aria-controls",
      "aria-current",
      "d",
      "viewBox",
      "xmlns",
      "fill",
      "stroke",
      "transform",
      "strokeWidth",
      "strokeLinecap",
      "strokeLinejoin",
    ]);
    const skippedMethods = new Set([
      "querySelector",
      "querySelectorAll",
      "closest",
      "matches",
      "matchMedia",
      "addEventListener",
      "removeEventListener",
      "getAttribute",
      "setAttribute",
      "removeAttribute",
      "createElement",
      "getPropertyValue",
      "setProperty",
      "getItem",
      "setItem",
      "removeItem",
      "join",
      "split",
      "replace",
      "replaceAll",
      "padStart",
      "padEnd",
      "startsWith",
      "endsWith",
      "includes",
    ]);
    function skip(n) {
      let p = n;
      while (p && !ts.isSourceFile(p)) {
        if (
          ts.isExpressionStatement(p) &&
          ts.isStringLiteral(p.expression) &&
          ["use client", "use server", "use strict"].includes(p.expression.text)
        )
          return true;
        if (
          ts.isBinaryExpression(p) &&
          p.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
          ts.isPropertyAccessExpression(p.left) &&
          p.left.name.text === "displayName"
        )
          return true;
        if (ts.isTypeNode(p) || ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return true;
        if (ts.isJsxAttribute(p) && excludedAttributes.has(p.name.getText(sf))) return true;
        if (ts.isPropertyAssignment(p) && p.name === n) return true;
        if (
          ts.isPropertyAssignment(p) &&
          /^(?:className|fontFamily|font|color|fill|stroke|backgroundColor|borderColor|ease|cssEase|selector|src|href|url|pattern)$/.test(
            p.name.getText(sf),
          )
        )
          return true;
        if (
          ts.isCallExpression(p) &&
          ts.isPropertyAccessExpression(p.expression) &&
          skippedMethods.has(p.expression.name.text)
        )
          return true;
        p = p.parent;
      }
      return false;
    }
    function variable(expression, used) {
      let candidate = expression.getText(sf).match(/(?:^|\.)([A-Za-z][\w]*)$/)?.[1] || "value";
      if (candidate === "length") candidate = "count";
      candidate = candidate.replace(/[^A-Za-z\d_]/g, "");
      const count = (used.get(candidate) || 0) + 1;
      used.set(candidate, count);
      return `{${candidate}${count > 1 ? count : ""}}`;
    }
    function walk(n) {
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        if (!skip(n))
          add(
            n.text,
            file,
            ts.isJsxExpression(n.parent) &&
              (ts.isJsxElement(n.parent.parent) || ts.isJsxFragment(n.parent.parent)),
          );
      }
      if (ts.isTemplateExpression(n) && !skip(n)) {
        const used = new Map();
        let text = n.head.text;
        for (const span of n.templateSpans)
          text += variable(span.expression, used) + span.literal.text;
        if (text.replace(/\{\w+\}/g, "").match(/[A-Za-z]/g)?.length >= 3) add(text, file);
      }
      if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
        let text = "",
          used = new Map();
        const flush = () => {
          if (text.replace(/\{\w+\}/g, "").match(/[A-Za-z]/g)?.length >= 2) add(text, file);
          text = "";
          used = new Map();
        };
        for (const child of n.children) {
          if (ts.isJsxText(child)) {
            add(child.text, file, true);
            text += child.text;
          } else if (
            ts.isJsxExpression(child) &&
            child.expression &&
            !ts.isJsxElement(child.expression) &&
            !ts.isJsxSelfClosingElement(child.expression)
          ) {
            const ex = child.expression;
            if (ts.isStringLiteral(ex) || ts.isNumericLiteral(ex)) text += ex.text;
            else text += variable(ex, used);
          } else flush();
        }
        flush();
      }
      ts.forEachChild(n, walk);
    }
    walk(sf);
  }
  return entries;
}
