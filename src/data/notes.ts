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

/* The one name a page leads with. "Sulphur-containing amino acids (methionine and cysteine)" is given by its two names. */
export const leading = (s: Species) => { const all = limits(s), l = all.find((x) => x.ranked.length) ?? all[0]; return l && { fact: l.fact, name: cap((l.ranked[0] ?? l.each[0]?.[0] ?? "None found").replace(/^sul(?:f|ph)ur[- ]containing amino acids \((.+)\)$/i, "$1")) }; };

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

/* ---------- Tables ---------- */
/* The decision in two or three words. Each follows the regulator's own words, kept in the record as outcome_words. */
const DECISION: Record<string, string> = {
  "eu-2017/uv-mushrooms": "Authorised", "eu-2017/chitosan": "Authorised", "eu-2021/vitamin-d2-powder": "Authorised", "fda-2022/grn-997": "No questions letter",
  "aesan-2019-subrufescens/mycelium": "Novel food", "eu-nfc-14703/fruiting-body": "Not novel", "eu-nfc-14703/mycelium": "Novel, not authorised", "fsc-2009-agaricus/kirin": "Not completed",
  "efsa-qps-2022/not-qps": "Not assessed", "fda-grn-829/approval": "No questions letter", "lehmbeck-2025/enzymes": "GRAS notices", "fda-ia-25-21/detention": "Import alert",
  "eu-novel-food-2024/approval": "Not novel", "fda-grn-91/approval": "No questions letter", "fda-grn-945/approval": "No questions letter", "wiebe-2002/uk-approval": "Approved",
  "eu-hericium-2019/mycelium-novel": "Novel food", "eu-hericium-2025/fruiting-body-not-novel": "Not novel", "fda-grn-1124/grn-1124": "Review stopped", "fda-grn-1124/grn-1124-reason": "Review stopped",
  "eu-2017/mycelial-extract": "Authorised", "eu-2023/fermented-protein": "Authorised", "fda-grn-1125/grn-1125": "No questions letter", "fda-grn-848/grn-848": "No questions letter", "fsanz-2025/processing-aid": "Approved", "fsanz-2025/past-use": "History of use",
  "fda-grn-1117/approval": "No questions letter", "fda-grn-1117/fsis": "No objection", "health-canada-2026/approval": "No objection", "health-canada-2026/novel": "Novel food", "sfa-novel-foods-2026/rhiza": "Allowed", "sfa-novel-foods-2026/noushroom": "Allowed",
  "acnfp-2026/pending": "Under review", "acnfp-2026/feedstock": "Under review", "eu-paecilomyces-2022/novel": "Novel food", "eu-paecilomyces-2024/pending": "Under review", "vagsholm-2026/feed-approvals": "Approved as feed", "vagsholm-2026/feed-catalogue": "Listed as feed",
  "aesan-2019-eryngii/mycelium-novel": "Novel food", "aesan-2019-eryngii/mushroom-history": "History of use", "eu-de-pulmonarius-2025/mycelium-novel": "Novel food", "fda-grn-1220/ceased": "Review stopped",
  "codex-2013/tempe-standard": "Named in standard", "eu-fi-2022/not-novel": "Not novel", "eu-se-2022/not-novel": "Not novel", "mfds-schizophyllum-2026/dried": "Temporary", "mfds-schizophyllum-2026/liquid": "Temporary",
  "eu-nfc-09242/novel-food": "Novel, not authorised", "nhc-2014-10/new-food-ingredient": "Allowed", "wirasathien-2026/thai-limit": "Supplement limit", "cfr-172-896/approval": "Allowed, folic acid limit", "fsai-2022/not-novel": "Not novel", "us-cfr-173-130/enzyme": "Enzyme allowed",
  "aesan-2019-coprinus/mycelium-novel": "Novel food", "aesan-2019-coprinus/fruiting-body-history": "History of use", "blv-2025/listed": "May be sold", "italy-1995-dpr376/fresh": "May be sold", "italy-1995-dpr376/preserved": "May be sold",
  "cfr-173-280/citric-acid": "Citric acid allowed", "eu-2011-76/chitin-glucan": "Extract authorised", "fda-grn-412/chitin-glucan": "No questions letter", "codex-b27-2024-calvatia/listed": "Listed as edible", "datcp-2026-calvatia/listed": "Listed as edible", "datcp-2026-calvatia/forager": "Course needed to sell", "codex-1981-chanterelle/standard": "Trade standard",
  "fda-grn-413/beta-glucan": "No questions letter", "lee-2024-yeongji/korea-food-ingredient": "Allowed", "mhlw-2026-0528/not-medicine": "Not a medicine", "nhc-2023-9/food-and-medicine-list": "Allowed", "italy-1985-law752/fresh": "May be sold",
  "poland-2026-dzu258/listed": "May be sold", "poland-2026-dzu258/wild-sale": "Certificate needed", "efsa-fez-2026-dap/opinion": "No safety concern", "aesan-2019-grifola/mycelium-novel": "Novel food", "aesan-2019-grifola/fruiting-body-history": "History of use",
  "acnfp-176-lactoglobulin/application": "Applied", "acnfp-2026/lactoglobulin-negative": "Negative draft", "fda-grn-1249/letter": "No questions letter", "fda-grn-863/letter": "No questions letter",
};
/* The EU novel food catalogue prints its answers as codes. */
const CATALOGUE: Record<string, string> = { NOT_NOVEL_IN_FOOD: "Not novel", NOT_YET_AUTHORISED_NOVEL_FOOD: "Novel, not authorised", NOT_NOVEL_IN_FOOD_SUPPLEMENT: "Not novel in supplements" };
/* Long legal wording stays behind the source number; a cell holds only a short decision. */
export const decision = (f: Fact) => { if (/^(blv|italy-1995)/.test(f.id)) return "May be sold"; const own = CATALOGUE[String(f.record?.outcome_words)] ?? String(f.record?.outcome_words ?? ""); return DECISION[f.id] ?? (own.length <= 40 ? own : ""); };
export const place = (f: Fact) => String(f.record?.jurisdiction ?? "").replace(/^European Union \((.+)\)$/, "European Union, $1").replace(/ \(regional standard\)$/, "");
export const years = (f: Fact) => { const d = String(f.record?.date ?? ""); return /^not stated/i.test(d) ? "" : (d.replace(/;.*$/, "").match(/\b(19|20)\d\d\b/g) ?? []).slice(0, 3).join(", "); };
const SHORT: Record<string, string> = { "United States": "US", "European Union": "EU", "United Kingdom": "UK" };
/* Approvals of the fungus itself as food. One for an extract, an enzyme or a supplement is listed on the page but not counted here. */
export const clears = (s: Species) => facts(s, "approval").filter((f) => f.record?.counts !== "no");
export const cleared = (s: Species) => [...new Set(clears(s).map((f) => SHORT[place(f)] ?? place(f)))].join(", ");

/* What a limited approval or product covers. Most are supplements or plain mushrooms; for some species it is a protein the mould makes. */
const MAKES = ["trichoderma-reesei"];
export const limited = (s: Species, step: "approved" | "on_sale") => (MAKES.includes(s.slug) ? "Only proteins it makes" : step === "approved" ? "Other uses only" : "Not as a protein food");

/* What each safety finding is about, so findings on one hazard sit together. */
const TOPIC: [RegExp, string][] = [
  [/agaritine$/, "Agaritine"], [/^fsc-2009-agaricus\/rat-test$/, "Rat test"], [/^liu-20(08|21|26).*(cadmium|strain-uptake|cap-stem|bioaccessible)/, "Cadmium"],
  [/^(fda-grn-829|frisvad-2019|lehmbeck-2025|desouza-2026|samson-2009|urquhart-2019|vandam-2024\/mycotoxins)/, "Mould toxins"], [/^(cdc-2023-enoki|fda-ia-25-21)/, "Listeria"], [/^fda-grn-945\/allergy/, "Allergy"], [/^nette-2026/, "Skin rash"],
  [/^lozy-2022/, "Rat feeding"], [/^acnfp-2026\/hazards/, "Open questions"], [/^(sprute-2021|walther-2019|xue-2025|jennessen-2005\/infection)/, "Infection"], [/^vagsholm-2026\/qps/, "EFSA list"], [/^aesan-2019\/mycelium-status/, "Mycelium"], [/^lavrijssen-2020/, "Spore allergy"], [/^vandam-2024\/peptide/, "Peptide toxins"], [/^(jennessen-2005|lackner-2011|eu-fi-2022)/, "Toxins"],
  [/ustiloxin/, "Mould toxins"], [/not-for-children/, "Who should avoid it"], [/kidney/, "Supplements"], [/nucleic/, "Nucleic acids"], [/^(nordic-2012|trim-1999)|look-?alike/, "Poisonous look-alikes"], [/^veerabahu-2025/, "Invasive spread"], [/bongkrekic/, "Bongkrekic acid poisoning"], [/^falandysz/, "Mercury"], [/young-only/, "When to eat it"], [/ageritin/, "Ageritin"], [/residues|pesticide/, "Pesticides"], [/paracelsin/, "Peptides"], [/^tanaka-2004|^ishii-1994/, "Breathing in spores"], [/^blv-2025\/wild/, "Wild mushrooms"], [/psilocybin/, "Psilocybin"], [/^adamska-2023\/cooking|^appleton-1988/, "Eating it raw"], [/^adamska-2023\/reactions/, "Reactions"], [/conifers/, "Where it grows"], [/^demorest-2024\/(outbreak|species)/, "Poisoning outbreak"], [/^demorest-2024\/cook|no-guarantee/, "Cooking"], [/false-morel/, "Poisonous look-alikes"], [/^abbas-2017/, "Mould toxins"], [/misnamed$/, "Wrong names"], [/edible-(stage|white)/, "When to eat it"], [/selenium$|accumulates$|nhc-2023-9\/limits/, "Metals"], [/microbes$/, "Bacteria"], [/trypsin/, "Blocks protein uptake"], [/cd-pickling/, "Cadmium"], [/cs137/, "Radioactivity"], [/resistant-protein/, "Possible allergen"], [/review-of-harm/, "Side effects"], [/products-dna/, "What is sold"],
  // For facts not named above, the last word of the id says what they are about.
  [/mycotoxin/, "Mould toxins"], [/cadmium/, "Cadmium"], [/mercury|lead|arsenic|metal/, "Heavy metals"], [/infection/, "Infection"], [/allerg/, "Allergy"], [/toxin|toxic/, "Toxins"],
];
export const topic = (f: Fact) => TOPIC.find(([r]) => r.test(f.id))?.[1] ?? "Other";
/* Sorts rows so that equal labels touch, in the order each label first appears. */
export const together = <T,>(xs: T[], by: (x: T) => string) => { const seen = [...new Set(xs.map(by))]; return [...xs].sort((a, b) => seen.indexOf(by(a)) - seen.indexOf(by(b))); };
/* Every fact in full; only a closing full stop on a lone sentence is dropped, so table cells end alike. */
export const tidy = (t: string) => (/\. /.test(t) ? t : t.replace(/\.$/, "")).replace(/^./, (c) => (/^[a-z][a-z]/.test(t) ? c.toUpperCase() : c));
