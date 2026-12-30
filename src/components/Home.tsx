"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type Card, furthest, NEEDS } from "@/data/home";
import { best, common, hero, proteinName } from "@/data/select";
import { Name } from "./blocks";
import { Model, None, Num } from "./parts";
import { Pic, warm } from "./Pic";
import { Pick } from "./Picks";

/* The species are the headline. Moving through the names changes the specimen beside them. */
export function Opening({ all }: { all: Card[] }) {
  const [at, setAt] = useState(0), [seen, setSeen] = useState([0]), s = all[at]!;
  const pick = (i: number) => { warm(hero(all[i]!)); setAt(i); setSeen((x) => (x.includes(i) ? x : [...x, i])); };
  // The other stills load once the page has settled, so moving through the names never waits.
  useEffect(() => { const t = setTimeout(() => setSeen(all.map((_, i) => i)), 1200); return () => clearTimeout(t); }, [all]);
  return (
    <section id="species" aria-label="Species" className="open">
      <div className="open-m">{all.map((x, i) => seen.includes(i) ? <div key={x.slug} className="open-s" data-on={i === at ? "" : undefined} inert={i !== at}><Model s={x} className="size-full" bare pinned={false} on={i === at} /></div> : null)}</div>
      <div className="open-t">
        <h1 className="max-w-[26ch] text-xl leading-[1.35] md:text-2xl">Published data on fungi used in protein foods</h1>
        <ul className="open-l" data-many={all.length > 12 ? "" : undefined} style={{ "--n": all.length, "--rows": Math.ceil(all.length / 2) } as React.CSSProperties}>{all.map((x, i) => (
          <li key={x.slug}><Link href={`/species/${x.slug}`} className="open-n" data-on={i === at ? "" : undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") pick(i); }} onFocus={() => pick(i)}
            onClick={(e) => { if (i !== at && matchMedia("(hover: none)").matches) { e.preventDefault(); pick(i); } }}><Name s={x} /></Link></li>))}</ul>
        <div className="open-f" aria-live="polite">
          <dl key={s.slug} className="grid grid-cols-[1.35fr_1fr_1fr] gap-5">{([[proteinName(best.protein(s)), best.protein(s)], ["PDCAAS", best.pdcaas(s)], ["DIAAS", best.diaas(s)]] as const).map(([t, h]) => <div key={t}><dt className="mut text-sm">{t}</dt><dd className="mt-1">{h ? <Num s={s} x={h.set} r={h.row} className="text-xl font-semibold tracking-[-0.02em] md:text-3xl" /> : <None>None verified</None>}</dd></div>)}</dl>
          <div className="flex items-center gap-6"><Link className="hit font-medium lk" href={`/species/${s.slug}`} onPointerEnter={() => warm(hero(s))} onTouchStart={() => warm(hero(s))}>{common(s) ? `Open ${common(s)!.toLowerCase()}` : "Open species page"}</Link><Pick s={s} /></div>
        </div>
      </div>
    </section>
  );
}

export function Find({ all }: { all: Card[] }) {
  const [on, setOn] = useState<number[]>([]), list = all.filter((s) => on.every((i) => s.has[i]));
  return (
    <section className="border-t border-[var(--line)] px-5 py-16 md:px-8 md:py-20">
      <h2 className="text-2xl font-semibold tracking-[-0.02em] md:text-3xl">Filter species</h2>
      <div role="group" aria-label="Filter species" className="mt-6 flex flex-wrap gap-2">{NEEDS.map(([t], i) => <button key={t} type="button" className="need" aria-pressed={on.includes(i)} onClick={() => setOn((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}>{t}</button>)}</div>
      <p className="mut mt-4 text-sm" role="status">{list.length} of {all.length} species</p>
      {list.length ? <ul className="mt-4 border-t border-[var(--line)]">{list.map((s) => { const p = best.protein(s), i = hero(s); return (
        <li key={s.slug} className="find"><Link href={`/species/${s.slug}`} className="find-n" onPointerEnter={() => warm(i)} onFocus={() => warm(i)}>{i ? <Pic i={i} alt="" sizes="112px" className="h-20 w-28 shrink-0 rounded-md object-cover" /> : null}<span className="min-w-0"><span className="block text-2xl font-semibold tracking-[-0.02em]"><Name s={s} /></span><span className="mut">{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</span></span></Link>
          <div><p className="mut text-sm">{proteinName(p)}</p>{p ? <Num s={s} x={p.set} r={p.row} className="text-xl" /> : <None>None verified</None>}</div>
          <div><p className="mut text-sm">Food use</p><p>{furthest(s)}</p></div><Pick s={s} /></li>); })}</ul>
        : <p className="mt-6 text-lg">No species matches all selected filters. <button type="button" className="lk hit" onClick={() => setOn([])}>Clear filters</button></p>}
    </section>
  );
}
