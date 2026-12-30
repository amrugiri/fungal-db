"use client";
// The specimen stays put and answers what you are reading: it turns, tips over or opens as each
// section arrives.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { common, hero, studies } from "@/data/select";
import type { Kin } from "@/data/notes";
import type { Species } from "@/data/types";
import type { ViewName } from "@/specimen/useSpecimen";
import { AllData, Amino, Credits, hasNotes, Label, Limiting, MoreQuality, Name, Notes, Protein, Quality, Steps, Strains, Taste, Texture } from "./blocks";
import { FlavourWheel } from "./Flavour";
import { Header } from "./Frame";
import { Model, ModelNote, Photo } from "./parts";
import { Pick } from "./Picks";
import { Taxonomy } from "./Taxonomy";

const Sec = ({ v, t, children }: { v: ViewName; t: string; children: React.ReactNode }) => <section data-view={v} className="stage-s"><h2 className="mb-6 text-3xl font-semibold tracking-[-0.025em]">{t}</h2>{children}</section>;
const H3 = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2 font-medium">{children}</h3>;
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mb-5 text-2xl font-semibold tracking-[-0.02em]">{children}</h2>;

const FILLS = 2000; // narrowest original, in pixels, that still looks sharp across a whole window
export function SpeciesPage({ s, kin }: { s: Species; kin: Kin[] }) {
  const [view, setView] = useState<ViewName>("side"), col = useRef<HTMLDivElement>(null), h = hero(s), rest = s.images.filter((i) => i !== h), small = !!h && h.width < FILLS;
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setView((e.target as HTMLElement).dataset.view as ViewName); }, { rootMargin: "-45% 0px -45% 0px" });
    col.current?.querySelectorAll("[data-view]").forEach((n) => io.observe(n)); return () => io.disconnect();
  }, []);
  return <>
    <Header over />
    <main id="main">
      <div className="relative h-[86svh] min-h-[34rem] overflow-hidden">
        {h ? !small ? <><Photo i={h} credit={false} eager sizes="100vw" className="hero-fill absolute inset-0" /><div className="hero-shade absolute inset-0" /></> : <div className="hero-own" style={{ "--w": `${Math.round(h.width / 1.5)}px`, "--h": `${Math.round(h.height / 1.5)}px` } as React.CSSProperties}><Image src={h.file} alt={h.what} width={h.width} height={h.height} sizes="(min-width: 1024px) 50vw, 100vw" preload fetchPriority="high" /></div> : null}
        <div className={`absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 md:p-8 ${small ? "lg:w-[46%]" : ""}`}>
          <h1 className={`${small ? "text-[clamp(2.75rem,6vw,6rem)]" : "text-[clamp(2.75rem,8.4vw,7.5rem)]"} font-semibold leading-[0.92] tracking-[-0.045em]`}><Name s={s} /></h1>
          <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-xl">{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</p><Pick s={s} /></div>
          {h ? <p className="max-w-[90ch] text-xs leading-4 opacity-85">{h.what} <a className="lk" href={h.source_page} target="_blank" rel="noreferrer">{h.creator}</a>, <a className="lk" href={h.licence_url} target="_blank" rel="noreferrer">{h.licence}</a></p> : null}
        </div>
      </div>
      <div className="lg:grid lg:grid-cols-[1.05fr_1fr]">
        <div className="stage-m z-10 lg:sticky lg:top-0 lg:h-svh"><Model s={s} view={view} className="h-[62svh] lg:h-auto lg:min-h-0 lg:flex-1" /><ModelNote s={s} /></div>
        <div ref={col} className="px-5 md:px-8 lg:pr-14">
          <Sec v="side" t="Protein"><div className="grid gap-10 sm:grid-cols-2"><div className="sm:col-span-2"><Protein s={s} big="huge" /></div><div><H3>PDCAAS</H3><Quality s={s} k="pdcaas" big="big" /></div><div><H3>DIAAS</H3><Quality s={s} k="diaas" big="big" /></div>{s.sets.some((x) => x.kind === "protein_quality" && x.rows.some((r) => !["pdcaas", "diaas"].includes(r.key))) ? <div className="sm:col-span-2"><H3>Other quality measures</H3><MoreQuality s={s} /></div> : null}</div></Sec>
          <Sec v="top" t="Amino acids"><Amino s={s} /><div className="mt-8"><H3>Limiting amino acids</H3><Limiting s={s} /></div></Sec>
          <Sec v="under" t="Taste and aroma">{studies(s, "sensory_panel").length ? <><H3>Scores from tasting panels</H3><Taste s={s} as="radar" /></> : hasNotes(s, "flavour") || hasNotes(s, "aroma_compound") ? null : <Taste s={s} as="radar" />}{hasNotes(s, "flavour") || hasNotes(s, "aroma_compound") ? <div className={studies(s, "sensory_panel").length ? "mt-10" : ""}>{studies(s, "sensory_panel").length ? <H3>Flavour and aroma notes</H3> : null}<FlavourWheel s={s} /></div> : null}</Sec>
          <Sec v="side" t="Texture"><Texture s={s} />{hasNotes(s, "texture_note") ? <div className="mt-8"><H3>Texture notes</H3><Notes s={s} field="texture_note" /></div> : null}</Sec>
          <Sec v="inside" t="Composition"><Label s={s} /></Sec>
          <Sec v="side" t="Food use"><Steps s={s} only={["tested", "on_sale"]} className="flex flex-col gap-7" /></Sec>
        </div>
      </div>
      <section className="border-t border-[var(--line)] px-5 py-16 md:px-8"><H2>Regulation and safety</H2><div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        <div className="flex flex-col gap-8"><Steps s={s} only={["approved"]} />{hasNotes(s, "regulatory_note") ? <div><H3>Other rulings</H3><Notes s={s} field="regulatory_note" /></div> : null}</div>
        <div><H3>Safety</H3>{hasNotes(s, "safety_note") ? <Notes s={s} field="safety_note" /> : <p className="mut text-sm">We found no published safety finding to report.</p>}</div></div></section>
      <section className="border-t border-[var(--line)] px-5 py-16 md:px-8"><H2>Taxonomy</H2><Taxonomy s={s} kin={kin} />{hasNotes(s, "synonym") ? <div className="mt-10"><H3>Synonyms</H3><Notes s={s} field="synonym" /></div> : null}</section>
      <div className="grid gap-12 border-t border-[var(--line)] px-5 py-16 md:grid-cols-2 md:px-8">{hasNotes(s, "production") ? <section><H2>Production</H2><Notes s={s} field="production" /></section> : null}<section><H2>Strains</H2><Strains s={s} /></section></div>
      {rest.length ? <section aria-label="More photographs" tabIndex={0} className="flex snap-x gap-3 overflow-x-auto px-5 pb-16 md:px-8">{rest.map((i) => <Photo key={i.file} i={i} className="stage-ph" />)}</section> : null}
      <section className="border-t border-[var(--line)] px-5 py-16 md:px-8"><H2>All data</H2><AllData s={s} /></section>
      <section className="border-t border-[var(--line)] px-5 pb-20 pt-12 md:px-8"><H2>References and credits</H2><Credits s={s} /></section>
    </main></>;
}
