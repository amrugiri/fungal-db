// Picks what a page shows out of the verified sets. Nothing here computes, converts or averages a value.
import type { Fact, MSet, Row, Source, Species } from "./types";

const words = (s: string) => s.replace(/_/g, " ");
const NAMES: Record<string, string> = { fibre: "Dietary fibre", saturated_fat: "Saturated fat", beta_glucan: "Beta-glucan", vitamin_b12: "Vitamin B12", vitamin_d2: "Vitamin D2", rna: "RNA", pdcaas: "PDCAAS", diaas: "DIAAS", methionine_cysteine: "Methionine + cysteine", phenylalanine_tyrosine: "Phenylalanine + tyrosine" };
export const label = (k: string) => NAMES[k] ?? words(k).replace(/^./, (c) => c.toUpperCase());
export const MATERIAL: Record<string, string> = { fruiting_body: "whole mushroom", cap: "cap", stem: "stem", mycelium: "mycelium", biomass_ingredient: "ingredient", protein_isolate: "protein isolate", test_product: "test product", commercial_product: "product on sale", gall: "gall, part maize" };
export const BASIS: Record<string, string> = { dry_weight: "dry weight", fresh_weight: "fresh weight", as_sold: "as sold", per_100g_protein: "per 100 g protein", per_g_protein: "per g protein", not_applicable: "" };

const num = (n: number) => String(n);
export const show = (r: Row) => (r.value != null ? num(r.value) : r.min != null && r.max != null ? `${num(r.min)} to ${num(r.max)}` : (r.text ?? ""));
export const source = (s: Species, id: string) => s.sources.find((x) => x.id === id)!;
/* Some papers print PDCAAS out of 100 and most out of 1. Say which, so 36 never sits beside 0.76 as if it were larger. */
export const unitOf = (r: Row) => (/^(none|not stated|n\/a|-|score|ratio)?$/i.test(r.unit) ? (["pdcaas", "diaas"].includes(r.key) && (r.value ?? 0) > 2 ? "of 100" : "") : plain(r.unit));
/* One spelling for one unit. The basis is printed beside every value, so "dw", "DM" and "d.m." after the unit go. */
export const plain = (u: string) => u.replace(/ per (dry weight|dw)$/, "").replace(/ per 100 g\b/, "/100 g").replace(/\s+(dry mass|dw sample|dw|DW|DM|dm|d\.m\.|d\.w\.|f\.w\.|of dry (matter|powder|mass|weight))$/, "").replace(/^%,?\s?\(?w\/w\)?$/, "%").replace(/^(\S+)\/100g$/, "$1/100 g").replace(/^(\S+)·100 g[–−-]1$/, "$1/100 g").replace(/ 100 g(−1|-1)$/, "/100 g").replace(/µ/g, "μ").replace(/proteína/, "protein").replace(/^% (total AA|of total AA)$/, "% of total amino acids").replace(/^(\S+?)[·\s]?(g|kg)[−-]1( FW)?$/, "$1/$2");
/* How a protein-quality score was reached. A lab digestion is not a feeding trial, so it is never left unsaid. */
export const how = (x: MSet) => { const m = String(x.record.digestibility_method ?? ""); return /in vitro/i.test(m) ? "in vitro" : !m || /not stated/i.test(m) ? "method not stated" : /\brats?\b/i.test(m) ? "measured in rats" : /human|ileostom|volunteer/i.test(m) ? "measured in people" : ""; };
/* Regulator filings are allowed, but they are not peer review, so the page says which numbers rest on one. */
export const peer = (s: Species, id: string) => ["journal", "review"].includes(source(s, id).kind);
export const caveat = (s: Species, x: MSet) => (peer(s, x.source) ? "" : source(s, x.source).funding && /maker|applicant|submitted by/i.test(source(s, x.source).funding!) ? "maker’s figure, not peer-reviewed" : "regulator document, not peer-reviewed");
export const cite = (s: Source) => `${(s.authors.split(/[,;]/)[0] ?? s.authors).replace(/\s*et al\.?/, "").trim()}${/[,;]|et al/.test(s.authors) ? " et al." : ""}, ${s.year}`;
export const link = (s: Source) => (s.doi ? `https://doi.org/${s.doi}` : s.url);
export const facts = (s: Species, f: string): Fact[] => s.facts.filter((x) => x.field === f);

/* What was measured, in the source's words, cut at the first aside. */
export const sample = (x: MSet) => { const t = String(x.record.preparation ?? x.record.strain_or_product ?? MATERIAL[x.material]); return (t.split(/[;(]/)[0] ?? t).trim().replace(/,$/, ""); };
const RAW = ["fruiting_body", "gall", "mycelium", "biomass_ingredient", "cap", "commercial_product"];
const rank = (x: MSet) => (RAW.includes(x.material) ? RAW.indexOf(x.material) : 9);

/* Peer-reviewed first; raw material before products; then the fullest table. */
export const sets = (s: Species, kind: string, ok: (x: MSet) => boolean = () => true) => s.sets.filter((x) => x.kind === kind && ok(x)).sort((a, b) => Number(peer(s, b.source)) - Number(peer(s, a.source)) || Math.sign(rank(a) - rank(b)) || b.rows.length - a.rows.length);
export const row = (x: MSet | undefined, key: string) => x?.rows.find((r) => r.key === key);
export type Hit = { set: MSet; row: Row };
export const hits = (s: Species, kind: string, key: string, ok?: (x: MSet) => boolean): Hit[] => sets(s, kind, ok).flatMap((set) => { const r = row(set, key); return r && (r.value != null || r.min != null) ? [{ set, row: r }] : []; });
/* Several results for one ingredient: lead with the lowest and say how many there are, so a page never shows off the best one. */
export const quality = (s: Species, k: string) => hits(s, "protein_quality", k).sort((a, b) => Number(peer(s, b.set.source)) - Number(peer(s, a.set.source)) || Math.sign(rank(a.set) - rank(b.set)) || (a.row.value ?? a.row.min!) - (b.row.value ?? b.row.min!));
export const spread = (h: Hit, all: Hit[]) => {
  const v = (x: Hit) => x.row.value ?? x.row.min!, like = all.filter((x) => x.set.source === h.set.source && x.set.material === h.set.material && x.set.basis === h.set.basis && x.row.unit === h.row.unit && x.set.record.age_group === h.set.record.age_group).map(v), lo = Math.min(...like), hi = Math.max(...like);
  return like.length < 2 || lo === hi ? "" : `${v(h) === lo ? "the lowest" : v(h) === hi ? "the highest" : "one"} of ${like.length} results, ${lo} to ${hi}`;
};
/* Where studies of the same material disagree, the lowest and highest are named beside the one shown. Dry weight in % and in g/100 g is the same unit. */
export const range = (h: Hit, all: Hit[]) => {
  const unit = (x: Hit) => unitOf(x.row).replace(/^g\/100 g$/, "%"), like = all.filter((x) => x.row.value != null && x.set.material === h.set.material && x.set.basis === h.set.basis && unit(x) === unit(h)).map((x) => x.row.value!), lo = Math.min(...like), hi = Math.max(...like);
  return like.length < 2 || lo === hi ? "" : `${like.length} results, ${lo} to ${hi}`;
};
/* Dry weight first. One measured only as sold or fresh is shown as that, never as dry. */
/* A value that never says how protein was counted can't lead while another does. */
const counted = (h: Hit) => !/^not stated/i.test(String(h.set.record.nitrogen_factor ?? "not stated"));
export const protein = (s: Species) => { const dry = proteinDry(s).sort((a, b) => Number(peer(s, b.set.source)) - Number(peer(s, a.set.source)) || Number(counted(b)) - Number(counted(a))); if (dry.length) return dry; const sold = hits(s, "composition", "protein", (x) => x.basis === "as_sold" && x.material === "biomass_ingredient"); return sold.length ? sold : hits(s, "composition", "protein", (x) => ["as_sold", "fresh_weight"].includes(x.basis) && x.material !== "test_product"); };
export const proteinDry = (s: Species) => hits(s, "composition", "protein", (x) => x.basis === "dry_weight" && x.material !== "test_product");
export const labels = (s: Species) => sets(s, "composition", (x) => x.rows.length >= 4).sort((a, b) => Number(!!row(b, "protein")) - Number(!!row(a, "protein"))); // a table without protein never leads

/* One panel or instrument study is one chart: same source, same scale, same attributes. */
export type Study = { id: string; source: string; keys: string[]; min: number; max: number; sets: MSet[] };
export function studies(s: Species, kind: "sensory_panel" | "texture"): Study[] {
  const all: Study[] = [], units = (x: MSet) => [...new Set(x.rows.map((r) => r.unit))].sort().join();
  // The fullest samples go first, so one scored on only some of the attributes joins its own control instead of starting a second chart.
  for (const x of s.sets.filter((q) => q.kind === kind).sort((a, b) => b.rows.length - a.rows.length)) {
    const min = Number(x.record.scale_min), max = Number(x.record.scale_max), same = (a: number, b: number) => Object.is(a, b);
    const st = all.find((q) => q.source === x.source && same(q.min, min) && same(q.max, max) && units(q.sets[0]!) === units(x) && x.rows.filter((r) => q.keys.includes(r.key)).length * 3 >= q.keys.length) ?? { id: x.id, source: x.source, keys: [], min, max, sets: [] };
    if (!st.sets.length) all.push(st); st.sets.push(x); for (const r of x.rows) if (!st.keys.includes(r.key)) st.keys.push(r.key);
  }
  for (const st of all) st.sets.sort((a, b) => s.sets.indexOf(a) - s.sets.indexOf(b)); // back to the paper's own order
  return all.sort((a, b) => b.keys.length * b.sets.length - a.keys.length * a.sets.length);
}

export const ESSENTIAL = ["histidine", "isoleucine", "leucine", "lysine", "methionine", "cysteine", "methionine_cysteine", "phenylalanine", "tyrosine", "phenylalanine_tyrosine", "threonine", "tryptophan", "valine"];
/* A paper often splits one profile over two tables. Same source, sample, basis and unit belong together. */
export type Profile = { id: string; set: MSet; unit: string; rows: Hit[] };
export function profiles(s: Species): Profile[] {
  const by = new Map<string, Profile>();
  for (const set of s.sets.filter((x) => x.kind === "amino_acids")) for (const r of set.rows) {
    if (r.value == null) continue; const id = [set.source, set.material, set.basis, set.record.strain_or_product, r.unit].join("|");
    const p = by.get(id) ?? { id, set, unit: r.unit, rows: [] }; p.rows.push({ set, row: r }); by.set(id, p);
  }
  return [...by.values()].filter((p) => p.rows.length > 4).sort((a, b) => Number(peer(s, b.set.source)) - Number(peer(s, a.set.source)) || Math.sign(rank(a.set) - rank(b.set)) || b.rows.length - a.rows.length);
}

export const LADDER = [["composition", "Composition known", ""], ["tested", "Made into food", ""], ["approved", "Cleared by a regulator", ""], ["on_sale", "On sale", ""]] as const;
export const proof = (s: Species, step: string): Fact[] => (step === "tested" ? facts(s, "analogue_study") : step === "approved" ? facts(s, "approval") : step === "on_sale" ? facts(s, "product") : []);

// Some papers list names by country. Prefer the English one, and drop the country.
export const common = (s: Species) => { const n = facts(s, "common_name")[0]?.value.split(/[,;]/).map((x) => x.trim()) ?? [], x = n.find((y) => /\((USA|UK|US|English)\)/.test(y)) ?? n[0]; return x ? x.replace(/\s*\([^)]*\)$/, "").replace(/^./, (c) => c.toUpperCase()) : null; };
export const hero = (s: Species) => s.images.find((i) => i.role === "hero") ?? s.images[0];
/* The one value a species leads with for each headline measure. */
export const best = { protein: (s: Species) => protein(s)[0], pdcaas: (s: Species) => quality(s, "pdcaas")[0], diaas: (s: Species) => quality(s, "diaas")[0] };
export const proteinName = (h?: Hit) => `Protein, ${h && h.set.basis !== "dry_weight" ? BASIS[h.set.basis] : "dry weight"}`;
