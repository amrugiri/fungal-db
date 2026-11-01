import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { VMark } from "@/components/VMark";
import { listSpecies, weakest } from "@/content/species";

export default async function Home() {
  const species = await listSpecies();
  return (
    <>
      <SiteHeader current="species" />
      <main className="frame" style={{ paddingBottom: "var(--section)" }}>
        <div className="axis-row" style={{ paddingTop: "var(--gap-5)", marginBottom: "var(--gap-5)" }}>
          <p className="t-small in-margin">v2 prototype. Two sample species; nothing has been through the curation pipeline yet.</p>
          <h1 className="t-display on-axis" style={{ maxWidth: "none" }}>Fungi, with their sources</h1>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(18rem, 1fr))", gap: "var(--gap-3)" }}>
          {species.map((s) => (
            <Link key={s.slug} className="specimen" data-spore={s.spore?.colour} href={`/species/${s.slug}`}>
              <div className="specimen__plate">{s.plate ? <img src={s.plate.src} alt={s.plate.alt} /> : null}</div>
              <div className="specimen__body">
                <h2 className="specimen__name"><span className="binomial">{s.name}</span></h2>
                <p className="specimen__common">{s.commonNames.join(", ")}</p>
                <div className="specimen__foot">
                  <span>{s.spore ? s.spore.label : "No spore print"}</span>
                  <VMark status={weakest(s.sections.flatMap((x) => x.claims.map((c) => c.status)))} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
