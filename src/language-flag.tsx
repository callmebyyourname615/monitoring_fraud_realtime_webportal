import { useId } from "react";

export default function LanguageFlag({ locale }: { locale: "lo" | "en" }) {
  const clip = useId();
  return <svg aria-hidden="true" width="32" height="22" viewBox="0 0 60 40" className="shrink-0 overflow-hidden rounded-[4px] shadow-sm">
    <defs><clipPath id={clip}><rect width="60" height="40" rx="4"/></clipPath></defs>
    <g clipPath={`url(#${clip})`}>{locale === "lo" ? <><path fill="#CE1126" d="M0 0h60v40H0z"/><path fill="#002868" d="M0 10h60v20H0z"/><circle fill="#fff" cx="30" cy="20" r="8"/></> : <><path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" strokeWidth="9" d="m0 0 60 40M60 0 0 40"/><path stroke="#C8102E" strokeWidth="3" d="m0 0 60 40M60 0 0 40"/><path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60"/><path stroke="#C8102E" strokeWidth="8" d="M30 0v40M0 20h60"/></>}</g>
  </svg>;
}
