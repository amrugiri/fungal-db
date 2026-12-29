// The home page opens and filters every species, so it gets only the values it shows. The rest stays on the species pages.
import { best, facts, hero, type Hit, LADDER, sets, source, studies } from "./select";
import type { MSet, Species } from "./types";

export const NEEDS: [string, (s: Species) => boolean][] = [
  ["Has a protein quality score", (s) => !!best.pdcaas(s) || !!best.diaas(s)], ["Taste-tested in food", (s) => studies(s, "sensory_panel").length > 0], ["On sale", (s) => s.ladder.on_sale === true], ["Strain in a public collection", (s) => facts(s, "strain").length > 0], ["Grown as mycelium", (s) => sets(s, "composition", (x) => ["mycelium", "biomass_ingredient"].includes(x.material)).length > 0],
];

export type Card = Species & { has: boolean[] };
export function card(s: Species): Card {
  const lead = [best.protein(s), best.pdcaas(s), best.diaas(s)].filter((h): h is Hit => !!h), kept = new Map<string, MSet>(), h = hero(s);
  for (const { set, row } of lead) kept.set(set.id, { ...set, rows: [...(kept.get(set.id)?.rows ?? []), row] });
  const own = [...kept.values()];
  return { slug: s.slug, name: s.name, kind: s.kind, ladder: s.ladder, scans: s.scans, sets: own, facts: facts(s, "common_name").slice(0, 1), images: h ? [h] : [], sources: [...new Set(own.map((x) => x.source))].map((id) => source(s, id)), has: NEEDS.map(([, f]) => f(s)) };
}
/* The furthest step with full proof. */
export const furthest = (s: Species) => LADDER.filter(([k]) => s.ladder[k] === true).at(-1)?.[1];
