import { Footer, Header } from "@/components/Frame";
import { Checked, Find, Missing, Opening, Trace } from "@/components/Home";
import { allSpecies } from "@/data/db";

export default async function Page() {
  const all = await allSpecies();
  return <><Header over /><main id="main"><Opening all={all} /><Trace all={all} /><Find all={all} /><Missing all={all} /><Checked all={all} /></main><Footer /></>;
}
