// PROTOTYPE variant A — "Field journal": reading first. Each section's claims sit
// on the column line; the sources that back them stand in the left margin.
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { VMark } from "@/components/VMark";
import { weakest } from "@/content/species";
import { shortCite, sourceLink, type VariantProps } from "./numbering";

export const name = "Field journal";

export function VariantA({ s, sources, neighbours, variant }: VariantProps) {
  return (
    <div className="pa">
      <SiteHeader current="species" />
      <section className="pa-mast" data-spore={s.spore?.colour}>
        <div className="pa-mast__plate">{s.plate ? <img src={s.plate.src} alt={s.plate.alt} /> : <p className="pa-mast__noplate">No public-domain plate of this species yet.</p>}</div>
        <div className="pa-mast__text field">
          <ol className="lineage" aria-label="Lineage">{s.lineage.map((l) => <li key={l.rank}>{l.name}</li>)}</ol>
          <div>
            <h1><span className="binomial">{s.name}</span></h1>
            <p className="t-lead" style={{ marginTop: "var(--gap-3)" }}>{s.commonNames.join(", ")}</p>
          </div>
          <p className="pa-mast__meta">
            <span>{s.spore ? s.spore.label : "No spore print"}</span>
            <span>{s.sections.reduce((n, x) => n + x.claims.length, 0)} claims</span>
            <span>{sources.size} sources</span>
          </p>
        </div>
      </section>
      {s.sample ? <p className="sample-note">{s.sample}</p> : null}

      {s.sections.map((sec) => {
        const refs = [...new Set(sec.claims.flatMap((c) => c.sources.map((r) => r.source)))].map((id) => sources.get(id)!).filter(Boolean);
        return (
          <section key={sec.id} className="pa-sec frame" aria-labelledby={`a-${sec.id}`}>
            <div className="axis-row">
              <div className="in-margin">
                {refs.length ? (
                  <ol className="notes" aria-label={`Sources for ${sec.title}`}>
                    {refs.map((x) => {
                      const l = sourceLink(x);
                      const locs = sec.claims.flatMap((c) => c.sources.filter((r) => r.source === x.id && r.locator).map((r) => r.locator));
                      return (
                        <li key={x.id} id={`a-${sec.id}-${x.n}`} className="note">
                          <p className="note__meta"><span className="note__n">{x.n}</span>{shortCite(x)}{locs.length ? ` · ${[...new Set(locs)].join(", ")}` : ""}</p>
                          <p style={{ margin: "0 0 .5rem" }}>{x.title}</p>
                          {l ? <a className="link" href={l.href}>{l.label}</a> : <span className="t-small">{x.venue}</span>}
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="pa-nosrc">No source is linked to this section yet.</p>
                )}
              </div>
              <div className="on-axis">
                <h2 id={`a-${sec.id}`}>{sec.title}</h2>
                <p className="t-lead pa-lead">{sec.lead}</p>
                <dl className="pa-claims">
                  {sec.claims.map((c) => (
                    <div key={c.id} className="pa-claim">
                      <dt>{c.label}</dt>
                      <dd>
                        <span>{c.value}</span>
                        {c.sources.map((r) => {
                          const x = sources.get(r.source);
                          return x ? <a key={r.source} className="cite" href={`#a-${sec.id}-${x.n}`} aria-label={`Source ${x.n}`}>{x.n}</a> : null;
                        })}
                        {c.basis ? <span className="pa-basis">{c.basis}</span> : null}
                        <VMark status={c.status} />
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="t-small pa-secstatus">This section is as checked as its weakest claim: <VMark status={weakest(sec.claims.map((c) => c.status))} /></p>
              </div>
            </div>
          </section>
        );
      })}

      <nav className="pa-pager" aria-label="Neighbouring species">
        {neighbours.previous ? <Link href={`/species/${neighbours.previous.slug}?variant=${variant}`}>← <span className="binomial">{neighbours.previous.name}</span></Link> : <span />}
        {neighbours.next ? <Link href={`/species/${neighbours.next.slug}?variant=${variant}`}><span className="binomial">{neighbours.next.name}</span> →</Link> : <span />}
      </nav>
      {s.plate ? <p className="t-small frame" style={{ padding: "var(--gap-2) var(--margin)" }}>Plate: <a className="link" href={s.plate.sourceUrl}>{s.plate.credit}</a></p> : null}
    </div>
  );
}
