"use client";
import Link from "next/link";
import { BASIS, best, facts, studies } from "@/data/select";
import type { Species } from "@/data/types";
import { Amino, Cell, Limiting, mixed, Name, Steps, Strains, Taste, Texture } from "./blocks";
import { FlavourWheel } from "./Flavour";
import { Model, None } from "./parts";

const Band = ({ ss, grid, t, note, f }: { ss: Species[]; grid: React.CSSProperties; t: string; note?: string; f: (s: Species) => React.ReactNode }) => (
  <section className="border-t border-[var(--line)] py-10"><div className="sticky left-0 max-w-[min(65ch,calc(100vw-2.5rem))]"><h2 className="text-2xl font-semibold tracking-[-0.02em]">{t}</h2>{note ? <p className="mut mt-1">{note}</p> : null}</div>
    <div className="mt-6 grid gap-8" style={grid}>{ss.map((s) => <div key={s.slug}>{f(s)}</div>)}</div></section>
);
export function ComparePage({ ss }: { ss: Species[] }) {
  const grid = { gridTemplateColumns: `repeat(${ss.length}, minmax(12rem, 1fr))` }, B = { ss, grid };
  return <div className="overflow-x-auto px-5 pb-20 md:px-8"><div style={{ minWidth: `${ss.length * 13.5}rem` }}>
    <div className="grid gap-8 pb-10" style={grid}>{ss.map((s) => <div key={s.slug}><Model s={s} className="h-[46svh]" pinned={false} /><h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em]"><Link href={`/species/${s.slug}`} className="underline-offset-4 hover:underline"><Name s={s} /></Link></h2></div>)}</div>
    <Band {...B} t="Protein" note={mixed(ss) ? "These differ in basis or nitrogen factor, so the numbers are not directly comparable. Each says which it used." : `By ${BASIS.dry_weight}.`} f={(s) => <Cell s={s} h={best.protein(s)} big="huge" />} />
    <Band {...B} t="PDCAAS" f={(s) => <Cell s={s} h={best.pdcaas(s)} big="big" />} />
    <Band {...B} t="DIAAS" f={(s) => <Cell s={s} h={best.diaas(s)} big="big" />} />
    <Band {...B} t="Limiting amino acids" f={(s) => <Limiting s={s} />} />
    <Band {...B} t="Amino acids" note="Each chart keeps its own study’s unit. Check the unit before comparing bars." f={(s) => <Amino s={s} />} />
    <Band {...B} t="Taste" note="Each panel used its own food and scale. Compare shapes within a species, not scores between them." f={(s) => <div className="flex flex-col gap-8">{studies(s, "sensory_panel").length ? <Taste s={s} as="radar" /> : null}<FlavourWheel s={s} />{!studies(s, "sensory_panel").length && !facts(s, "flavour").length && !facts(s, "aroma_compound").length ? <None /> : null}</div>} />
    <Band {...B} t="Texture" f={(s) => <Texture s={s} />} />
    <Band {...B} t="Food use and approvals" f={(s) => <Steps s={s} className="flex flex-col gap-6" />} />
    <Band {...B} t="Strains" f={(s) => <Strains s={s} />} />
  </div></div>;
}
