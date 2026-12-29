"use client";
// Flavour notes on twelve fixed axes. The papers give words, not scores, so an axis is either filled or empty.
import { useState } from "react";
import { flavour, tasted } from "@/data/notes";
import type { Species } from "@/data/types";
import { Caution } from "./blocks";
import { FactLine } from "./parts";

const R = 96, N = 12, polar = (i: number, r: number): [number, number] => { const a = -Math.PI / 2 + (i / N) * 2 * Math.PI; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; };
const wedge = (i: number, r: number) => { const a = polar(i - 0.5, r), b = polar(i + 0.5, r); return `M0 0L${a.join(" ")}A${r} ${r} 0 0 1 ${b.join(" ")}Z`; };

export function FlavourWheel({ s }: { s: Species }) {
  const { axes, rest, any } = flavour(s), [at, set] = useState(() => Math.max(0, axes.findIndex((a) => a.notes.length)));
  return <>
    {any ? <div className="@container"><div className="mt-2 grid items-center gap-x-8 gap-y-4 @xl:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]">
      <svg viewBox="-196 -138 392 276" className="wheel w-full" role="group" aria-label="Flavour and aroma notes by axis">
        {[R / 2, R].map((r) => <circle key={r} r={r} fill="none" stroke="var(--line)" />)}
        {axes.map(({ name, notes }, i) => { const on = notes.length > 0, [x, y] = polar(i, R), [lx, ly] = polar(i, R * 1.13), sensed = notes.some(tasted), words = name.split(", ");
          return <g key={name} className="axis" data-on={on ? "" : undefined} data-at={at === i ? "" : undefined} {...(on ? { role: "button", tabIndex: 0, "aria-pressed": at === i, "aria-label": `${name}, ${notes.length} ${notes.length === 1 ? "note" : "notes"}`, onPointerEnter: () => set(i), onFocus: () => set(i), onClick: () => set(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(i); } } } : { "aria-hidden": true })}>
            <path d={wedge(i, 128)} fill="transparent" />{on ? <path className="petal" d={wedge(i, R)} /> : null}
            <line x2={x} y2={y} stroke={on ? "var(--acc)" : "var(--line)"} strokeWidth={on ? 1.5 : 1} />
            {on ? <circle cx={x} cy={y} r="5" fill={sensed ? "var(--acc)" : "var(--bg)"} stroke="var(--acc)" strokeWidth="1.75" /> : null}
            <text x={lx} y={Math.abs(lx) < 12 ? (ly > 0 ? ly + 13 : ly) : ly + 4 - (words.length - 1) * 7} fontSize="13" textAnchor={Math.abs(lx) < 12 ? "middle" : lx > 0 ? "start" : "end"}>{words.map((w, q) => <tspan key={w} x={lx} dy={q ? 14 : 0}>{w}{q < words.length - 1 ? "," : ""}</tspan>)}</text></g>; })}
      </svg>
      {/* Every note is laid in the same place, so the page never jumps as the axes change. */}
      <div className="grid">{axes.map(({ name, notes }, i) => notes.length ? <div key={name} className="note" data-at={at === i ? "" : undefined} inert={at !== i}><p className="mb-2 font-medium">{name}</p><ul className="flex flex-col gap-3 leading-6">{notes.map((f) => <li key={f.id}><FactLine s={s} f={f} /><Caution of={[f]} /></li>)}</ul></div> : null)}</div>
      <ul className="mut flex flex-wrap gap-x-5 gap-y-1 text-sm @xl:col-span-2"><li className="flex items-center gap-2"><i className="key" data-full="" />Tasted or smelled</li><li className="flex items-center gap-2"><i className="key" />Measured by an instrument</li><li className="basis-full leading-5">A filled axis means a source reports that note. It does not show how strong the note is, so all are the same length. The twelve axes are our own grouping.</li></ul>
    </div></div> : null}
    {rest.length ? <div className={any ? "mt-8" : ""}>{any ? <h3 className="mb-2 font-medium">Other notes</h3> : null}<ul className="flex flex-col gap-3 leading-6">{rest.map((f) => <li key={f.id}><FactLine s={s} f={f} /><Caution of={[f]} /></li>)}</ul></div> : null}
  </>;
}
