"use client";
// Blocks of species content, used by the species page and Compare.
import { useState } from "react";
import type { Fact, MSet, Species } from "@/data/types";
import { BASIS, caveat, cite, ESSENTIAL, facts, how, label, labels, link, MATERIAL, plain, profiles, protein, quality, sample, sets, source, spread, studies, type Hit, type Study } from "@/data/select";
import { Axes, Bars, Choose, FactLine, four, From, Legend, None, Num, Pack, Radar, Ref, seriesName } from "./parts";
import { Table } from "./table";
import { Pic } from "./Pic";
import { address, bibtex, reference, refs } from "@/data/cite";
import { decision, limits, place, tidy, together, topic, years } from "@/data/notes";
import { csv } from "@/data/csv";

export const Name = ({ s }: { s: Species }) => <i>{s.name}</i>;
const up = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
const age = (x: MSet) => { const a = String(x.record.age_group ?? ""); return !a || /^not stated/i.test(a) ? "" : up(a.split(/[;(]/)[0]!.trim()); };
const factor = (h: Hit) => { const f = h.set.record.nitrogen_factor; return /^\d/.test(String(f)) ? `Nitrogen × ${String(f).split(/[;,(]/)[0]!.trim()}` : "Nitrogen factor not stated"; };
/* What was measured. The part is named only when the sample's own name does not. */
const named = (x: MSet) => { const t = sample(x), m = MATERIAL[x.material]!; return `${up(t)}${t.toLowerCase().includes(m.toLowerCase()) || (m === "whole mushroom" && /mushroom|fruiting/i.test(t)) ? "" : `, ${m}`}`; };
/* A note that holds for several rows is written once under the table and marked a, b, c in the rows. A note for one row stays in it. */
function footed(xs: MSet[]) {
  const all = xs.map((x) => String(x.record.caution ?? "")), many = [...new Set(all.filter((t, i) => t && all.indexOf(t) !== i))], mark = (t: string) => String.fromCharCode(97 + many.indexOf(t));
  return { of: (s: Species, i: number) => { const x = xs[i]!, t = all[i]!, last = xs[i - 1]; return <>{last && last.source === x.source && named(last) === named(x) ? <span className="mut">Same sample</span> : named(x)}{caveat(s, x) ? <span className="cav">{up(caveat(s, x))}</span> : null}{!t ? null : many.includes(t) ? <span className="cav">Note {mark(t)}</span> : <Caution of={[x]} />}</>; },
    foot: many.length ? <ul className="foot">{many.map((t) => <li key={t}><span>{mark(t)}</span><span>{t}</span></li>)}</ul> : null };
}

export function ProteinTable({ s }: { s: Species }) {
  const h = protein(s), n = footed(h.map((x) => x.set)); if (!h.length) return <None />;
  return <><Table cols={["Protein", "Sample", "Method", "Source"]} max={5} rows={h.map((x, i) => ({ id: x.set.id, c: [<Num key="n" s={s} x={x.set} r={x.row} className="t-n" />, n.of(s, i), <>{x.set.basis === "dry_weight" ? "" : <>{up(BASIS[x.set.basis]!)}, not dry weight. </>}{factor(x)}</>, <Ref key="r" s={s} x={{ ...x.set, rows: [x.row] }} />] }))} />{n.foot}</>;
}
export function QualityTable({ s, k }: { s: Species; k: "pdcaas" | "diaas" }) {
  const h = quality(s, k), n = footed(h.map((x) => x.set)); if (!h.length) return <p className="none">No peer-reviewed {k.toUpperCase()} found.</p>;
  return <><Table cols={["Score", "Sample", "Age group", "Digestibility", "Source"]} max={6} rows={h.map((x, i) => ({ id: x.set.id, c: [<Num key="n" s={s} x={x.set} r={x.row} className="t-n" />, n.of(s, i), age(x.set) || "Not stated", up(how(x.set) || "Not stated"), <Ref key="r" s={s} x={{ ...x.set, rows: [x.row] }} />] }))} />{n.foot}</>;
}
/* Numbered only where the source gives an order. */
const Ranked = ({ f, ranked, also, each }: ReturnType<typeof limits>[number] & { f?: Fact }) => <>
  {ranked.length ? <ol className="limit">{ranked.map((a) => <li key={a}>{a}</li>)}</ol> : null}
  {each.length ? <ul>{each.map(([a, w]) => <li key={a}><b className="font-semibold">{a}</b> <span className="font-normal">{w}</span></li>)}</ul> : null}
  {also ? <p className="font-normal">{tidy(also)}</p> : null}</>;
export function Limiting({ s }: { s: Species }) {
  const all = limits(s); if (!all.length) return <None />;
  return <Table cols={["Order", "Sample", "Reference pattern", "Source"]} rows={all.map((l) => ({ id: l.fact.id, c: [<Ranked key="l" {...l} />, <>{l.fact.record?.material ? up(MATERIAL[l.fact.record.material] ?? l.fact.record.material) : "Not stated"}<Caution of={[l.fact]} /></>, up(l.fact.record?.reference_pattern ?? "Not stated"), <Ref key="r" s={s} f={l.fact} />] }))} />;
}
/* The same without the table, for Compare's narrow columns. */
export const LimitingList = ({ s }: { s: Species }) => { const all = limits(s); return all.length ? <ul className="flex flex-col gap-5">{all.map((l) => <li key={l.fact.id}><Ranked {...l} /><p className="mut mt-1 text-sm">{up(MATERIAL[l.fact.record?.material ?? ""] ?? l.fact.record?.material ?? "")} <Ref s={s} f={l.fact} /></p><Caution of={[l.fact]} /></li>)}</ul> : <None />; };
export function Amino({ s, split = false }: { s: Species; split?: boolean }) {
  const p = profiles(s), [i, set] = useState(0), x = p[i]; if (!x) return <None />;
  return <div className="flex flex-col gap-5"><Choose name="Sample" items={p} value={i} on={set} text={(q) => `${up(sample(q.set))}, ${plain(q.unit)}, ${cite(source(s, q.set.source))}`} />
    <div className={split ? "two" : "flex flex-col gap-5"}>{(["essential", "other"] as const).filter((o) => x.rows.some((h) => !/^total/.test(h.row.key) && ESSENTIAL.includes(h.row.key) === (o === "essential"))).map((o) => <div key={o}><h4 className="sub">{o === "essential" ? "Essential" : "Other"}, {plain(x.unit)}</h4><Bars s={s} p={x} only={o} /></div>)}</div><p className="mut text-sm">{up(sample(x.set))}, {[BASIS[x.set.basis], caveat(s, x.set)].filter(Boolean).join(", ")} <Ref s={s} x={x.set} /></p><Caution of={[x.set]} /></div>;
}
/* Scores go on an axis only if the paper says where its scale starts and ends. */
const fits = (q: Study) => Number.isFinite(q.min) && Number.isFinite(q.max);
const Grid = ({ s, x }: { s: Species; x: Study }) => <div className="overflow-x-auto"><table className="tb"><thead><tr><th scope="col">Sample</th>{x.keys.map((k) => <th key={k} scope="col">{k.replace(/_/g, " ")}</th>)}</tr></thead><tbody>{x.sets.map((q) => <tr key={q.id}><th scope="row">{seriesName(q, x.sets)}</th>{x.keys.map((k) => { const r = q.rows.find((y) => y.key === k); return <td key={k}>{r ? <Num s={s} x={q} r={r} /> : null}</td>; })}</tr>)}</tbody></table></div>;
export function Taste({ s, as }: { s: Species; as: "axes" | "radar" }) {
  const st = studies(s, "sensory_panel").sort((a, b) => Number(fits(b)) - Number(fits(a))), [i, set] = useState(0), x = st[i]; if (!x) return <None />;
  const shown = four(x.sets), r = x.sets[0]!.record;
  return <div className="flex flex-col gap-4"><Choose name="Panel" items={st} value={i} on={set} text={(q) => `${sample(q.sets[0]!).replace(/\bwith \d+(\.\d+)? ?(%|g)( of)?/, "with")}, ${cite(source(s, q.source))}`} />
    {!fits(x) ? null : shown.length > 1 ? <Legend sets={shown} /> : <p className="text-sm">{sample(shown[0]!)}</p>}{!fits(x) ? <><Grid s={s} x={x} /><p className="mut text-sm">The paper does not fully state its scale.</p></> : as === "radar" && x.keys.length > 2 && x.keys.length <= 10 ? <Radar s={s} st={x} sets={shown} /> : <Axes s={s} st={x} sets={shown} />}
    <Caution of={x.sets} /><p className="mut max-w-prose text-sm leading-5">{r.panel_size ? `${r.panel_size} ${r.panel_type ?? "panellists"}. ` : ""}{r.scale_words ? `${r.scale_words}. ` : ""}{["test_product", "commercial_product"].includes(x.sets[0]!.material) ? "Scores are for the finished food. " : ""}<Ref s={s} x={x.sets[0]!} />{fits(x) && x.sets.length > shown.length ? ` ${shown.length} of ${x.sets.length} samples shown.` : ""}</p></div>;
}
export function Texture({ s }: { s: Species }) {
  const st = studies(s, "texture"), [i, set] = useState(0), x = st[i]; if (!x) return <None />;
  return <div className="flex flex-col gap-3"><Choose name="Study" items={st} value={i} on={set} text={(q) => `${up(sample(q.sets[0]!))}, ${cite(source(s, q.source))}`} />
    <Grid s={s} x={x} />
    <Caution of={x.sets} /><p className="mut text-sm">{x.sets[0]!.record.instrument ? `Instrument: ${x.sets[0]!.record.instrument}. ` : ""}<Ref s={s} x={x.sets[0]!} /></p></div>;
}
export function Label({ s }: { s: Species }) {
  const l = labels(s), [i, set] = useState(0), x = l[i]; if (!x) return <None />;
  return <div className="label"><Pack s={s} x={x} /><div className="flex min-w-0 flex-col gap-4"><Choose name="Sample" items={l} value={i} on={set} text={(q) => `${up(sample(q))}, ${BASIS[q.basis]}, ${cite(source(s, q.source))}`} /><Caution of={[x]} /></div></div>;
}

/* What a reader must know before using the value, printed right beside it. */
export const Caution = ({ of }: { of: { id: string; record?: Record<string, string | number> }[] }) => { const n = [...new Set(of.map((x) => x.record?.caution).filter(Boolean))]; return n.length ? <div className="caution">{n.map((t) => <p key={String(t)}>{t}</p>)}</div> : null; };
const R = (f: Fact) => f.record ?? {};
export const Foods = ({ s }: { s: Species }) => { const f = facts(s, "analogue_study"); return f.length ? <Table cols={["Food", "Fungus added", "Result", "Source"]} rows={f.map((x) => ({ id: x.id, c: [up(R(x).product_type ?? ""), <>{up(R(x).form_used ?? "")}<span className="mut block">{up(R(x).inclusion_level ?? "")}</span></>, <>{tidy(up(R(x).main_result ?? x.value))}<Caution of={[x]} /></>, <Ref key="r" s={s} f={x} />] }))} /> : <None>No published study found.</None>; };
export const Products = ({ s }: { s: Species }) => { const f = facts(s, "product"); return f.length ? <Table cols={["Product", "Type", "Company", "Source"]} rows={f.map((x) => ({ id: x.id, c: [tidy(x.value), <>{up(R(x).product_type ?? "")}<Caution of={[x]} /></>, up(R(x).company ?? ""), <Ref key="r" s={s} f={x} />] }))} /> : <None>No product found.</None>; };
export const Rulings = ({ s }: { s: Species }) => { const f = together([...facts(s, "approval"), ...facts(s, "regulatory_note")], place); return f.length ? <Table max={8} cols={["Region", "Decision", "Covers", "Source"]} rows={f.map((x) => ({ id: x.id, group: place(x), c: [place(x), <><b className="font-medium">{decision(x)}</b>{years(x) ? <span className="mut block">{years(x)}</span> : null}</>, <>{tidy(x.value)}<Caution of={[x]} /></>, <Ref key="r" s={s} f={x} />] }))} /> : <None>No ruling found.</None>; };
export const Safety = ({ s }: { s: Species }) => { const f = together(facts(s, "safety_note"), topic); return f.length ? <Table max={8} cols={["Topic", "Finding", "Source"]} rows={f.map((x) => { const t = topic(x); return { id: x.id, group: t, c: [t, <>{tidy(x.value.replace(new RegExp(`^${t}: `), ""))}<Caution of={[x]} /></>, <Ref key="r" s={s} f={x} />] }; })} /> : <None>No published safety finding found.</None>; };
export const Production = ({ s }: { s: Species }) => { const f = facts(s, "production"); return f.length ? <Table cols={["Form", "How it is made", "Source"]} rows={f.map((x) => ({ id: x.id, c: [up(MATERIAL[R(x).form ?? ""] ?? R(x).form ?? ""), <>{tidy(x.value)}<Caution of={[x]} /></>, <Ref key="r" s={s} f={x} />] }))} /> : <None />; };
/* "DSM 3056" names its collection already; "62454" at ATCC does not. */
const strainNo = (f: Fact) => { const n = String(R(f).number ?? ""), c = String(R(f).collection ?? "").split(" (")[0]!; return c === "ATCC" && !n.startsWith("ATCC") ? `ATCC ${n}` : /^[A-Za-z]/.test(n) || c.length > 12 ? n : `${c} ${n}`; };
/* What the source adds after the number, such as the strain's own name. */
const strainMore = (f: Fact) => { const n = String(R(f).number ?? ""), i = f.value.indexOf(n), rest = i < 0 || i > 24 ? "" : f.value.slice(i + n.length).replace(/^[\s,:;.]+/, "").replace(/^\(([^()]*)\)$/, "$1"); return f.value.trim() === n || f.value === strainNo(f) ? "" : rest && !/^(which|=|\()/.test(rest) ? up(tidy(rest)) : f.value.endsWith(n) ? "" : tidy(f.value); };
export function Strains({ s }: { s: Species }) {
  const every = facts(s, "strain"), key = (f: Fact) => `${R(f).collection}|${R(f).number}`, f = every.filter((x, i) => every.findIndex((y) => key(y) === key(x)) === i), held = (x: Fact) => { const c = String(R(x).collection ?? "").replace(/^none given: /, ""); return up(/^not stated/.test(c) || !c ? "Not stated" : c.replace(/ \(deposit identifier given in the notice\)$/, "")); };
  return f.length ? <Table cols={["Strain", "Used for", "Held by", "Source"]} rows={f.map((x) => ({ id: x.id, c: [<>{strainNo(x)}{strainMore(x) ? <span className="mut block font-normal">{strainMore(x)}</span> : null}</>, <>{up(R(x).used_for && !/^not stated$/.test(R(x).used_for!) ? R(x).used_for!.replace(/^not stated; /, "") : "Not stated")}<Caution of={every.filter((y) => key(y) === key(x))} /></>, source(s, x.source).kind === "catalogue" ? <a key="a" className="lk" href={link(source(s, x.source))} target="_blank" rel="noreferrer">{held(x)}</a> : held(x), <Ref key="r" s={s} f={x} />] }))} /> : <None>No catalogue strain confirmed.</None>;
}
export const Notes = ({ s, field, name }: { s: Species; field: string; name: string }) => <Table cols={["Sample", name, "Source"]} rows={facts(s, field).map((x) => ({ id: x.id, c: [up(String(R(x).material ?? "").split(/[;,(]/).map((m) => MATERIAL[m.trim()] ?? m)[0] ?? ""), <>{tidy(x.value)}<Caution of={[x]} /></>, <Ref key="r" s={s} f={x} />] }))} />;
export const Synonyms = ({ s }: { s: Species }) => <ul className="syn">{facts(s, "synonym").map((x) => <li key={x.id}><FactLine s={s} f={x} /><Caution of={[x]} /></li>)}</ul>;
export const hasNotes = (s: Species, field: string) => facts(s, field).length > 0;
/* Short lists for Compare. */
export const UseList = ({ s }: { s: Species }) => { const G = ({ t, f, say }: { t: string; f: Fact[]; say: (x: Fact) => string }) => <div><h3 className="sub">{t}</h3>{f.length ? <ul className="flex flex-col gap-2">{f.map((x) => <li key={x.id}>{say(x)} <Ref s={s} f={x} /><Caution of={[x]} /></li>)}</ul> : <None>None found</None>}</div>;
  return <div className="flex flex-col gap-6"><G t="On sale" f={facts(s, "product")} say={(x) => tidy(x.value)} /><G t="Regulators" f={facts(s, "approval")} say={(x) => `${place(x)}: ${decision(x)}. ${tidy(x.value)}`} /><G t="Foods tested" f={facts(s, "analogue_study")} say={(x) => tidy(x.value)} /></div>; };
export const StrainList = ({ s }: { s: Species }) => { const f = facts(s, "strain"); return f.length ? <ul className="flex flex-col gap-2">{f.map((x) => <li key={x.id}>{strainNo(x)} <Ref s={s} f={x} /></li>)}</ul> : <None />; };
const save = (name: string, type: string, text: string) => { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };

/* Protein quality beyond the two headline scores: digestibility, rat studies and the rest. */
export function MoreQuality({ s }: { s: Species }) {
  const x = sets(s, "protein_quality").flatMap((q) => q.rows.filter((r) => !["pdcaas", "diaas"].includes(r.key)).map((r) => ({ q, r }))), y = together(x, (h) => h.r.key), n = footed(y.map((h) => h.q)); if (!x.length) return null;
  return <><Table cols={["Measure", "Result", "Sample", "Digestibility", "Source"]} rows={y.map(({ q, r }, i) => ({ id: `${q.id}#${r.key}`, group: r.key, c: [label(r.key), <Num key="n" s={s} x={q} r={r} />, n.of(s, i), up(how(q) || "Not stated"), <Ref key="r" s={s} x={{ ...q, rows: [r] }} />] }))} />{n.foot}</>;
}

/* Tables from one study often share a sample name, so say what sets each apart: the part, then the treatment. */
const tableName = (q: MSet, all: MSet[]) => { const twins = all.filter((y) => y.source === q.source && sample(y) === sample(q)); if (twins.length < 2) return sample(q); const same = twins.filter((y) => y.material === q.material && y.basis === q.basis), own = same.length > 1 ? seriesName(q, same) : ""; return [sample(q), new Set(twins.map((y) => y.material)).size > 1 ? MATERIAL[q.material] : "", own && own.toLowerCase() !== sample(q).toLowerCase() ? own.replace(/^./, (c) => c.toLowerCase()) : ""].filter(Boolean).join(", "); };
/* Every measured value, table by table, including those no chart above has room for. */
const TABLES: [string, string][] = [["composition", "Nutrition"], ["amino_acids", "Amino acids"], ["protein_quality", "Protein quality"], ["taste_compounds", "Taste compounds"], ["sensory_panel", "Sensory panels"], ["texture", "Texture"], ["dimensions", "Dimensions"]];
export function AllData({ s }: { s: Species }) {
  return <div className="all">{TABLES.map(([k, t]) => { const x = sets(s, k); return x.length ? <details key={k}><summary><span>{t}</span><span className="mut">{x.length} {x.length === 1 ? "table" : "tables"}</span></summary><div className="all-in">{x.map((q) => (
      <details key={q.id}><summary><span>{up(tableName(q, x))}</span><span className="mut">{[BASIS[q.basis], `${q.rows.length} ${q.rows.length === 1 ? "value" : "values"}`, `[${refs(s).n.get(q.source)}]`].filter(Boolean).join("  ")}</span></summary>
        <div className="pb-5"><Caution of={[q]} /><dl className="mt-3 grid gap-x-10 sm:grid-cols-2">{q.rows.map((r) => <div key={r.key} className="flex min-w-0 items-baseline justify-between gap-4 border-b border-[var(--line)] py-1.5"><dt className="mut min-w-0 break-words">{label(r.key)}</dt><dd className="shrink-0 text-right"><Num s={s} x={q} r={r} /></dd></div>)}</dl></div></details>))}</div></details> : null; })}</div>;
}
export const SaveCsv = ({ s }: { s: Species }) => <button type="button" className="btn" onClick={() => save(`mycoprot-${s.slug}.csv`, "text/csv", csv(s))}>Download CSV</button>;
export const SaveBib = ({ s }: { s: Species }) => { const [done, set] = useState(false); return <button type="button" className="btn" onClick={() => { save(`mycoprot-${s.slug}.bib`, "application/x-bibtex", bibtex(s)); set(true); setTimeout(() => set(false), 2000); }}>{done ? "Saved" : "Download BibTeX"}</button>; };

/* Every source in full, then every picture and scan with its maker and licence. */
export function Credits({ s }: { s: Species }) {
  const scans = s.scans ?? [], { groups, n } = refs(s);
  return <div className="flex flex-col gap-10 text-sm leading-5">
    {groups.map(([t, x]) => <section key={t}><h3 className="h3">{t}</h3><ol className="cites">{x.map((q) => <li key={q.id} id={`ref-${n.get(q.id)}`}><span className="mut">{n.get(q.id)}</span><span className="min-w-0 break-words">{reference(q)} {address(q) ? <a className="lk" href={address(q)} target="_blank" rel="noreferrer">{q.doi ? `doi:${q.doi}` : new URL(address(q)).hostname.replace(/^www\./, "")}</a> : null}</span></li>)}</ol></section>)}
    {scans.length ? <section><h3 className="h3">3D scan</h3><ul className="flex max-w-prose flex-col gap-4">{scans.map((x) => <li key={x.file}><p>“<a className="lk" href={x.source_page} target="_blank" rel="noreferrer">{x.title}</a>” by <a className="lk" href={x.creator_url} target="_blank" rel="noreferrer">{x.creator}</a>, {x.site}, {x.published}. Licensed under <a className="lk" href={x.licence_url} target="_blank" rel="noreferrer">{x.licence}</a>.</p><p className="mut">{x.method}. Named by its maker as: {x.taxon_as_named}. {x.taxon_basis ? `${x.taxon_basis}. ` : ""}Our changes: {x.changes.replace(/^./, (c) => c.toLowerCase())}</p></li>)}</ul></section> : null}
    {s.images.length ? <section><h3 className="h3">Images</h3><p className="mut mb-4">Resized for the web. Crops are noted.</p><ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">{s.images.map((i) => <li key={i.file} className="grid grid-cols-[4.5rem_1fr] gap-3"><Pic i={i} alt="" sizes="72px" className="h-14 w-full rounded-sm object-cover" /><div className="min-w-0"><p className="line-clamp-2">{i.what}</p><p className="mut break-words">{i.creator}. <a className="lk" href={i.licence_url} target="_blank" rel="noreferrer">{i.licence}</a>. <a className="lk" href={i.source_page} target="_blank" rel="noreferrer">Original</a></p></div></li>)}</ul></section> : null}
    <section><h3 className="h3">3D illustration</h3><p className="max-w-prose">Drawn in code for Mycoprot. Its sources are listed beside the model.</p></section>
  </div>;
}

/* What Compare lines up. A difference in basis or factor is said out loud instead of being smoothed over. */
export const mixed = (ss: Species[]) => { const f = ss.map((s) => protein(s)[0]).filter(Boolean).map((h) => `${h!.set.basis} ${h!.set.record.nitrogen_factor}`); return new Set(f).size > 1; };
const rivals = (s: Species, h: Hit) => (h.row.key === "protein" ? protein(s) : quality(s, h.row.key));
export const Cell = ({ s, h, big }: { s: Species; h?: Hit; big?: string }) => h ? <div><Num s={s} x={h.set} r={h.row} className={big} /><p className="mut mt-1 text-sm leading-5">{[up(sample(h.set)), h.row.key === "protein" ? `${h.set.basis === "dry_weight" ? "" : `${BASIS[h.set.basis]}, not dry weight; `}${factor(h).toLowerCase()}` : [age(h.set).toLowerCase(), how(h.set)].filter(Boolean).join("; "), spread(h, rivals(s, h)), caveat(s, h.set)].filter(Boolean).join("; ")}. <From s={s} id={h.set.source} /></p><Caution of={[h.set]} /></div> : <None />;
