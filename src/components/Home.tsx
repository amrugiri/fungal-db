"use client";
import Link from "next/link";
import { useState } from "react";
import { caveat, cite, facts, hits, how, LADDER, link, row, sample, sets, show, source, studies, unitOf } from "@/data/select";
import type { Species } from "@/data/types";
import { best, common, Dots, Name, proteinName } from "./blocks";
import { Model, None, Num } from "./parts";
import { Pick } from "./Picks";

/* The species are the headline. Moving through the names changes the specimen beside them. */
export function Opening({ all }: { all: Species[] }) {
  const [at, setAt] = useState(0), [seen, setSeen] = useState([0]), s = all[at]!;
  const pick = (i: number) => { setAt(i); setSeen((x) => (x.includes(i) ? x : [...x, i])); };
  return (
    <section id="species" aria-label="Species" className="open">
      <div className="open-m">{all.map((x, i) => seen.includes(i) ? <div key={x.slug} className="open-s" data-on={i === at ? "" : undefined} inert={i !== at}><Model s={x} className="size-full" bare pinned={false} /></div> : null)}</div>
      <div className="open-t">
        <h1 className="max-w-[26ch] text-xl leading-[1.35] md:text-2xl">Fungi for protein foods. Every number opens the sentence it was copied from.</h1>
        <ul className="open-l" data-many={all.length > 12 ? "" : undefined} style={{ "--n": all.length, "--rows": Math.ceil(all.length / 2) } as React.CSSProperties}>{all.map((x, i) => (
          <li key={x.slug}><Link href={`/species/${x.slug}`} className="open-n" data-on={i === at ? "" : undefined} onPointerEnter={(e) => { if (e.pointerType === "mouse") pick(i); }} onFocus={() => pick(i)}
            onClick={(e) => { if (i !== at && matchMedia("(hover: none)").matches) { e.preventDefault(); pick(i); } }}><Name s={x} /></Link></li>))}</ul>
        <div className="open-f" aria-live="polite">
          <dl key={s.slug} className="grid grid-cols-[1.35fr_1fr_1fr] gap-5">{([[proteinName(best.protein(s)), best.protein(s)], ["PDCAAS", best.pdcaas(s)], ["DIAAS", best.diaas(s)]] as const).map(([t, h]) => <div key={t}><dt className="mut text-sm">{t}</dt><dd className="mt-1">{h ? <Num s={s} x={h.set} r={h.row} className="text-xl font-semibold tracking-[-0.02em] md:text-3xl" /> : <None>None verified</None>}</dd></div>)}</dl>
          <div className="flex items-center gap-6"><Link className="hit font-medium lk" href={`/species/${s.slug}`}>{common(s) ? `Open ${common(s)!.toLowerCase()}` : "Open its page"}</Link><Pick s={s} /></div>
        </div>
      </div>
    </section>
  );
}

/* One real number followed back to where it came from, including the part a label would leave out. */
export function Trace({ all }: { all: Species[] }) {
  const s = all.find((x) => hits(x, "protein_quality", "diaas").length) ?? all.find((x) => best.protein(x)); if (!s) return null;
  const h = best.diaas(s) ?? best.protein(s)!, src = source(s, h.set.source), age = String(h.set.record.age_group ?? "").split(/[;(]/)[0]!.trim(), catches = [how(h.set), caveat(s, h.set), h.set.record.subjects && /n ?=/.test(String(h.set.record.subjects)) ? `sample: ${String(h.set.record.subjects).replace(/^none \(|\)$/g, "")}` : "", src.funding && !/^not stated/i.test(src.funding) ? `funding: ${src.funding}` : ""].filter(Boolean);
  return (
    <section className="px-5 py-24 md:px-8 md:py-32">
      <h2 className="max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">One number, all the way down.</h2>
      <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-[auto_1fr_1fr]">
        <div><p className="mut">DIAAS of <Name s={s} />{age ? `, ${age}` : ""}</p><p className="text-[clamp(6rem,17vw,13rem)] font-semibold leading-[0.85] tracking-[-0.06em]">{show(h.row)}<span className="text-[0.3em] font-normal tracking-normal text-[var(--mut)]">{unitOf(h.row)}</span></p></div>
        <div className="flex flex-col gap-8"><div><h3 className="mut mb-2">The sentence</h3><blockquote className="text-xl leading-8">“{h.row.quote}”</blockquote></div><div><h3 className="mut mb-2">The paper</h3><p className="leading-7"><a className="lk" href={link(src)} target="_blank" rel="noreferrer">{cite(src)}</a>. {src.title}. {src.venue}</p></div></div>
        <div className="flex flex-col gap-8"><div><h3 className="mut mb-2">What was tested</h3><p className="leading-7">{sample(h.set)}</p></div>{catches.length ? <div><h3 className="mut mb-2">What a label would leave out</h3><ul className="flex flex-col gap-2 leading-7">{catches.map((c) => <li key={c}>{c.replace(/^./, (q) => q.toUpperCase())}</li>)}</ul></div> : null}</div>
      </div>
    </section>
  );
}

const NEEDS: [string, (s: Species) => boolean][] = [
  ["Has a protein quality score", (s) => !!best.pdcaas(s) || !!best.diaas(s)], ["Taste-tested in food", (s) => studies(s, "sensory_panel").length > 0], ["On sale", (s) => s.ladder.on_sale === true], ["Strain in a public collection", (s) => facts(s, "strain").length > 0], ["Grown as mycelium", (s) => sets(s, "composition", (x) => ["mycelium", "biomass_ingredient"].includes(x.material)).length > 0],
];
export function Find({ all }: { all: Species[] }) {
  const [on, setOn] = useState<number[]>([]), list = all.filter((s) => on.every((i) => NEEDS[i]![1](s)));
  return (
    <section className="px-5 pb-24 md:px-8 md:pb-32">
      <h2 className="max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">Start from what you need.</h2>
      <div role="group" aria-label="Show only species that" className="mt-10 flex flex-wrap gap-2">{NEEDS.map(([t], i) => <button key={t} type="button" className="need" aria-pressed={on.includes(i)} onClick={() => setOn((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))}>{t}</button>)}</div>
      <p className="mut mt-4 text-sm" role="status">{list.length} of {all.length} species</p>
      {list.length ? <ul className="mt-4 border-t border-[var(--line)]">{list.map((s) => { const p = best.protein(s), i = s.images.find((x) => x.role === "hero"); return (
        <li key={s.slug} className="find"><Link href={`/species/${s.slug}`} className="find-n">{i ? <img src={i.file} alt="" className="h-20 w-28 shrink-0 rounded-md object-cover" /> : null}<span className="min-w-0"><span className="block text-2xl font-semibold tracking-[-0.02em]"><Name s={s} /></span><span className="mut">{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</span></span></Link>
          <div><p className="mut text-sm">{proteinName(p)}</p>{p ? <Num s={s} x={p.set} r={p.row} className="text-xl" /> : <None>None verified</None>}</div>
          <div className="flex flex-col gap-1.5 text-sm"><Dots s={s} /><span className="mut">{LADDER.filter(([k]) => s.ladder[k] === true).at(-1)?.[1]}</span></div><Pick s={s} /></li>); })}</ul>
        : <p className="mt-6 text-lg">No species here has all of that yet. <button type="button" className="lk hit" onClick={() => setOn([])}>Clear the filters</button></p>}
    </section>
  );
}

/* What is missing is as useful to a researcher as what is known. */
const GAPS: [string, (s: Species) => boolean][] = [["PDCAAS", (s) => !best.pdcaas(s)], ["DIAAS", (s) => !best.diaas(s)], ["a taste panel with a stated scale", (s) => !studies(s, "sensory_panel").some((x) => Number.isFinite(x.min) && Number.isFinite(x.max))], ["a regulator’s clearance as a protein food", (s) => s.ladder.approved !== true], ["fibre content", (s) => !sets(s, "composition").some((x) => row(x, "fibre"))], ["tryptophan content", (s) => !sets(s, "amino_acids").some((x) => row(x, "tryptophan"))]];
export function Missing({ all }: { all: Species[] }) {
  const open = all.map((s) => ({ s, g: GAPS.filter(([, f]) => f(s)).map(([t]) => t) })).filter((x) => x.g.length); if (!open.length) return null;
  return <section className="border-t border-[var(--line)] px-5 py-24 md:px-8 md:py-32"><h2 className="max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">What we could not find.</h2><p className="mut mt-5 max-w-prose text-lg leading-7">We looked, and nothing passed our checks. If you are planning a study, these are open.</p>
    <dl className="mt-10 flex flex-col">{open.map(({ s, g }) => <div key={s.slug} className="grid gap-x-10 gap-y-2 border-t border-[var(--line)] py-6 md:grid-cols-[18rem_1fr]"><dt className="text-xl font-semibold"><Name s={s} /></dt><dd className="text-lg leading-8">{g.join(", ").replace(/^./, (c) => c.toUpperCase())}</dd></div>)}</dl></section>;
}

export function Checked({ all }: { all: Species[] }) {
  const values = all.reduce((n, s) => n + s.facts.length + s.sets.reduce((m, x) => m + x.rows.length, 0), 0), papers = new Set(all.flatMap((s) => s.sources.map((x) => x.id))).size;
  const steps: [string, string][] = [["Copied, never estimated", "Each value is copied from a table or sentence, with its unit, its sample and how it was measured."], ["Read twice", "A second reader gets the question without the answer, opens the paper and copies it again. A script compares the two."], ["Checked for retraction", "Every source is looked up. Retracted papers, and papers we could only read in summary, are left out."], ["Reviewed for meaning", "A correct number can still be the wrong species, the wrong strain or the wrong basis. Those are removed."]];
  return <section id="checked" className="border-t border-[var(--line)] px-5 py-24 md:px-8 md:py-32"><h2 className="max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">{values.toLocaleString("en")} values from {papers} sources. None from memory.</h2>
    <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([t, d]) => <div key={t}><dt className="text-lg font-medium">{t}</dt><dd className="mut mt-2 leading-7">{d}</dd></div>)}</dl></section>;
}
