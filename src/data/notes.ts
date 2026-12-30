// Sorts what papers say in words into the parts of a page that need structure. Nothing here changes a
// word of a fact: each one is still shown in full and still opens its source.
import { facts } from "./select";
import type { Fact, Species } from "./types";

/* ---------- Limiting amino acids ---------- */
/* "Lysine first, leucine second, at every age group" becomes 1. Lysine, 2. Leucine and a remark. Only an order the source
   states is numbered. Wording that fits no pattern is kept whole. */
export type Limit = { fact: Fact; ranked: string[]; also: string; each: [string, string][] };
const cap = (t: string) => t.trim().replace(/^./, (c) => c.toUpperCase());
export function limits(s: Species): Limit[] {
  return facts(s, "limiting_amino_acid").map((fact) => {
    const v = fact.value.trim(), base = { fact, ranked: [] as string[], also: "", each: [] as [string, string][] };
    if (/^(no|none)\b/i.test(v)) return { ...base, also: v };
    const two = v.match(/^(.+?) first(?:,| and) (.+?) second(.*)$/i);
    if (two) return { ...base, ranked: [cap(two[1]!), cap(two[2]!)], also: cap(two[3]!.replace(/^[\s,;.]+/, "")) };
    // "Histidine in the chicken-type products; sulphur amino acids in the fish-type": one for each food, not an order.
    const parts = v.split(/;\s*/).map((p) => p.match(/^([^,:(]+?) (in the .+)$/i));
    if (parts.length > 1 && parts.every(Boolean)) return { ...base, each: parts.map((p) => [cap(p![1]!), p![2]!]) };
    const one = v.match(/^([^:,(;]+)(.*)$/)!;
    return { ...base, ranked: [cap(one[1]!)], also: cap(one[2]!.replace(/^[\s,:;]+/, "").replace(/^\((.*)\)$/, "$1")) };
  });
}

/* ---------- Flavour axes ---------- */
/* The same twelve axes for every species, so two wheels can be read side by side. */
export const AXES = ["Mushroom", "Earthy, musty", "Nut, cereal", "Anise, vanilla, spice", "Sweet", "Fat, butter", "Green, herbal", "Sour, fermented", "Salty", "Bitter", "Umami", "Meat, seafood"] as const;
type Axis = (typeof AXES)[number];
/* Which axes each published note names. A note is placed only by words in the note itself, never by what a compound is
   known to smell of elsewhere. Notes not listed here are shown as text under the wheel. */
const PLACED: Record<string, Axis[]> = {
  "medel-ortiz-2022/odour": ["Anise, vanilla, spice"], "rozsa-2019/flavour": ["Nut, cereal"], "lv-2024-soup/benzaldehyde": ["Nut, cereal"],
  "rousta-2021/flavour": ["Salty", "Bitter", "Sour, fermented"],
  "mau-2018-enoki/umami": ["Umami"], "song-2024-enoki/white-yellow": ["Sweet", "Green, herbal"], "song-2024-enoki/octanone": ["Fat, butter", "Green, herbal", "Sweet", "Mushroom"], "song-2024-enoki/octanol": ["Mushroom"], "song-2024-enoki/pentenol": ["Green, herbal"],
  "wang-2026-sensory/octenol": ["Mushroom", "Earthy, musty"], "wang-2026-sensory/methylheptanol": ["Fat, butter"], "wang-2026-sensory/benzaldehyde": ["Nut, cereal"], "wang-2026-sensory/nonanal": ["Fat, butter"], "wang-2026-sensory/hexanal": ["Green, herbal"], "wang-2026-sensory/octanal": ["Fat, butter"], "wang-2026-sensory/smell": ["Mushroom"], "you-2024/flavour": ["Nut, cereal"],
  "gao-2025-extrusion/octenol": ["Mushroom"], "guzmandecasa-2026/bitter": ["Bitter", "Sour, fermented"], "marcello-2024/soaking": ["Bitter"], "sholyavei-2020/lobster": ["Meat, seafood"], "sholyavei-2020/vanilla": ["Anise, vanilla, spice"],
  "chin-2025/fatty-aroma": ["Fat, butter"], "chin-2025/meaty-aroma": ["Meat, seafood"],
  "tagkouli-2020/umami": ["Umami"], "gogavekar-2014/octenol": ["Mushroom"], "fernandez-2025/faba-taste": ["Umami"],
  "laplamool-2023/flavour": ["Salty", "Umami", "Mushroom", "Bitter", "Meat, seafood", "Earthy, musty"], "wang-2022-barley/odour": ["Sour, fermented"],
};
/* A compound found by an instrument is not the same as a person tasting it, so the two are drawn differently. */
export const tasted = (f: Fact) => f.field === "flavour" && !/not tast|instrument/i.test(f.record?.how_judged ?? "");
export function flavour(s: Species) {
  const all = [...facts(s, "flavour"), ...facts(s, "aroma_compound")];
  return { axes: AXES.map((name) => ({ name, notes: all.filter((f) => PLACED[f.id]?.includes(name)) })), rest: all.filter((f) => !PLACED[f.id]), any: all.some((f) => PLACED[f.id]) };
}

/* ---------- Taxonomy ---------- */
export const RANKS = ["kingdom", "phylum", "class", "order", "family", "genus"] as const;
export type Rank = (typeof RANKS)[number];
export type Kin = { photo?: { file: string; width: number; pic?: { w: number[] } }; slug: string; name: string; common: string | null; line: Partial<Record<Rank, string>> };
/* Some sources give one rank per fact, others the whole line in one. */
export function lineage(s: Species): Partial<Record<Rank, { name: string; fact: Fact }>> {
  const out: Partial<Record<Rank, { name: string; fact: Fact }>> = {};
  for (const fact of facts(s, "lineage")) {
    const names = fact.value.split(/,\s*/), said = String(fact.record?.rank ?? "").toLowerCase().split(/,\s*/), ranks = said.length === names.length ? said : names.length === RANKS.length ? [...RANKS] : said.slice(0, 1);
    ranks.forEach((r, i) => { if ((RANKS as readonly string[]).includes(r)) out[r as Rank] ??= { name: names[i]!.replace(/^Family /, "").split(" ")[0]!, fact }; });
  }
  return out;
}
/* Finer groups than genus, such as a section or species complex. */
export const finer = (s: Species) => facts(s, "lineage").filter((f) => !(RANKS as readonly string[]).includes(String(f.record?.rank ?? "").split(",")[0]!.toLowerCase()) && f.value.split(", ").length !== RANKS.length);
