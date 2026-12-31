import { Footer, Header } from "@/components/Frame";
import { Find, Opening } from "@/components/Home";
import { Methods } from "@/components/HomeParts";
import { allSpecies } from "@/data/db";
import { card } from "@/data/home";

export default async function Page() {
  const all = await allSpecies(), cards = all.map(card);
  const values = all.reduce((n, s) => n + s.facts.length + s.sets.reduce((m, x) => m + x.rows.length, 0), 0), sources = new Set(all.flatMap((s) => s.sources.map((x) => x.id))).size;
  return <><Header over /><main id="main"><Opening all={cards} /><Find all={cards} /><Methods values={values} sources={sources} /></main><Footer /></>;
}
