"use client";
// Throwaway: flips the whole site between design options. Deleted with looks.css once one is chosen.
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const LOOKS = [["night", "Night"], ["daylight", "Daylight"], ["market", "Market"], ["gill", "Gill"]] as const;
export function LookPicker() {
  const [at, setAt] = useState<number | null>(null), nav = useRef<HTMLElement>(null), here = usePathname();
  useEffect(() => { setAt(Math.max(0, LOOKS.findIndex(([k]) => k === document.documentElement.dataset.look))); }, []);
  useLayoutEffect(() => {
    if (at === null) return; const n = nav.current!, el = n.querySelectorAll<HTMLElement>(".proto-picker-item")[at]!, mark = n.querySelector<HTMLElement>(".proto-picker-highlight")!;
    const place = () => { mark.style.width = `${el.offsetWidth}px`; mark.style.transform = `translateX(${el.offsetLeft}px)`; }; place();
    document.documentElement.dataset.look = LOOKS[at]![0]; try { sessionStorage.setItem("look", String(at + 1)); } catch {}
    const u = new URL(location.href); u.searchParams.set("v", String(at + 1)); history.replaceState(history.state, "", u);
    requestAnimationFrame(() => requestAnimationFrame(() => n.setAttribute("data-ready", ""))); addEventListener("resize", place); return () => removeEventListener("resize", place);
  }, [at, here]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(t.tagName) || t.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return; const n = Number(e.key); if (n >= 1 && n <= LOOKS.length) setAt(n - 1); else if (e.key === "ArrowRight") setAt((x) => ((x ?? 0) + 1) % LOOKS.length); else if (e.key === "ArrowLeft") setAt((x) => ((x ?? 0) + LOOKS.length - 1) % LOOKS.length); };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, []);
  return <nav ref={nav} className="proto-picker" aria-label="Design options"><span className="proto-picker-highlight" aria-hidden="true" />{LOOKS.map(([k, t], i) => <button key={k} type="button" className="proto-picker-item" data-active={at === i ? "" : undefined} aria-current={at === i ? "true" : undefined} onClick={() => setAt(i)}>{t}</button>)}</nav>;
}
