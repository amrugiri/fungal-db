"use client";
// PROTOTYPE variant B — "Specimen ledger": research first. A sticky specimen panel
// on the spore-print field; every claim is a row with its basis, locator and status.
import Link from "next/link";
import { useState } from "react";
import { VMark } from "@/components/VMark";
import { STATUS_LABEL } from "@/content/status";
import type { Status } from "@/content/types";
import { shortCite, sourceLink, type VariantProps } from "./numbering";

export const name = "Specimen ledger";

const FILTERS: (Status | "all")[] = ["all", "expert_verified", "peer_reviewed", "single_source", "draft", "conflict"];

export function VariantB({ s, sources }: VariantProps) {
  const [filter, setFilter] = useState<Status | "all">("all");
  const claims = s.sections.flatMap((x) => x.claims);
  const count = (f: Status | "all") => (f === "all" ? claims.length : claims.filter((c) => c.status === f).length);
  const list = [...sources.values()];

  return (
    <div className="pb">
      <aside className="pb-panel field" data-spore={s.spore?.colour} aria-label="Specimen">
        <Link className="wordmark" href="/" style={{ minHeight: "3.5rem" }}><span className="wordmark__dot" aria-hidden="true" />fungal db</Link>
        <div className="pb-panel__plate">{s.plate ? <img src={s.plate.src} alt={s.plate.alt} /> : null}</div>
        <div className="pb-panel__body">
          <ol className="lineage" aria-label="Lineage">{s.lineage.map((l) => <li key={l.rank}>{l.name}</li>)}</ol>
          <h1><span className="binomial">{s.name}</span></h1>
          <dl className="facts">
            <dt>Common</dt><dd>{s.commonNames.join(", ")}</dd>
            <dt>Spore print</dt><dd>{s.spore ? s.spore.label : "None"}</dd>
            <dt>Claims</dt><dd className="t-num">{claims.length}</dd>
            <dt>Sources</dt><dd className="t-num">{list.length}</dd>
          </dl>
          <div style={{ display: "flex", gap: "var(--gap-2)", flexWrap: "wrap" }}>
            <Link className="btn" href="/">Compare</Link>
            <Link className="btn btn--plain" href="/" style={{ color: "inherit", borderColor: "currentColor", background: "transparent" }}>Add a source</Link>
          </div>
        </div>
      </aside>

      <main className="pb-main">
        {s.sample ? <p className="sample-note" style={{ margin: "0 0 var(--gap-3)" }}>{s.sample}</p> : null}
        <div className="pb-bar" role="group" aria-label="Filter claims by evidence">
          {FILTERS.map((f) => (
            <button key={f} type="button" className="pb-chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === "all" ? "All claims" : <VMark status={f} label={STATUS_LABEL[f]} />}
              <span className="t-num">{count(f)}</span>
            </button>
          ))}
        </div>

        <table className="pb-table">
          <thead><tr><th scope="col">Field</th><th scope="col">Value</th><th scope="col">Basis</th><th scope="col">Source and locator</th><th scope="col">Evidence</th></tr></thead>
          {s.sections.map((sec) => {
            const rows = sec.claims.filter((c) => filter === "all" || c.status === filter);
            if (!rows.length) return null;
            return (
              <tbody key={sec.id}>
                <tr className="pb-group"><th colSpan={5} scope="colgroup">{sec.title}</th></tr>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.label}</th>
                    <td className="pb-val">{c.value}</td>
                    <td className="pb-basis">{c.basis ?? "—"}</td>
                    <td>
                      {c.sources.length ? (
                        <span className="pb-src">{c.sources.map((r) => { const x = sources.get(r.source); return x ? <a key={r.source} href={`#b-src-${x.n}`}>{shortCite(x)}{r.locator ? ` · ${r.locator}` : ""}</a> : null; })}</span>
                      ) : <span className="pb-none">Awaiting a source</span>}
                    </td>
                    <td><VMark status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            );
          })}
        </table>
        {count(filter) === 0 ? <p style={{ marginTop: "var(--gap-3)" }}>No claim on this page has reached this level yet.</p> : null}

        <section className="pb-refs" aria-labelledby="b-refs">
          <h2 id="b-refs">Sources</h2>
          <ol>
            {list.map((x) => { const l = sourceLink(x); return (
              <li key={x.id} id={`b-src-${x.n}`}>{x.authors} ({x.year}). {x.title}. {x.venue}. {l ? <a className="link" href={l.href}>{l.label}</a> : null}</li>
            ); })}
          </ol>
          {s.plate ? <p className="t-small">Plate: <a className="link" href={s.plate.sourceUrl}>{s.plate.credit}</a></p> : null}
        </section>
      </main>
    </div>
  );
}
