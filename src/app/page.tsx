import { Footer, Header } from "@/components/Frame";
import { Find, Opening } from "@/components/Home";
import { Ask, Inside, Methods } from "@/components/HomeParts";
import { allSpecies } from "@/data/db";
import { card } from "@/data/home";
import { hasModel } from "@/specimen/basis";

export default async function Page() {
  const all = await allSpecies(), cards = all.map(card);
  const values = all.reduce((n, s) => n + s.facts.length + s.sets.reduce((m, x) => m + x.rows.length, 0), 0), sources = new Set(all.flatMap((s) => s.sources.map((x) => x.id))).size;
  const solid = cards.filter((s) => s.scans?.length || hasModel(s.slug));
  return <><Header /><main id="main"><Opening all={solid} total={all.length} /><Inside models={solid.length} /><div className="secs"><Find all={cards} /><Methods values={values} sources={sources} /><Ask /></div></main><Footer /></>;
}
