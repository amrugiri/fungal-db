import { Footer, Header } from "@/components/Frame";
import { Find, Opening } from "@/components/Home";
import { Checked, Missing, Trace } from "@/components/HomeParts";
import { allSpecies } from "@/data/db";
import { card } from "@/data/home";

export default async function Page() {
  const all = await allSpecies(), cards = all.map(card);
  return <><Header over /><main id="main"><Opening all={cards} /><Trace all={all} /><Find all={cards} /><Missing all={all} /><Checked all={all} /></main><Footer /></>;
}
