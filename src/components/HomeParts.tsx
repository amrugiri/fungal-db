// The parts of the home page that only need reading. They render on the server and send no code or data of their own.
import { best, caveat, cite, hits, how, link, row, sample, sets, show, source, studies, unitOf } from "@/data/select";
import type { Species } from "@/data/types";

/* One verified record shown in full: value, source quote, citation, sample and study qualifiers. */
export function Trace({ all }: { all: Species[] }) {
  const s = all.find((x) => hits(x, "protein_quality", "diaas").length) ?? all.find((x) => best.protein(x)); if (!s) return null;
  const h = best.diaas(s) ?? best.protein(s)!, src = source(s, h.set.source), age = String(h.set.record.age_group ?? "").split(/[;(]/)[0]!.trim(), catches = [how(h.set), caveat(s, h.set), h.set.record.subjects && /n ?=/.test(String(h.set.record.subjects)) ? `sample: ${String(h.set.record.subjects).replace(/^none \(|\)$/g, "")}` : "", src.funding && !/^not stated/i.test(src.funding) ? `funding: ${src.funding}` : ""].filter(Boolean);
  return (
    <section className="border-t border-[var(--line)] px-5 py-16 md:px-8 md:py-20">
      <h2 className="text-2xl font-semibold tracking-[-0.02em] md:text-3xl">Example record</h2>
      <div className="mt-8 grid gap-x-10 gap-y-8 lg:grid-cols-[18rem_1fr_1fr]">
        <div><p className="mut text-sm">{h.row.key === "diaas" ? "DIAAS" : "Protein"}, <i>{s.name}</i>{age ? `, ${age}` : ""}</p><p className="mt-1 text-[clamp(4.5rem,10vw,8rem)] font-semibold leading-[0.88] tracking-[-0.05em] tabular-nums">{show(h.row)}<span className="text-[0.32em] font-normal tracking-normal text-[var(--mut)]">{unitOf(h.row)}</span></p></div>
        <div className="flex flex-col gap-6"><div><h3 className="mut mb-1.5 text-sm">Quote</h3><blockquote className="text-lg leading-7">“{h.row.quote}”</blockquote></div><div><h3 className="mut mb-1.5 text-sm">Source</h3><p className="leading-6"><a className="lk" href={link(src)} target="_blank" rel="noreferrer">{cite(src)}</a>. {src.title}. {src.venue}</p></div></div>
        <div className="flex flex-col gap-6"><div><h3 className="mut mb-1.5 text-sm">Material tested</h3><p className="leading-6">{sample(h.set)}</p></div>{catches.length ? <div><h3 className="mut mb-1.5 text-sm">Notes</h3><ul className="flex flex-col gap-2 leading-6">{catches.map((c) => <li key={c}>{c.replace(/^./, (q) => q.toUpperCase())}</li>)}</ul></div> : null}</div>
      </div>
    </section>
  );
}

/* Fields with no verified published value for each species. */
const GAPS: [string, (s: Species) => boolean][] = [["PDCAAS", (s) => !best.pdcaas(s)], ["DIAAS", (s) => !best.diaas(s)], ["sensory panel with stated scale", (s) => !studies(s, "sensory_panel").some((x) => Number.isFinite(x.min) && Number.isFinite(x.max))], ["regulatory clearance as protein food", (s) => s.ladder.approved !== true], ["dietary fibre", (s) => !sets(s, "composition").some((x) => row(x, "fibre"))], ["tryptophan", (s) => !sets(s, "amino_acids").some((x) => row(x, "tryptophan"))]];
export function Missing({ all }: { all: Species[] }) {
  const open = all.map((s) => ({ s, g: GAPS.filter(([, f]) => f(s)).map(([t]) => t) })).filter((x) => x.g.length); if (!open.length) return null;
  return <section className="border-t border-[var(--line)] px-5 py-16 md:px-8 md:py-20"><h2 className="text-2xl font-semibold tracking-[-0.02em] md:text-3xl">Missing data</h2><p className="mut mt-2 max-w-prose">Fields with no verified value in the database.</p>
    <dl className="mt-8 flex flex-col">{open.map(({ s, g }) => <div key={s.slug} className="grid gap-x-10 gap-y-1 border-t border-[var(--line)] py-4 md:grid-cols-[18rem_1fr]"><dt className="text-lg font-medium"><i>{s.name}</i></dt><dd className="leading-7">{g.join(", ").replace(/^./, (c) => c.toUpperCase())}</dd></div>)}</dl></section>;
}

export function Checked({ all }: { all: Species[] }) {
  const values = all.reduce((n, s) => n + s.facts.length + s.sets.reduce((m, x) => m + x.rows.length, 0), 0), papers = new Set(all.flatMap((s) => s.sources.map((x) => x.id))).size;
  return (
    <section id="methods" className="border-t border-[var(--line)] px-5 py-16 md:px-8 md:py-20">
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-[18rem_1fr]">
        <div><h2 className="text-2xl font-semibold tracking-[-0.02em] md:text-3xl">Methods</h2><p className="mut mt-2 text-sm tabular-nums">{values.toLocaleString("en")} verified values from {papers} sources</p></div>
        <div className="flex max-w-[62ch] flex-col gap-4 leading-7">
          <p>Values are copied from papers, regulatory documents, culture collections and product pages, with the unit, the sample and the sentence they came from. Nothing is estimated, averaged or converted.</p>
          <p>Each source is checked for retraction. A second reader finds each value again without seeing the first answer, and a script compares the two. Values filed under the wrong species, strain, material or basis are removed.</p>
        </div>
      </div>
    </section>
  );
}
