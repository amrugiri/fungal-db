// PROTOTYPE variant C — "Questions": learner first. One screen per question, a plain
// answer set large, and the claims and sources folded behind "See the evidence".
import Link from "next/link";
import { VMark } from "@/components/VMark";
import { weakest } from "@/content/species";
import { shortCite, sourceLink, type VariantProps } from "./numbering";

export const name = "Questions";

export function VariantC({ s, sources, neighbours, variant }: VariantProps) {
  return (
    <div className="pc">
      <nav className="pc-top" aria-label="Questions on this page">
        <Link className="wordmark" href="/"><span className="wordmark__dot" aria-hidden="true" />fungal db</Link>
        {s.sections.map((sec) => <a key={sec.id} href={`#c-${sec.id}`}>{sec.question}</a>)}
      </nav>

      <section className="pc-hero field" data-spore={s.spore?.colour} aria-labelledby="c-title">
        <div className="pc-hero__text">
          <ol className="lineage" aria-label="Lineage">{s.lineage.map((l) => <li key={l.rank}>{l.name}</li>)}</ol>
          <h1 id="c-title"><span className="binomial">{s.name}</span></h1>
          <p className="pc-answer">{s.commonNames.join(", ")}. Answers to {s.sections.length} questions, from {sources.size} sources.</p>
          <p className="t-small" style={{ color: "inherit" }}>{s.spore ? s.spore.label : "No spore print"}</p>
        </div>
        {s.plate ? (
          <figure className="pc-fig">
            <img src={s.plate.src} alt={s.plate.alt} />
            <figcaption>{s.plate.credit}</figcaption>
          </figure>
        ) : (
          <div className="pc-fig pc-fig--none"><p>No public-domain plate of <span className="binomial">{s.name}</span> yet.</p></div>
        )}
      </section>
      {s.sample ? <p className="sample-note">{s.sample}</p> : null}

      {s.sections.map((sec) => {
        const refs = [...new Set(sec.claims.flatMap((c) => c.sources.map((r) => r.source)))].map((id) => sources.get(id)!).filter(Boolean);
        return (
          <section key={sec.id} id={`c-${sec.id}`} className="pc-ch" aria-labelledby={`c-h-${sec.id}`}>
            <div>
              <h2 id={`c-h-${sec.id}`}>{sec.question}</h2>
              <p className="pc-answer">{sec.lead}</p>
              <details className="pc-ev">
                <summary>See the evidence · {sec.claims.length} claims <VMark status={weakest(sec.claims.map((c) => c.status))} /></summary>
                <div className="pc-ev__body">
                  <dl className="facts">
                    {sec.claims.map((c) => (
                      <div key={c.id} style={{ display: "contents" }}>
                        <dt>{c.label}</dt>
                        <dd>{c.value}{c.basis ? <span className="t-small" style={{ display: "block" }}>{c.basis}</span> : null} <VMark status={c.status} /></dd>
                      </div>
                    ))}
                  </dl>
                  {refs.length ? (
                    <ol>{refs.map((x) => { const l = sourceLink(x); return <li key={x.id}>{shortCite(x)}. {x.title}. {l ? <a className="link" href={l.href}>{l.label}</a> : x.venue}</li>; })}</ol>
                  ) : <p className="t-small">No source is linked to these claims yet.</p>}
                </div>
              </details>
            </div>
            <aside className="pc-side" aria-label={`${sec.title} at a glance`}>
              {sec.claims.slice(0, 3).map((c) => (
                <div key={c.id} className="pc-stat">
                  <p className="pc-stat__v">{c.value}</p>
                  <p className="t-small">{c.label}</p>
                </div>
              ))}
            </aside>
          </section>
        );
      })}

      <nav className="pc-next" aria-label="Next species">
        {neighbours.next ? <Link href={`/species/${neighbours.next.slug}?variant=${variant}`}>Next: <span className="binomial">{neighbours.next.name}</span> →</Link>
          : neighbours.previous ? <Link href={`/species/${neighbours.previous.slug}?variant=${variant}`}>← <span className="binomial">{neighbours.previous.name}</span></Link> : null}
      </nav>
    </div>
  );
}
