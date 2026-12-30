"use client";
// Where a species sits, drawn as a stem with the other species here branching off at the rank they share.
import Link from "next/link";
import { useState } from "react";
import { finer, type Kin, lineage, RANKS } from "@/data/notes";
import { facts, label } from "@/data/select";
import type { Species } from "@/data/types";
import { STILLS } from "@/specimen/basis";
import { Caution } from "./blocks";
import { FactLine, None } from "./parts";
import { warm } from "./Pic";

const Thumb = ({ slug }: { slug: string }) => STILLS[slug] ? <img src={`/models/${slug}-s.webp`} alt="" loading="lazy" decoding="async" width={48} height={44} className="h-11 w-12 object-contain" /> : null;
export function Taxonomy({ s, kin }: { s: Species; kin: Kin[] }) {
  const line = lineage(s), others = kin.filter((k) => k.slug !== s.slug), [open, setOpen] = useState<string | null>(null), names = facts(s, "accepted_name");
  const share = (r: (typeof RANKS)[number]) => others.filter((k) => k.line[r] && k.line[r] === line[r]?.name);
  return <ol className="tree">
    {RANKS.map((r, i) => { const t = line[r], all = share(r), next = RANKS[i + 1], here = all.filter((k) => !next || k.line[next] !== line[next]?.name), id = `taxon-${r}`, shown = open === r;
      return <li key={r}>
        <div className="tree-r"><span className="mut text-sm">{label(r)}</span>
          {t ? <button type="button" className="tree-n" aria-expanded={shown} aria-controls={id} onClick={() => setOpen(shown ? null : r)}><span className={r === "genus" ? "italic" : ""}>{t.name}</span><span className="mut text-sm font-normal">{shown ? "Close" : all.length ? `See ${all.length} other${all.length === 1 ? "" : "s"}` : "See source"}</span></button> : <None />}</div>
        {t ? <div id={id} hidden={!shown} className="tree-p">
          {all.length ? <><p className="mb-1 font-medium">Other <span className={r === "genus" ? "italic" : ""}>{t.name}</span> in this database</p><ul className="flex flex-col">{all.map((k) => <li key={k.slug}><Link className="hit gap-3" href={`/species/${k.slug}`} onPointerEnter={() => warm(k.photo)}><Thumb slug={k.slug} /><span><i className="lk">{k.name}</i>{k.common ? <span className="mut"> {k.common}</span> : null}</span></Link></li>)}</ul></> : <p className="mut">No other <span className={r === "genus" ? "italic" : ""}>{t.name}</span> in this database yet.</p>}
          <p className="mt-2 text-sm"><FactLine s={s} f={t.fact}>Source for this {r}</FactLine></p><Caution of={[t.fact]} />
        </div> : null}
        {here.length && !shown ? <ul className="tree-b" aria-label={`Species that share the ${r} ${t?.name ?? ""} and no closer group`}>{here.map((k) => <li key={k.slug}><Link href={`/species/${k.slug}`} className="tree-s" onPointerEnter={() => warm(k.photo)}><Thumb slug={k.slug} /><i>{k.name}</i></Link></li>)}</ul> : null}
      </li>; })}
    <li className="tree-e"><div className="tree-r"><span className="mut text-sm">Species</span><span><b className="text-lg font-semibold"><i>{s.name}</i></b> {names[0] ? <FactLine s={s} f={names[0]}>{names[0].record?.authority && !/taxonomy$/i.test(names[0].record.authority) ? names[0].record.authority : "Source for this name"}</FactLine> : null}</span></div>
      {names.length || finer(s).length ? <div className="pl-[6.5rem] text-sm max-sm:pl-0">{names.slice(1).filter((f) => !f.value.startsWith(s.name)).map((f) => <p key={f.id} className="mt-1"><FactLine s={s} f={f} /></p>)}<Caution of={names} />{finer(s).map((f) => <p key={f.id} className="mt-1"><span className="mut">{label(f.record?.rank ?? "Group")}: </span><FactLine s={s} f={f} /></p>)}</div> : null}</li>
  </ol>;
}
