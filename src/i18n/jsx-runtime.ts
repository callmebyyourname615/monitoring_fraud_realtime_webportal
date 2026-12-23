import * as runtime from "react/jsx-runtime";
import { localizeElement } from "./runtime";
export { Fragment } from "react/jsx-runtime";
export type { JSX } from "react/jsx-runtime";
export const jsx: typeof runtime.jsx = (type,props,key) => { const original=runtime.jsx(type,props,key); const next=localizeElement(type,props); return next.wrapped ? runtime.jsx(next.type,next.props,key) : original; };
export const jsxs: typeof runtime.jsxs = (type,props,key) => { const original=runtime.jsxs(type,props,key); const next=localizeElement(type,props); return next.wrapped ? runtime.jsx(next.type,next.props,key) : original; };
