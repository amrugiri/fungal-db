"use client";
// The specimen stays put and answers what you are reading: it turns, tips over or opens as each
// section arrives.
import { useEffect, useRef, useState } from "react";
import { common, hero } from "@/data/select";
import type { Species } from "@/data/types";
import type { ViewName } from "@/specimen/useSpecimen";
import { AllData, Amino, Credits, hasNotes, Label, Limiting, MoreQuality, Name, Notes, Protein, Quality, Steps, Strains, Taste, Taxonomy, Texture } from "./blocks";
import { Header } from "./Frame";
import { Model, ModelNote, Photo } from "./parts";
import { Pick } from "./Picks";

const Sec = ({ v, t, children }: { v: ViewName; t: string; children: React.ReactNode }) => <section data-view={v} className="stage-s"><h2 className="mb-6 text-3xl font-semibold tracking-[-0.025em]">{t}</h2>{children}</section>;
const H3 = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2 font-medium">{children}</h3>;
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mb-5 text-2xl font-semibold tracking-[-0.02em]">{children}</h2>;

export function SpeciesPage({ s }: { s: Species }) {
  const [view, setView] = useState<ViewName>("side"), col = useRef<HTMLDivElement>(null), h = hero(s), rest = s.images.filter((i) => i !== h);
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setView((e.target as HTMLElement).dataset.view as ViewName); }, { rootMargin: "-45% 0px -45% 0px" });
    col.current?.querySelectorAll("[data-view]").forEach((n) => io.observe(n)); return () => io.disconnect();
  }, []);
  return <>
    <Header over />
    <main id="main">
      <div className="relative h-[86svh] min-h-[34rem] overflow-hidden">
        {h ? <Photo i={h} credit={false} eager sizes="100vw" className="absolute inset-0" /> : null}<div className="hero-shade absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 md:p-8">
          <h1 className="text-[clamp(2.75rem,8.4vw,7.5rem)] font-semibold leading-[0.92] tracking-[-0.045em]"><Name s={s} /></h1>
          <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-xl">{common(s) ?? (s.kind === "microscopic" ? "Microscopic fungus" : "Mushroom")}</p><Pick s={s} /></div>
          {h ? <p className="max-w-[90ch] text-xs leading-4 opacity-85">{h.what} <a className="lk" href={h.source_page} target="_blank" rel="noreferrer">{h.creator}</a>, <a className="lk" href={h.licence_url} target="_blank" rel="noreferrer">{h.licence}</a></p> : null}
        </div>
      </div>
      <div className="lg:grid lg:grid-cols-[1.05fr_1fr]">
        <div className="stage-m z-10 lg:sticky lg:top-0 lg:h-svh"><Model s={s} view={view} className="h-[62svh] lg:h-svh" /></div>
        <div ref={col} className="px-5 md:px-8 lg:pr-14">
          <Sec v="side" t="How good is the protein?"><div className="grid gap-10 sm:grid-cols-2"><div className="sm:col-span-2"><H3>Protein</H3><Protein s={s} big="huge" /></div><div><H3>PDCAAS</H3><Quality s={s} k="pdcaas" big="big" /></div><div><H3>DIAAS</H3><Quality s={s} k="diaas" big="big" /></div>{s.sets.some((x) => x.kind === "protein_quality" && x.rows.some((r) => !["pdcaas", "diaas"].includes(r.key))) ? <div className="sm:col-span-2"><H3>Other measures of protein quality</H3><MoreQuality s={s} /></div> : null}</div></Sec>
          <Sec v="top" t="Its amino acids"><Amino s={s} /><div className="mt-8"><H3>Limiting amino acids</H3><Limiting s={s} /></div></Sec>
          <Sec v="under" t="How it tastes"><Taste s={s} as="radar" />{([["flavour", "In words"], ["aroma_compound", "What gives its smell"]] as const).map(([f, t]) => hasNotes(s, f) ? <div key={f} className="mt-8"><H3>{t}</H3><Notes s={s} field={f} /></div> : null)}</Sec>
          <Sec v="side" t="How it feels to bite"><Texture s={s} />{hasNotes(s, "texture_note") ? <div className="mt-8"><H3>In words</H3><Notes s={s} field="texture_note" /></div> : null}</Sec>
          <Sec v="inside" t="What is in it"><Label s={s} /><div className="mt-6"><ModelNote s={s} /></div></Sec>
          <Sec v="side" t="Can it be a product?"><Steps s={s} className="flex flex-col gap-7" /></Sec>
        </div>
      </div>
      {hasNotes(s, "safety_note") || hasNotes(s, "regulatory_note") ? <div className="grid gap-12 border-t border-[var(--line)] px-5 py-16 md:grid-cols-2 md:px-8">{([["safety_note", "Safety"], ["regulatory_note", "Other rulings"]] as const).map(([f, t]) => hasNotes(s, f) ? <section key={f}><H2>{t}</H2><Notes s={s} field={f} /></section> : null)}</div> : null}
      <div className="grid gap-12 border-t border-[var(--line)] px-5 py-16 md:grid-cols-2 md:px-8">{([["production", "How it is grown"], ["synonym", "Other scientific names"]] as const).map(([f, t]) => hasNotes(s, f) ? <section key={f}><H2>{t}</H2><Notes s={s} field={f} /></section> : null)}<section><H2>Where to get it</H2><Strains s={s} /></section><section><H2>Classification</H2><Taxonomy s={s} /></section></div>
      {rest.length ? <section aria-label="More pictures" tabIndex={0} className="flex snap-x gap-3 overflow-x-auto px-5 pb-16 md:px-8">{rest.map((i) => <Photo key={i.file} i={i} className="stage-ph" />)}</section> : null}
      <section className="border-t border-[var(--line)] px-5 py-16 md:px-8"><H2>Every number</H2><AllData s={s} /></section>
      <section className="border-t border-[var(--line)] px-5 pb-20 pt-12 md:px-8"><H2>Bibliography and credits</H2><Credits s={s} /></section>
    </main></>;
}
