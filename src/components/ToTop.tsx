"use client";
import { useEffect, useState } from "react";

/* Appears once the first screen is behind you. */
export function ToTop() {
  const [on, set] = useState(false);
  useEffect(() => { const f = () => set(scrollY > innerHeight); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  return <button type="button" className="totop" data-on={on ? "" : undefined} inert={!on} aria-label="Back to top" onClick={() => { scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); document.querySelector<HTMLElement>("header a")?.focus({ preventScroll: true }); }}>
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 15V3M4 8l5-5 5 5" /></svg></button>;
}
