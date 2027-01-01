"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type Card, NEEDS } from "@/data/home";
import { BASIS, best, common, hero, MATERIAL } from "@/data/select";
import { Name } from "./blocks";
import { Model, Num } from "./parts";
import { Pic, warm } from "./Pic";
import { Pick } from "./Picks";

/* What the site is for, beside one specimen to turn. The arrows step through every species that has a 3D view. */
export function Opening({ all, total }: { all: Card[]; total: number }) {
  const [at, setAt] = useState(0), s = all[at]!, step = (d: number) => setAt((x) => (x + d + all.length) % all.length);
  // The stills on either side load once the page has settled, so stepping never waits.
  const [near, setNear] = useState(false); useEffect(() => { const t = setTimeout(() => setNear(true), 1200); return () => clearTimeout(t); }, []);
  const shown = near ? [at, (at + 1) % all.length, (at + all.length - 1) % all.length] : [at];
  return (
    <section aria-label="About Mycoprot" className="side open">
      <div><h1>Protein’s third kingdom</h1>
        <p className="open-p">Animals, plants, then fungi. Compare {total} mushrooms and microscopic fungi for any protein food: nutrition, taste, texture, safety and where to get the strains, all in one place.</p>
        <p className="open-a"><a className="go-on" href="#all">See all species</a><Link className="lk hit" href="/contribute">Contribute data</Link></p></div>
      <div className="open-s">
        {all.map((x, i) => shown.includes(i) ? <div key={x.slug} hidden={i !== at}><Model s={x} className="open-m" bare pinned={false} on={i === at} /></div> : null)}
        <div className="open-c"><Step d={-1} on={step} /><Link href={`/species/${s.slug}`} className="serif lk" aria-live="polite"><Name s={s} /></Link><Step d={1} on={step} /></div>
      </div>
    </section>
  );
}
const Step = ({ d, on }: { d: 1 | -1; on: (d: number) => void }) => <button type="button" className="step" aria-label={d > 0 ? "Next species" : "Previous species"} onClick={() => on(d)}><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d > 0 ? "M7 4l5 5-5 5" : "M11 4L6 9l5 5"} /></svg></button>;

/* Every species on one table: the numbers people compare first. */
export function Find({ all }: { all: Card[] }) {
  const [on, setOn] = useState<number[]>([]), [q, setQ] = useState(""), want = q.trim().toLowerCase();
  const list = all.filter((s) => on.every((i) => s.has[i]) && `${s.name.toLowerCase()} ${s.also}`.includes(want));
  const N = ({ s, h, l }: { s: Card; h: ReturnType<typeof best.protein>; l: string }) => <td data-l={l}>{h ? <><Num s={s} x={h.set} r={h.row} />{h.row.key !== "protein" ? <span className="mut block text-sm">{MATERIAL[h.set.material]}</span> : h.set.basis !== "dry_weight" || h.set.material !== "fruiting_body" ? <span className="mut block text-sm">{[h.set.material === "fruiting_body" ? "" : MATERIAL[h.set.material], h.set.basis === "dry_weight" ? "" : BASIS[h.set.basis]].filter(Boolean).join(", ")}</span> : null}</> : <span className="none">No data</span>}</td>;
  return (
    <section id="all" className="sec sec-wide">
      <div className="sec-h"><h2>All species</h2></div>
      <div className="sec-b">
        <div className="find-f"><input type="search" className="search" placeholder="Search by name" aria-label="Search species by name" value={q} onChange={(e) => setQ(e.target.value)} /><div role="group" aria-label="Show species with" className="flex flex-1 flex-wrap gap-2">{NEEDS.map(([t], i) => <button key={t} type="button" className="need" aria-pressed={on.includes(i)} onClick={() => setOn((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x.filter((y) => i > 1 || y > 1), i])) /* the first two are opposites */}>{t}</button>)}</div><p className="mut text-sm" role="status">{list.length} of {all.length}</p></div>
        {list.length ? <table className="t find"><thead><tr>{["Species", "Protein, dry weight", "PDCAAS", "DIAAS", "Limiting amino acid", ""].map((c) => <th key={c} scope="col">{c || <span className="sr-only">Compare</span>}</th>)}</tr></thead>
          <tbody>{list.map((s) => { const i = hero(s); return <tr key={s.slug}><th scope="row"><Link href={`/species/${s.slug}`} className="find-n" onPointerEnter={() => warm(i)} onFocus={() => warm(i)}>{i ? <Pic i={i} alt="" sizes="96px" className="find-i" /> : null}<span className="min-w-0"><span className="find-t"><Name s={s} /></span><span className="mut block">{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</span></span></Link></th>
            <N s={s} h={best.protein(s)} l="Protein" /><N s={s} h={best.pdcaas(s)} l="PDCAAS" /><N s={s} h={best.diaas(s)} l="DIAAS" /><td data-l="Limiting amino acid">{s.limit || <span className="none">No data</span>}</td><td className="t-s"><Pick s={s} /></td></tr>; })}</tbody></table>
          : <p className="mt-6 text-lg">No species matches. <button type="button" className="lk hit" onClick={() => { setOn([]); setQ(""); }}>Clear search and filters</button></p>}
      </div>
    </section>
  );
}
