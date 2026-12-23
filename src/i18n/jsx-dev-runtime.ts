import * as runtime from "react/jsx-dev-runtime";
import { localizeElement } from "./runtime";
export { Fragment } from "react/jsx-dev-runtime";
export type { JSX } from "react/jsx-dev-runtime";
export const jsxDEV: typeof runtime.jsxDEV = (type,props,key,staticChildren,source,self) => { const original=runtime.jsxDEV(type,props,key,staticChildren,source,self); const next=localizeElement(type,props); return next.wrapped ? runtime.jsxDEV(next.type,next.props,key,false,source,self) : original; };
