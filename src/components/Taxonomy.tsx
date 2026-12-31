"use client";
// The line from kingdom to species in one row. The other species here under a rank show only when someone asks for them.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { finer, type Kin, lineage, RANKS, type Rank } from "@/data/notes";
import { facts, label } from "@/data/select";
import type { Species } from "@/data/types";
import { Caution } from "./blocks";
import { FactLine, None, Ref } from "./parts";
import { warm } from "./Pic";

const bare = (t: string) => t.replace(/[^\p{L}]/gu, "").toLowerCase(); // one name printed with other spacing is one name
export function Taxonomy({ s, kin }: { s: Species; kin: Kin[] }) {
  const line = lineage(s), names = facts(s, "accepted_name"), [open, setOpen] = useState<Rank | null>(null), box = useRef<HTMLOListElement>(null);
  const share = (r: Rank) => kin.filter((k) => k.slug !== s.slug && k.line[r] && k.line[r] === line[r]?.name);
  useEffect(() => {
    if (!open) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(null); };
    addEventListener("pointerdown", out); return () => removeEventListener("pointerdown", out);
  }, [open]);
  const author = names[0]?.record?.authority, notes = [...names.slice(0, 1).filter((f) => /, with /.test(f.value)), ...names.slice(1).filter((f) => ![names[0]!.value, s.name].map(bare).includes(bare(f.value))), ...finer(s)];
  return <>
    <ol ref={box} className="tax" onKeyDown={(e) => { if (e.key === "Escape") setOpen(null); }}>
      {RANKS.map((r) => { const t = line[r], all = share(r), id = `taxon-${r}`, name = t ? <span className={r === "genus" ? "italic" : ""}>{t.name}</span> : null;
        return <li key={r} onPointerEnter={(e) => { if (e.pointerType === "mouse" && all.length) setOpen(r); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(null); }}>
          <span className="tax-r">{label(r)}</span>
          <span className="tax-n">{t ? <>{name} <Ref s={s} f={t.fact} /></> : <None />}</span>
          {all.length ? <button type="button" className="tax-o" aria-expanded={open === r} aria-controls={id} aria-label={`See ${all.length} other fungi in ${r} ${t!.name}`} onClick={(e) => { if (e.detail === 0 || matchMedia("(hover: none)").matches) setOpen(open === r ? null : r); else setOpen(r); }}>{all.length} other{all.length === 1 ? "" : "s"}</button> : null}
          {all.length ? <div id={id} className="tax-p" data-on={open === r ? "" : undefined} inert={open !== r}><div><p>Other fungi in {r} {name}</p><ul>{all.map((k) => <li key={k.slug}><Link href={`/species/${k.slug}`} onPointerEnter={() => warm(k.photo)}><i>{k.name}</i>{k.common ? <span className="mut">{k.common}</span> : null}</Link></li>)}</ul></div></div> : null}
        </li>; })}
      <li data-last=""><span className="tax-r">Species</span><span className="tax-n"><i>{s.name}</i> {names[0] ? <Ref s={s} f={names[0]} /> : null}</span>{author && !/taxonomy$/i.test(author) ? <span className="mut text-sm">{author}</span> : null}</li>
    </ol>
    <Caution of={[...Object.values(line).map((x) => x.fact), ...names]} />
    {notes.length ? <ul className="mt-4 flex flex-col gap-1">{notes.map((f) => <li key={f.id}>{f.field === "lineage" ? <span className="mut">{label(f.record?.rank ?? "Group")}: </span> : null}<FactLine s={s} f={f} /></li>)}</ul> : null}
  </>;
}
