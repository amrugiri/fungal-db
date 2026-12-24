"use client";
// Blocks of species content, used by the species page and Compare.
import { useState } from "react";
import type { MSet, Species } from "@/data/types";
import { BASIS, caveat, cite, facts, hits, how, label, labels, LADDER, link, MATERIAL, profiles, proof, protein, quality, sample, sets, show, source, spread, studies, type Hit } from "@/data/select";
import { Axes, Bars, Choose, FactLine, four, From, Legend, None, Num, Pack, Radar, seriesName } from "./parts";
import type { Study } from "@/data/select";
import { address, bibtex, reference } from "@/data/cite";
import { csv } from "@/data/csv";

export const Name = ({ s }: { s: Species }) => <i>{s.name}</i>;
// Some papers list names by country. Prefer the English one, and drop the country.
export const common = (s: Species) => { const n = facts(s, "common_name")[0]?.value.split(/[,;]/).map((x) => x.trim()) ?? [], x = n.find((y) => /\((USA|UK|US|English)\)/.test(y)) ?? n[0]; return x ? x.replace(/\s*\([^)]*\)$/, "").replace(/^./, (c) => c.toUpperCase()) : null; };
export const hero = (s: Species) => s.images.find((i) => i.role === "hero") ?? s.images[0];
const where = (s: Species, h: Hit) => `${sample(h.set)} (${cite(source(s, h.set.source))})`;
const factor = (h: Hit) => { const f = h.set.record.nitrogen_factor; return /^\d/.test(String(f)) ? `nitrogen × ${String(f).split(/[;,(]/)[0]!.trim()}` : "factor not stated"; };

export function Protein({ s, big }: { s: Species; big: string }) {
  const h = protein(s), [i, set] = useState(0), x = h[i];
  return x ? <div className="flex flex-col gap-2"><Num s={s} x={x.set} r={x.row} className={big} /><p className="mut text-sm">{x.set.basis === "dry_weight" ? "of dry weight" : `${BASIS[x.set.basis]}, not dry weight`}, {MATERIAL[x.set.material]}, {factor(x)}{spread(x, h) ? `; ${spread(x, h)}` : ""}{caveat(s, x.set) ? `; ${caveat(s, x.set)}` : ""}</p><Caution of={[x.set]} /><Choose name="Study" items={h} value={i} on={set} text={(q) => `${show(q.row)}: ${where(s, q)}`} /></div> : <None />;
}
export function Quality({ s, k, big }: { s: Species; k: "pdcaas" | "diaas"; big: string }) {
  const h = quality(s, k), [i, set] = useState(0), x = h[i];
  return x ? <div className="flex flex-col gap-2"><Num s={s} x={x.set} r={x.row} className={big} /><p className="mut text-sm">{MATERIAL[x.set.material]}{x.set.record.age_group && x.set.record.age_group !== "not stated" ? `, ${String(x.set.record.age_group).split(/[;(]/)[0]!.trim()}` : ""}{spread(x, h) ? `; ${spread(x, h)}` : ""}{how(x.set) ? `; ${how(x.set)}` : ""}{caveat(s, x.set) ? `; ${caveat(s, x.set)}` : ""}</p><Caution of={[x.set]} /><Choose name="Sample" items={h} value={i} on={set} text={(q) => `${show(q.row)}: ${sample(q.set)}${q.set.record.age_group ? `, ${String(q.set.record.age_group).split(/[;(]/)[0]}` : ""}`} /></div>
    : <div className="flex flex-col gap-2"><None /><p className="mut max-w-[34ch] text-sm">We found no peer-reviewed {k.toUpperCase()} for this species.</p></div>;
}
export const Limiting = ({ s }: { s: Species }) => { const f = facts(s, "limiting_amino_acid"); return f.length ? <ul className="flex flex-col gap-2">{f.map((x) => <li key={x.id}><FactLine s={s} f={x} /><p className="mut text-sm">Against {x.record?.reference_pattern ?? "a pattern the source does not state"}</p></li>)}</ul> : <None />; };
export function Amino({ s, split = false }: { s: Species; split?: boolean }) {
  const p = profiles(s), [i, set] = useState(0), x = p[i]; if (!x) return <None />;
  return <div className="flex flex-col gap-4"><Choose name="Study" items={p} value={i} on={set} text={(q) => `${q.unit}, ${sample(q.set)} (${cite(source(s, q.set.source))})`} />
    <div className={split ? "grid gap-x-10 gap-y-6 md:grid-cols-2" : "flex flex-col gap-5"}>{(["essential", "other"] as const).map((o) => <div key={o}><h4 className="mut mb-1 text-sm">{o === "essential" ? "Essential" : "Other"}, {x.unit}</h4><Bars s={s} p={x} only={o} /></div>)}</div>{caveat(s, x.set) ? <p className="mut text-sm">This is {caveat(s, x.set)}.</p> : null}</div>;
}
/* Scores go on an axis only if the paper says where its scale starts and ends. */
const fits = (q: Study) => Number.isFinite(q.min) && Number.isFinite(q.max);
const Grid = ({ s, x }: { s: Species; x: Study }) => <div className="overflow-x-auto"><table className="tb"><thead><tr><th scope="col">Sample</th>{x.keys.map((k) => <th key={k} scope="col">{k.replace(/_/g, " ")}</th>)}</tr></thead><tbody>{x.sets.map((q) => <tr key={q.id}><th scope="row">{seriesName(q, x.sets)}</th>{x.keys.map((k) => { const r = q.rows.find((y) => y.key === k); return <td key={k}>{r ? <Num s={s} x={q} r={r} /> : null}</td>; })}</tr>)}</tbody></table></div>;
export function Taste({ s, as }: { s: Species; as: "axes" | "radar" }) {
  const st = studies(s, "sensory_panel").sort((a, b) => Number(fits(b)) - Number(fits(a))), [i, set] = useState(0), x = st[i]; if (!x) return <None />;
  const shown = four(x.sets), r = x.sets[0]!.record;
  return <div className="flex flex-col gap-4"><Choose name="Panel" items={st} value={i} on={set} text={(q) => `${sample(q.sets[0]!).replace(/\bwith \d+(\.\d+)? ?(%|g)( of)?/, "with")} (${cite(source(s, q.source))})`} />
    {!fits(x) ? null : shown.length > 1 ? <Legend sets={shown} /> : <p className="text-sm">{sample(shown[0]!)}</p>}{!fits(x) ? <><Grid s={s} x={x} /><p className="max-w-prose text-sm leading-5">Shown as a table because the paper does not fully state its scale.</p></> : as === "radar" && x.keys.length > 2 && x.keys.length <= 10 ? <Radar s={s} st={x} sets={shown} /> : <Axes s={s} st={x} sets={shown} />}
    <Caution of={x.sets} /><p className="mut max-w-prose text-sm leading-5">{r.panel_size ? `${r.panel_size} ${r.panel_type ?? "panellists"}. ` : ""}{r.scale_words ? `${r.scale_words}. ` : ""}{["test_product", "commercial_product"].includes(x.sets[0]!.material) ? "These are scores for the finished food, not the plain fungus. " : ""}<From s={s} id={x.source} />{fits(x) && x.sets.length > shown.length ? `. ${shown.length} of ${x.sets.length} samples shown.` : ""}</p></div>;
}
export function Texture({ s }: { s: Species }) {
  const st = studies(s, "texture"), [i, set] = useState(0), x = st[i]; if (!x) return <None />;
  return <div className="flex flex-col gap-3"><Choose name="Study" items={st} value={i} on={set} text={(q) => `${sample(q.sets[0]!)} (${cite(source(s, q.source))})`} />
    <Grid s={s} x={x} />
    <Caution of={x.sets} /><p className="mut text-sm">{sample(x.sets[0]!)}. {String(x.sets[0]!.record.instrument ?? "")}</p></div>;
}
export function Label({ s }: { s: Species }) { const l = labels(s), [i, set] = useState(0), x = l[i]; return x ? <div className="flex flex-col gap-3"><Choose name="Sample" items={l} value={i} on={set} text={(q) => `${sample(q)}, ${BASIS[q.basis]} (${cite(source(s, q.source))})`} /><Pack s={s} x={x} /><Caution of={[x]} /></div> : <None />; }

/* What the reviewer wants said wherever a value is shown. */
export const Caution = ({ of }: { of: { id: string; record?: Record<string, string | number> }[] }) => { const n = [...new Set(of.map((x) => x.record?.caution).filter(Boolean))]; return n.length ? <div className="caution">{n.map((t) => <p key={String(t)}>{t}</p>)}</div> : null; };
const ONLY: Record<string, string> = { approved: "Cleared only for other uses, not as a protein food.", on_sale: "Sold only in products that are not protein foods.", tested: "Made into food, but with a caution.", composition: "Measured, but with a caution." };
export const Steps = ({ s, className = "" }: { s: Species; className?: string }) => <ol className={className}>{LADDER.map(([k, t, d]) => { const p = proof(s, k), at = s.ladder[k]; return <li key={k} className="step"><p className="flex items-center gap-2 font-medium"><span className="tick" data-on={at === true ? "" : undefined} data-half={at === "limited" ? "" : undefined} aria-hidden="true" />{t}</p><p className="mut text-sm">{at === true ? d : at ? ONLY[k] : "No proof found."}</p>{p.length ? <ul className="mt-2 flex flex-col gap-2 text-sm leading-5">{p.slice(0, 5).map((f) => <li key={f.id}><FactLine s={s} f={f} />{f.field === "product" && f.record?.company ? <span className="mut"> {f.record.company}, {f.record.product_type}</span> : null}<Caution of={[f]} /></li>)}{p.length > 5 ? <li className="mut">and {p.length - 5} more</li> : null}</ul> : null}</li>; })}</ol>;
export const Dots = ({ s }: { s: Species }) => <span className="inline-flex gap-1.5" role="img" aria-label={LADDER.map(([k, t]) => `${t}: ${s.ladder[k] === true ? "yes" : s.ladder[k] ? "only for other uses" : "no proof"}`).join(", ")}>{LADDER.map(([k]) => <span key={k} className="tick" data-on={s.ladder[k] === true ? "" : undefined} data-half={s.ladder[k] === "limited" ? "" : undefined} />)}</span>;
export function Strains({ s }: { s: Species }) { const f = facts(s, "strain").filter((x, i, a) => a.findIndex((y) => y.record?.collection === x.record?.collection && y.record?.number === x.record?.number) === i); return f.length ? <ul className="flex flex-col gap-3">{f.map((x) => <li key={x.id} className="leading-5"><FactLine s={s} f={x}><b className="font-medium">{x.record?.collection} {String(x.record?.number ?? "").replace(String(x.record?.collection ?? ""), "").trim()}</b></FactLine><p className="mut text-sm">{x.record?.used_for && !/^not stated/.test(x.record.used_for) ? x.record.used_for : "Use not stated"}. <a className="lk" href={link(source(s, x.source))} target="_blank" rel="noreferrer">{source(s, x.source).kind === "catalogue" ? "Catalogue page" : cite(source(s, x.source))}</a></p></li>)}</ul> : <None>No catalogue strain confirmed</None>; }
const RANKS = ["kingdom", "phylum", "class", "order", "family", "genus"];
export function Taxonomy({ s }: { s: Species }) { const l = facts(s, "lineage"); return <><dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">{RANKS.map((r) => { const f = l.find((x) => x.record?.rank?.toLowerCase() === r); return <div key={r} className="contents"><dt className="mut capitalize">{r}</dt><dd>{f ? <FactLine s={s} f={f}>{r === "genus" ? <i>{f.value}</i> : f.value}</FactLine> : <None />}</dd></div>; })}<dt className="mut">Species</dt><dd>{(() => { const f = facts(s, "accepted_name")[0]; return f ? <FactLine s={s} f={f}><i>{s.name}</i> {f.record?.authority}</FactLine> : <i>{s.name}</i>; })()}</dd></dl><Caution of={facts(s, "accepted_name")} /></>; }
/* Worded facts, each opening its sentence. Nothing is cut off: a hidden safety note is worse than a long list. */
export const Notes = ({ s, field }: { s: Species; field: string }) => <ul className="flex flex-col gap-3 leading-6">{facts(s, field).map((x) => <li key={x.id}><FactLine s={s} f={x} /><Caution of={[x]} /></li>)}</ul>;
export const hasNotes = (s: Species, field: string) => facts(s, field).length > 0;
const save = (name: string, type: string, text: string) => { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };

/* Protein quality beyond the two headline scores: digestibility, rat studies and the rest. */
export function MoreQuality({ s }: { s: Species }) {
  const x = sets(s, "protein_quality").map((q) => ({ ...q, rows: q.rows.filter((r) => !["pdcaas", "diaas"].includes(r.key)) })).filter((q) => q.rows.length); if (!x.length) return null;
  return <ul className="flex flex-col gap-6">{x.map((q, i) => <li key={q.id}><dl className="flex flex-wrap gap-x-8 gap-y-3">{q.rows.map((r) => <div key={r.key}><dt className="mut text-sm">{label(r.key)}</dt><dd className="text-xl font-semibold"><Num s={s} x={q} r={r} /></dd></div>)}</dl><p className="mut mt-1 text-sm leading-5">{sample(q)}{how(q) ? `; ${how(q)}` : ""}. <From s={s} id={q.source} /></p>{x.findIndex((y) => y.record.caution === q.record.caution) === i ? <Caution of={[q]} /> : null}</li>)}</ul>;
}

/* Tables from one study often share a sample name, so say what sets each apart: the part, then the treatment. */
const tableName = (q: MSet, all: MSet[]) => { const twins = all.filter((y) => y.source === q.source && sample(y) === sample(q)); if (twins.length < 2) return sample(q); const same = twins.filter((y) => y.material === q.material && y.basis === q.basis), own = same.length > 1 ? seriesName(q, same) : ""; return [sample(q), new Set(twins.map((y) => y.material)).size > 1 ? MATERIAL[q.material] : "", own && own.toLowerCase() !== sample(q).toLowerCase() ? own.replace(/^./, (c) => c.toLowerCase()) : ""].filter(Boolean).join(", "); };
/* Every measured value, table by table, including those no chart above has room for. */
const TABLES: [string, string][] = [["composition", "Nutrition"], ["amino_acids", "Amino acids"], ["protein_quality", "Protein quality"], ["taste_compounds", "Taste compounds"], ["sensory_panel", "Tasting panels"], ["texture", "Texture by instrument"], ["dimensions", "Size and shape"]];
export function AllData({ s }: { s: Species }) {
  return <div className="flex flex-col gap-8"><p><button type="button" className="hit lk" onClick={() => save(`mycoprot-${s.slug}.csv`, "text/csv", csv(s))}>Download everything as a spreadsheet</button></p>
    {TABLES.map(([k, t]) => { const x = sets(s, k); return x.length ? <section key={k}><h3 className="mb-1 text-lg font-semibold">{t}</h3><div className="border-t border-[var(--line)]">{x.map((q) => (
      <details key={q.id} className="border-b border-[var(--line)]"><summary className="flex min-h-11 cursor-pointer flex-wrap items-baseline justify-between gap-x-6 py-2.5"><span className="min-w-0 max-w-[60ch]">{tableName(q, x)}</span><span className="mut text-sm">{[BASIS[q.basis], cite(source(s, q.source)), `${q.rows.length} ${q.rows.length === 1 ? "value" : "values"}`].filter(Boolean).join(", ")}</span></summary>
        <div className="pb-5"><Caution of={[q]} /><dl className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{q.rows.map((r) => <div key={r.key} className="flex min-w-0 items-baseline justify-between gap-4 border-b border-[var(--line)] py-1.5"><dt className="mut min-w-0 break-words">{label(r.key)}</dt><dd className="shrink-0 text-right"><Num s={s} x={q} r={r} /></dd></div>)}</dl></div></details>))}</div></section> : null; })}</div>;
}

const KINDS: [string, string[]][] = [["Papers", ["journal", "review"]], ["Regulators", ["regulatory"]], ["Culture collections", ["catalogue"]], ["Makers’ own pages", ["product_page"]], ["Names and classification", ["taxonomy_db"]]];
/* Every source in full, then every picture and scan with its maker and licence. */
export function Credits({ s }: { s: Species }) {
  const [done, setDone] = useState(false), scans = s.scans ?? [];
  const get = () => { save(`mycoprot-${s.slug}.bib`, "application/x-bibtex", bibtex(s)); setDone(true); setTimeout(() => setDone(false), 2000); };
  return <div className="flex flex-col gap-10 text-sm leading-5">
    <div><button type="button" className="hit lk" onClick={get}>{done ? "Saved" : "Download all as BibTeX"}</button></div>
    {KINDS.map(([t, k]) => { const x = s.sources.filter((q) => k.includes(q.kind)).sort((a, b) => a.authors.localeCompare(b.authors)); return x.length ? <section key={t}><h3 className="mb-3 text-base font-semibold">{t}</h3><ol className="grid gap-x-10 gap-y-3 md:grid-cols-2">{x.map((q) => <li key={q.id} className="break-words pl-5 -indent-5">{reference(q)} {address(q) ? <a className="lk" href={address(q)} target="_blank" rel="noreferrer">{q.doi ? `doi:${q.doi}` : new URL(address(q)).hostname.replace(/^www\./, "")}</a> : null}</li>)}</ol></section> : null; })}
    {scans.length ? <section><h3 className="mb-3 text-base font-semibold">3D scan</h3><ul className="flex max-w-prose flex-col gap-4">{scans.map((x) => <li key={x.file}><p>“<a className="lk" href={x.source_page} target="_blank" rel="noreferrer">{x.title}</a>” by <a className="lk" href={x.creator_url} target="_blank" rel="noreferrer">{x.creator}</a>, {x.site}, {x.published}. Licensed under <a className="lk" href={x.licence_url} target="_blank" rel="noreferrer">{x.licence}</a>.</p><p className="mut">{x.method}. Named by its maker as: {x.taxon_as_named}. {x.taxon_basis ? `${x.taxon_basis}. ` : ""}Our changes: {x.changes.replace(/^./, (c) => c.toLowerCase())}</p></li>)}</ul></section> : null}
    {s.images.length ? <section><h3 className="mb-1 text-base font-semibold">Pictures</h3><p className="mut mb-4">Resized for the web. Any crop is noted with the picture.</p><ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">{s.images.map((i) => <li key={i.file} className="grid grid-cols-[4.5rem_1fr] gap-3"><img src={i.file} alt="" loading="lazy" className="h-14 w-full rounded-sm object-cover" /><div className="min-w-0"><p className="line-clamp-2">{i.what}</p><p className="mut break-words">{i.creator}. <a className="lk" href={i.licence_url} target="_blank" rel="noreferrer">{i.licence}</a>. <a className="lk" href={i.source_page} target="_blank" rel="noreferrer">Original</a></p></div></li>)}</ul></section> : null}
    <section><h3 className="mb-3 text-base font-semibold">Illustrated 3D model</h3><p className="max-w-prose">Made in code for Mycoprot. The photographs and papers its shape follows are listed under the model.</p></section>
  </div>;
}

/* What Compare lines up. A difference in basis or factor is said out loud instead of being smoothed over. */
export const mixed = (ss: Species[]) => { const f = ss.map((s) => protein(s)[0]).filter(Boolean).map((h) => `${h!.set.basis} ${h!.set.record.nitrogen_factor}`); return new Set(f).size > 1; };
export const best = { protein: (s: Species) => protein(s)[0], pdcaas: (s: Species) => quality(s, "pdcaas")[0], diaas: (s: Species) => quality(s, "diaas")[0] };
const rivals = (s: Species, h: Hit) => (h.row.key === "protein" ? protein(s) : quality(s, h.row.key));
export const proteinName = (h?: Hit) => `Protein, ${h && h.set.basis !== "dry_weight" ? BASIS[h.set.basis] : "dry weight"}`;
export const Cell = ({ s, h, big }: { s: Species; h?: Hit; big?: string }) => h ? <div><Num s={s} x={h.set} r={h.row} className={big} /><p className="mut line-clamp-5 text-sm leading-5" title={sample(h.set)}>{sample(h.set)}{h.row.key === "protein" ? `; ${h.set.basis === "dry_weight" ? "" : `${BASIS[h.set.basis]}, not dry weight; `}${factor(h)}` : `${h.set.record.age_group ? `; ${String(h.set.record.age_group).split(/[;(]/)[0]!.trim()}` : ""}${how(h.set) ? `; ${how(h.set)}` : ""}`}{spread(h, rivals(s, h)) ? `; ${spread(h, rivals(s, h))}` : ""}{caveat(s, h.set) ? `; ${caveat(s, h.set)}` : ""}</p></div> : <None />;
