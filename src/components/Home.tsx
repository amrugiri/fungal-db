"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type Card, NEEDS } from "@/data/home";
import { BASIS, best, common, hero, proteinName } from "@/data/select";
import { Name } from "./blocks";
import { Model, Num } from "./parts";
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
        <div className="open-h"><h1>Find your fungus</h1><p>Protein, taste, texture, safety and strains for {all.length} protein fungi, from published research.</p></div>
        <ul className="open-l" data-many={all.length > 12 ? "" : undefined} style={{ "--n": all.length, "--rows": Math.ceil(all.length / 2) } as React.CSSProperties}>{all.map((x, i) => (
          <li key={x.slug}><Link href={`/species/${x.slug}`} className="open-n" data-on={i === at ? "" : undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") pick(i); }} onFocus={() => pick(i)}
            onClick={(e) => { if (i !== at && matchMedia("(hover: none)").matches) { e.preventDefault(); pick(i); } }}><Name s={x} /></Link></li>))}</ul>
        <div className="open-f" aria-live="polite">
          <dl key={s.slug} className="grid grid-cols-[1.35fr_1fr_1fr] gap-5">{([[proteinName(best.protein(s)), best.protein(s)], ["PDCAAS", best.pdcaas(s)], ["DIAAS", best.diaas(s)]] as const).map(([t, h]) => <div key={t}><dt className="mut text-sm">{t}</dt><dd className="mt-1">{h ? <Num s={s} x={h.set} r={h.row} className="open-v" /> : <span className="open-v open-0">No data</span>}</dd></div>)}</dl>
          <div className="flex items-center gap-6"><Link className="hit font-medium lk" href={`/species/${s.slug}`} onPointerEnter={() => warm(hero(s))} onTouchStart={() => warm(hero(s))}>{common(s) ? `Open ${common(s)!.toLowerCase()}` : "Open species page"}</Link><Pick s={s} /></div>
        </div>
      </div>
    </section>
  );
}

/* Every species on one table: the numbers people compare first. */
export function Find({ all }: { all: Card[] }) {
  const [on, setOn] = useState<number[]>([]), list = all.filter((s) => on.every((i) => s.has[i]));
  const N = ({ s, h, l }: { s: Card; h: ReturnType<typeof best.protein>; l: string }) => <td data-l={l}>{h ? <><Num s={s} x={h.set} r={h.row} />{h.row.key === "protein" && h.set.basis !== "dry_weight" ? <span className="mut block text-sm">{BASIS[h.set.basis]}</span> : null}</> : <span className="none">No data</span>}</td>;
  return (
    <section id="all" className="sec sec-wide">
      <div className="sec-h"><h2>All species</h2></div>
      <div className="sec-b">
        <div className="find-f"><div role="group" aria-label="Show species with" className="flex flex-wrap gap-2">{NEEDS.map(([t], i) => <button key={t} type="button" className="need" aria-pressed={on.includes(i)} onClick={() => setOn((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}>{t}</button>)}</div><p className="mut text-sm" role="status">{list.length} of {all.length}</p></div>
        {list.length ? <table className="t find"><thead><tr>{["Species", "Protein, dry weight", "PDCAAS", "DIAAS", "Limiting amino acid", ""].map((c) => <th key={c} scope="col">{c || <span className="sr-only">Compare</span>}</th>)}</tr></thead>
          <tbody>{list.map((s) => { const i = hero(s); return <tr key={s.slug}><th scope="row"><Link href={`/species/${s.slug}`} className="find-n" onPointerEnter={() => warm(i)} onFocus={() => warm(i)}>{i ? <Pic i={i} alt="" sizes="96px" className="find-i" /> : null}<span className="min-w-0"><span className="find-t"><Name s={s} /></span><span className="mut block">{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</span></span></Link></th>
            <N s={s} h={best.protein(s)} l="Protein" /><N s={s} h={best.pdcaas(s)} l="PDCAAS" /><N s={s} h={best.diaas(s)} l="DIAAS" /><td data-l="Limiting amino acid">{s.limit || <span className="none">No data</span>}</td><td className="t-s"><Pick s={s} /></td></tr>; })}</tbody></table>
          : <p className="mt-6 text-lg">No species has all of these. <button type="button" className="lk hit" onClick={() => setOn([])}>Clear filters</button></p>}
      </div>
    </section>
  );
}
