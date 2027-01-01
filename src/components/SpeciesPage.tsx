"use client";
// One layout for every species: photograph and name, the facts people come for, then the same sections in the same order.
import Link from "next/link";
import { useMemo } from "react";
import { maker, refs } from "@/data/cite";
import { cleared, clears, decision, leading, limited, tidy } from "@/data/notes";
import { BASIS, best, cite, common, facts, hero, how, label, link, MATERIAL, protein, range, sample, sets, source, spread, studies, type Hit } from "@/data/select";
import type { Kin } from "@/data/notes";
import type { Fact, MSet, Species } from "@/data/types";
import { AllData, Amino, Credits, Foods, hasNotes, Label, Limiting, MoreQuality, Name, Notes, Production, Products, ProteinTable, QualityTable, Rulings, Safety, SaveBib, SaveCsv, Strains, Synonyms, Taste, Texture } from "./blocks";
import { Contents } from "./Contents";
import { FlavourWheel } from "./Flavour";
import { Header } from "./Frame";
import { focus, hue, soft } from "@/data/hues";
import { hasModel } from "@/specimen/basis";
import { FactLine, Model, ModelNote, Num, Photo, Ref } from "./parts";
import { FILLS, heroSizes, Pic } from "./Pic";
import { Pick } from "./Picks";
import { Taxonomy } from "./Taxonomy";

const up = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
/* The sources behind one section, by their number in the page's list. */
function Sources({ s, of }: { s: Species; of: { source: string }[] }) {
  const { n } = refs(s), ids = [...new Set(of.map((x) => x.source))].sort((a, b) => n.get(a)! - n.get(b)!); if (!ids.length) return null;
  const Item = ({ id }: { id: string }) => <li><span>{n.get(id)}</span><a href={link(source(s, id))} target="_blank" rel="noreferrer">{cite(source(s, id))}</a></li>;
  return <aside className="sec-r" aria-label="Sources for this section"><h3>Sources</h3><ol>{ids.slice(0, 6).map((id) => <Item key={id} id={id} />)}</ol>{ids.length > 6 ? <details><summary>{ids.length - 6} more</summary><ol>{ids.slice(6).map((id) => <Item key={id} id={id} />)}</ol></details> : null}</aside>;
}
const Sec = ({ id, t, side, children }: { id: string; t: string; side?: React.ReactNode; children: React.ReactNode }) => <section id={id} className="sec"><div className="sec-h"><h2>{t}</h2></div><div className="sec-b">{children}</div>{side}</section>;
const Blk = ({ t, children }: { t?: string; children: React.ReactNode }) => <div className="blk">{t ? <h3 className="h3">{t}</h3> : null}{children}</div>;

/* Six answers, each with its source. A gap is shown as a gap. */
function Glance({ s }: { s: Species }) {
  const N = ({ t, h, say }: { t: string; h?: Hit; say: (h: Hit) => string }) => <div><dt>{t}</dt><dd>{h ? <><Num s={s} x={h.set} r={h.row} cited className="g-n" /><p>{say(h)}</p></> : <span className="g-0">No data</span>}</dd></div>;
  const W = ({ t, v, f, note, no = "None found" }: { t: string; v: string | null; f?: Fact; note?: string; no?: string }) => <div><dt>{t}</dt><dd>{v ? <><span className="g-w">{v}{f ? <>{"\u00A0"}<Ref s={s} f={f} /></> : null}</span>{note ? <p>{note}</p> : null}</> : <span className="g-0">{no}</span>}</dd></div>;
  const say = (k: "pdcaas" | "diaas", all: Hit[]) => (h: Hit) => [MATERIAL[h.set.material], how(h.set), spread(h, all)].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase());
  const clause = (f: Fact) => tidy(f.value).split(/[:,;]|(?<=[a-z]{2})\.\s/)[0]!, goods = facts(s, "product"), sold = goods.find((f) => clause(f).length < 80) ?? goods[0], short = sold && clause(sold).length < 80 ? clause(sold) : undefined;
  const l = leading(s), ok = s.ladder.approved === true ? clears(s) : facts(s, "approval"), all = (k: string) => sets(s, "protein_quality").flatMap((set) => set.rows.filter((r) => r.key === k).map((row) => ({ set, row })));
  return <dl className="glance" aria-label="Key facts">
    <N t="Protein" h={best.protein(s)} say={(h) => up([`${BASIS[h.set.basis]}, ${MATERIAL[h.set.material]}`, range(h, protein(s))].filter(Boolean).join(". "))} />
    <N t="PDCAAS" h={best.pdcaas(s)} say={say("pdcaas", all("pdcaas"))} />
    <N t="DIAAS" h={best.diaas(s)} say={say("diaas", all("diaas"))} />
    <W t="Limiting amino acid" no="No data" v={l?.name ?? null} f={l?.fact} note={l ? up(MATERIAL[l.fact.record?.material ?? ""] ?? l.fact.record?.material ?? "") : undefined} />
    <W t="Cleared as food" v={s.ladder.approved === true ? cleared(s) : s.ladder.approved ? limited(s, "approved") : null} f={ok[0]} note={s.ladder.approved === true ? decision(ok[0]!) : undefined} />
    <W t="On sale" v={s.ladder.on_sale === true ? "Yes" : s.ladder.on_sale ? limited(s, "on_sale") : null} f={sold} note={short} />
  </dl>;
}

export function SpeciesPage({ s, kin }: { s: Species; kin: Kin[] }) {
  const h = hero(s), rest = s.images.filter((i) => i !== h), small = !!h && h.width < FILLS, F = (...f: string[]) => f.flatMap((x) => facts(s, x)), S = (...k: string[]): MSet[] => k.flatMap((x) => sets(s, x));
  const panel = studies(s, "sensory_panel").length > 0, words = hasNotes(s, "flavour") || hasNotes(s, "aroma_compound"), texture = studies(s, "texture").length > 0, solid = !!s.scans?.length || hasModel(s.slug);
  const list = useMemo((): [string, string][] => [...(solid ? [["model", "3D model"] as [string, string]] : []), ["protein", "Protein"], ["nutrition", "Nutrition"], ["taste", "Taste and texture"], ["foods", "Food use"], ["rules", "Regulation"], ["safety", "Safety"], ["strains", "Strains"], ["taxonomy", "Taxonomy"], ...(rest.length ? [["photos", "Photographs"] as [string, string]] : []), ["data", "All data"], ["sources", "Sources"]], [rest.length, solid]);
  return <>
    <style>{`:root{--hue:${hue(s.slug)};--soft:${soft(hue(s.slug))}}`}</style>
    <Header />
    <main id="main">
      <div className="sp-head" data-small={small ? "" : undefined}>
        <div className="sp-title"><p>{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</p><h1><Name s={s} /></h1><Pick s={s} /></div>
        {h ? <figure className="sp-photo" style={{ "--w": `${Math.round(h.width / 1.5)}px`, "--h": `${Math.round(h.height / 1.5)}px`, "--ar": h.width / h.height, "--at": focus(s.slug) } as React.CSSProperties}><Pic i={h} sizes={small ? heroSizes(h) : "100vw"} eager /><figcaption>Photo: <a href={h.source_page} target="_blank" rel="noreferrer">{maker(h)}</a>, <a href={h.licence_url} target="_blank" rel="noreferrer">{h.licence}</a></figcaption></figure> : null}
      </div>
      <Glance s={s} />
      <Contents list={list} />
      <div className="secs">
        {solid ? <Sec id="model" t="3D model"><div className="stage"><Model s={s} className="stage-m" /><ModelNote s={s} /></div></Sec> : null}
        <Sec id="protein" t="Protein" side={<Sources s={s} of={[...S("protein_quality", "amino_acids"), ...S("composition").filter((x) => x.rows.some((r) => r.key === "protein")), ...F("limiting_amino_acid")]} />}>
          <Blk t="Protein content"><ProteinTable s={s} /></Blk>{best.pdcaas(s) || best.diaas(s) ? <><Blk t="PDCAAS"><QualityTable s={s} k="pdcaas" /></Blk><Blk t="DIAAS"><QualityTable s={s} k="diaas" /></Blk></> : <Blk t="PDCAAS and DIAAS"><p className="none">No peer-reviewed score found.</p></Blk>}
          <Blk t="Limiting amino acids"><Limiting s={s} /></Blk><Blk t="Amino acids"><Amino s={s} split /></Blk>
          {s.sets.some((x) => x.kind === "protein_quality" && x.rows.some((r) => !["pdcaas", "diaas"].includes(r.key))) ? <Blk t="Digestibility and other measures"><MoreQuality s={s} /></Blk> : null}</Sec>
        <Sec id="nutrition" t="Nutrition" side={<Sources s={s} of={S("composition").filter((x) => x.rows.length >= 4)} />}><Blk><Label s={s} /></Blk></Sec>
        <Sec id="taste" t="Taste and texture" side={<Sources s={s} of={[...S("sensory_panel", "texture"), ...F("flavour", "aroma_compound", "texture_note")]} />}>
          {panel || !words ? <Blk t="Taste panel scores"><Taste s={s} as="radar" /></Blk> : null}{words ? <Blk t="Flavour and aroma"><FlavourWheel s={s} /></Blk> : null}
          {texture || !hasNotes(s, "texture_note") ? <Blk t="Texture"><Texture s={s} /></Blk> : null}{hasNotes(s, "texture_note") ? <Blk t={texture ? undefined : "Texture"}><Notes s={s} field="texture_note" name={texture ? "Also reported" : "Finding"} /></Blk> : null}</Sec>
        <Sec id="foods" t="Food use" side={<Sources s={s} of={F("analogue_study", "product")} />}><Blk t="On sale"><Products s={s} /></Blk><Blk t="Tested in foods"><Foods s={s} /></Blk></Sec>
        <Sec id="rules" t="Regulation" side={<Sources s={s} of={F("approval", "regulatory_note")} />}><Blk><Rulings s={s} /></Blk></Sec>
        <Sec id="safety" t="Safety" side={<Sources s={s} of={F("safety_note")} />}><Blk><Safety s={s} /></Blk></Sec>
        <Sec id="strains" t="Strains and production" side={<Sources s={s} of={F("strain", "production")} />}><Blk t="Strains"><Strains s={s} /></Blk>{hasNotes(s, "production") ? <Blk t="Production"><Production s={s} /></Blk> : null}</Sec>
        <Sec id="taxonomy" t="Taxonomy" side={<Sources s={s} of={F("lineage", "accepted_name", "synonym", "common_name")} />}><Blk><Taxonomy s={s} kin={kin} /></Blk>{hasNotes(s, "common_name") ? <Blk t="Common names"><ul className="flex flex-col gap-1">{facts(s, "common_name").map((f) => <li key={f.id}><FactLine s={s} f={f} /></li>)}</ul></Blk> : null}{hasNotes(s, "synonym") ? <Blk t="Synonyms"><Synonyms s={s} /></Blk> : null}</Sec>
        {rest.length ? <Sec id="photos" t="Photographs"><div className="photos">{rest.map((i) => <Photo key={i.file} i={i} />)}</div></Sec> : null}
        <Sec id="data" t="All data"><Blk><div className="mb-5"><SaveCsv s={s} /></div><AllData s={s} /></Blk></Sec>
        <Sec id="sources" t="Sources"><Blk><div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2"><SaveBib s={s} /><Link className="lk hit" href={`/contribute?species=${s.slug}`}>Add or correct something</Link></div><Credits s={s} /></Blk></Sec>
      </div>
    </main></>;
}
