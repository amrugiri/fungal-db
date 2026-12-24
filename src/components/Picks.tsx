"use client";
// Which species are picked for Compare. Kept for the visit, so picking survives moving between pages.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Pickable = { slug: string; name: string };
const Ctx = createContext<{ picks: Pickable[]; toggle: (s: Pickable) => void }>({ picks: [], toggle: () => {} });
export const compareHref = (p: Pickable[]) => `/compare?s=${p.map((x) => x.slug).join(",")}`;

export function Picks({ children }: { children: React.ReactNode }) {
  const [picks, set] = useState<Pickable[]>([]), here = usePathname();
  useEffect(() => { try { set(JSON.parse(sessionStorage.getItem("picks") ?? "[]") as Pickable[]); } catch {} }, []);
  const toggle = useCallback((s: Pickable) => set((p) => { const n = p.some((x) => x.slug === s.slug) ? p.filter((x) => x.slug !== s.slug) : [...p, { slug: s.slug, name: s.name }].slice(-3); try { sessionStorage.setItem("picks", JSON.stringify(n)); } catch {} return n; }), []);
  const on = picks.length > 0 && here !== "/compare";
  return (
    <Ctx.Provider value={{ picks, toggle }}>
      {children}
      <div className="tray" data-on={on ? "" : undefined} inert={!on}>
        <span aria-live="polite">{picks.map((s) => s.name).join(", ")}</span>
        {picks.length > 1 ? <Link className="go" href={compareHref(picks)}>Compare {picks.length}</Link> : <span className="go" aria-disabled="true">Pick one more</span>}
      </div>
    </Ctx.Provider>
  );
}
export function Pick({ s }: { s: Pickable }) {
  const { picks, toggle } = useContext(Ctx);
  return <label className="pick"><input type="checkbox" checked={picks.some((x) => x.slug === s.slug)} onChange={() => toggle(s)} /><span>Compare</span><span className="sr-only"> {s.name}</span></label>;
}
