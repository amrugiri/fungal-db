// The parts of the home page that only need reading. They render on the server and send no code or data of their own.
import { best, caveat, cite, hits, how, link, row, sample, sets, show, source, studies, unitOf } from "@/data/select";
import type { Species } from "@/data/types";

/* One real number followed back to where it came from, including the part a label would leave out. */
export function Trace({ all }: { all: Species[] }) {
  const s = all.find((x) => hits(x, "protein_quality", "diaas").length) ?? all.find((x) => best.protein(x)); if (!s) return null;
  const h = best.diaas(s) ?? best.protein(s)!, src = source(s, h.set.source), age = String(h.set.record.age_group ?? "").split(/[;(]/)[0]!.trim(), catches = [how(h.set), caveat(s, h.set), h.set.record.subjects && /n ?=/.test(String(h.set.record.subjects)) ? `sample: ${String(h.set.record.subjects).replace(/^none \(|\)$/g, "")}` : "", src.funding && !/^not stated/i.test(src.funding) ? `funding: ${src.funding}` : ""].filter(Boolean);
  return (
    <section className="px-5 py-24 md:px-8 md:py-32">
      <h2 className="max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">One number, all the way down.</h2>
      <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-[auto_1fr_1fr]">
        <div><p className="mut">DIAAS of <i>{s.name}</i>{age ? `, ${age}` : ""}</p><p className="text-[clamp(6rem,17vw,13rem)] font-semibold leading-[0.85] tracking-[-0.06em]">{show(h.row)}<span className="text-[0.3em] font-normal tracking-normal text-[var(--mut)]">{unitOf(h.row)}</span></p></div>
        <div className="flex flex-col gap-8"><div><h3 className="mut mb-2">The sentence</h3><blockquote className="text-xl leading-8">“{h.row.quote}”</blockquote></div><div><h3 className="mut mb-2">The paper</h3><p className="leading-7"><a className="lk" href={link(src)} target="_blank" rel="noreferrer">{cite(src)}</a>. {src.title}. {src.venue}</p></div></div>
        <div className="flex flex-col gap-8"><div><h3 className="mut mb-2">What was tested</h3><p className="leading-7">{sample(h.set)}</p></div>{catches.length ? <div><h3 className="mut mb-2">What a label would leave out</h3><ul className="flex flex-col gap-2 leading-7">{catches.map((c) => <li key={c}>{c.replace(/^./, (q) => q.toUpperCase())}</li>)}</ul></div> : null}</div>
      </div>
    </section>
  );
}

/* What is missing is as useful to a researcher as what is known. */
const GAPS: [string, (s: Species) => boolean][] = [["PDCAAS", (s) => !best.pdcaas(s)], ["DIAAS", (s) => !best.diaas(s)], ["a taste panel with a stated scale", (s) => !studies(s, "sensory_panel").some((x) => Number.isFinite(x.min) && Number.isFinite(x.max))], ["a regulator’s clearance as a protein food", (s) => s.ladder.approved !== true], ["fibre content", (s) => !sets(s, "composition").some((x) => row(x, "fibre"))], ["tryptophan content", (s) => !sets(s, "amino_acids").some((x) => row(x, "tryptophan"))]];
export function Missing({ all }: { all: Species[] }) {
  const open = all.map((s) => ({ s, g: GAPS.filter(([, f]) => f(s)).map(([t]) => t) })).filter((x) => x.g.length); if (!open.length) return null;
  return <section className="border-t border-[var(--line)] px-5 py-24 md:px-8 md:py-32"><h2 className="max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">What we could not find.</h2><p className="mut mt-5 max-w-prose text-lg leading-7">We looked, and nothing passed our checks. If you are planning a study, these are open.</p>
    <dl className="mt-10 flex flex-col">{open.map(({ s, g }) => <div key={s.slug} className="grid gap-x-10 gap-y-2 border-t border-[var(--line)] py-6 md:grid-cols-[18rem_1fr]"><dt className="text-xl font-semibold"><i>{s.name}</i></dt><dd className="text-lg leading-8">{g.join(", ").replace(/^./, (c) => c.toUpperCase())}</dd></div>)}</dl></section>;
}

export function Checked({ all }: { all: Species[] }) {
  const values = all.reduce((n, s) => n + s.facts.length + s.sets.reduce((m, x) => m + x.rows.length, 0), 0), papers = new Set(all.flatMap((s) => s.sources.map((x) => x.id))).size;
  const steps: [string, string][] = [["Copied, never estimated", "Each value is copied from a table or sentence, with its unit, its sample and how it was measured."], ["Read twice", "A second reader gets the question without the answer, opens the paper and copies it again. A script compares the two."], ["Checked for retraction", "Every source is looked up. Retracted papers, and papers we could only read in summary, are left out."], ["Reviewed for meaning", "A correct number can still be the wrong species, the wrong strain or the wrong basis. Those are removed."]];
  return <section id="checked" className="border-t border-[var(--line)] px-5 py-24 md:px-8 md:py-32"><h2 className="max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] md:text-6xl">{values.toLocaleString("en")} values from {papers} sources. None from memory.</h2>
    <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([t, d]) => <div key={t}><dt className="text-lg font-medium">{t}</dt><dd className="mut mt-2 leading-7">{d}</dd></div>)}</dl></section>;
}
