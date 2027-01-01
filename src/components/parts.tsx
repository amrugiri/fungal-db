"use client";
// Evidence, charts and the 3D viewer. Colours come from the CSS variables in app/globals.css.
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import type { Fact, MSet, Row, Scan, Species } from "@/data/types";
import { BASIS, caveat, cite, ESSENTIAL, label, link, MATERIAL, type Profile, sample, show, source, type Study, unitOf } from "@/data/select";
import { maker, refs } from "@/data/cite";
import { tidy } from "@/data/notes";
import { hasModel, MODEL_BASIS, STILLS, type ShapeReference } from "@/specimen/basis";
import type { ViewName } from "@/specimen/useSpecimen";
import { Pic } from "./Pic";

/* ---------- Evidence: every value opens the sentence it was copied from ---------- */
/* What stands behind a source, said only where it changes how far to trust it. */
const KIND: Record<string, string> = { journal: "Peer-reviewed.", review: "Peer-reviewed.", regulatory: "Regulatory document, not peer-reviewed.", catalogue: "Culture collection record.", product_page: "Product page, not peer-reviewed." };
type Ev = { s: Species; quote: string; locator?: string; from: string; what: string; record?: Record<string, string | number>; basis?: string };
const EvCtx = createContext<(e: Ev) => void>(() => {});
export function Evidence({ children }: { children: React.ReactNode }) {
  const [e, set] = useState<Ev | null>(null); const box = useRef<HTMLDialogElement>(null), back = useRef<HTMLElement | null>(null);
  const open = (x: Ev) => { back.current = document.activeElement as HTMLElement; set(x); };
  useEffect(() => { if (e) box.current?.show(); }, [e]);
  const close = () => { box.current?.close(); set(null); back.current?.focus({ preventScroll: true }); };
  const src = e && source(e.s, e.from);
  return (
    <EvCtx.Provider value={open}>
      {children}
      <dialog ref={box} className="ev" aria-label="Source" onKeyDown={(k) => { if (k.key === "Escape") close(); }}>
        {e && src ? (
          <div key={e.from + e.what} className="ev-in">
            <div className="flex items-start justify-between gap-4"><p className="font-medium">{e.what}</p><button type="button" className="hit -my-2 -mr-1" onClick={close} autoFocus>Close</button></div>
            <blockquote className="border-l-2 border-[var(--acc)] pl-3 text-[0.95em] leading-6">{e.quote}</blockquote>
            <p className="leading-5"><a className="lk" href={link(src)} target="_blank" rel="noreferrer">{cite(src)}</a>. {src.title}.{src.venue ? ` ${src.venue}.` : ""} {e.locator ? <span className="mut">{e.locator}.</span> : null}</p>
            {e.record && Object.keys(e.record).length ? <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.86em] leading-5">{e.basis ? <><dt className="mut">Basis</dt><dd>{e.basis}</dd></> : null}{Object.entries(e.record).filter(([k]) => !/^(scale_m|counts$)/.test(k)).map(([k, v]) => <div key={k} className="contents"><dt className="mut">{label(k)}</dt><dd>{String(v)}</dd></div>)}</dl> : null}
            {KIND[src.kind] || src.funding ? <p className="mut text-[0.86em]">{[KIND[src.kind], src.funding && src.funding !== "not stated" && !e.record?.funding ? `Funding: ${src.funding}` : ""].filter(Boolean).join(" ")}</p> : null}
          </div>
        ) : null}
      </dialog>
    </EvCtx.Provider>
  );
}
const setEv = (s: Species, x: MSet, r: Row): Ev => ({ s, quote: r.quote, locator: x.locator, from: x.source, what: `${label(r.key)}: ${show(r)} ${unitOf(r)}`.trim(), record: x.record, basis: [MATERIAL[x.material], BASIS[x.basis]].filter(Boolean).join(", ") });
export function useEvidence() { const open = useContext(EvCtx); return { row: (s: Species, x: MSet, r: Row) => open(setEv(s, x, r)), fact: (s: Species, f: Fact) => open({ s, quote: f.quote, locator: f.locator, from: f.source, what: f.value, record: f.record }) }; }
/* The number of a source in the page's own list. Compare shows several lists at once, so there it says "source" instead. */
export const Numbered = createContext(true);
export function Num({ s, x, r, unit = true, cited = false, className = "" }: { s: Species; x: MSet; r: Row; unit?: boolean; cited?: boolean; className?: string }) {
  const ev = useEvidence(), on = useContext(Numbered);
  return <button type="button" className={`num ${className}`} onClick={() => ev.row(s, x, r)} aria-label={`${label(r.key)} ${show(r)} ${unitOf(r)}. Show source`}><span className="num-v">{show(r)}</span>{unit && unitOf(r) ? <span className="unit"> {unitOf(r)}</span> : null}{cited && on ? <span className="ref"> [{refs(s).n.get(x.source)}]</span> : null}</button>;
}
const Mark = ({ s, id, on }: { s: Species; id: string; on: () => void }) => { const n = useContext(Numbered), x = source(s, id); return <button type="button" className={n ? "ref" : "ref lk"} title={`${cite(x)}. ${x.title}`} aria-label={`Source ${refs(s).n.get(id)}: ${cite(x)}. Show quote`} onClick={on}>{n ? `[${refs(s).n.get(id)}]` : "source"}</button>; };
/* Opens the quote behind a fact, or behind a table of measurements. */
export const Ref = ({ s, f, x }: { s: Species; f?: Fact; x?: MSet }) => { const ev = useEvidence(); return <Mark s={s} id={(f ?? x)!.source} on={() => (f ? ev.fact(s, f) : ev.row(s, x!, x!.rows[0]!))} />; };
export const FactLine = ({ s, f, children }: { s: Species; f: Fact; children?: React.ReactNode }) => <span>{children ?? tidy(f.value)}{"\u00A0"}<Ref s={s} f={f} /></span>;
export const None = ({ children = "No data" }: { children?: React.ReactNode }) => <span className="none">{children}</span>;
export const From = ({ s, id }: { s: Species; id: string }) => { const x = source(s, id); return <a className="lk" href={link(x)} target="_blank" rel="noreferrer">{cite(x)}</a>; };

/* ---------- Choosing between studies: a plain select, because averages would invent a value ---------- */
export function Choose<T>({ items, value, on, text, name }: { items: T[]; value: number; on: (i: number) => void; text: (t: T) => string; name: string }) {
  const id = useId(); if (items.length < 2) return items[0] ? <p className="pickone"><span>{name}</span>{text(items[0])}</p> : null;
  return <div className="pickone"><label htmlFor={id}>{name}</label><select id={id} className="sel" value={value} onChange={(e) => on(Number(e.target.value))}>{items.map((t, i) => <option key={i} value={i}>{text(t)}</option>)}</select></div>;
}

/* ---------- Charts ---------- */
const C = (i: number) => `var(--c${(i % 4) + 1})`;
/* Names a sample by what sets it apart from the others in its study, in the source's own words. */
const clauses = (x: MSet) => String(x.record.preparation ?? x.record.strain_or_product ?? "").split(/[;,():]| - /).map((c) => c.trim()).filter(Boolean);
export const seriesName = (x: MSet, all: MSet[]) => { if (all.length < 2) return sample(x); const other = all.filter((y) => y !== x).map(clauses), own = clauses(x).filter((c) => !other.every((o) => o.includes(c))); return (own.slice(0, 2).join(", ") || sample(x)).replace(/^./, (c) => c.toUpperCase()); };
/* At most four series fit one chart; if a study has more, take evenly spaced ones and say so. */
export const four = (xs: MSet[]) => (xs.length <= 4 ? xs : [0, 1, 2, 3].map((i) => xs[Math.round((i * (xs.length - 1)) / 3)]!));

export function Legend({ sets }: { sets: MSet[] }) { return <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{sets.map((x, i) => <li key={x.id} className="flex items-center gap-2"><Glyph i={i} /><span>{seriesName(x, sets)}</span></li>)}</ul>; }
const SHAPES = [<circle key="0" r="5" />, <rect key="1" x="-4.6" y="-4.6" width="9.2" height="9.2" rx="1" />, <path key="2" d="M0-6 5.6 4.4H-5.6Z" />, <path key="3" d="M0-6.2 6.2 0 0 6.2-6.2 0Z" />];
const Glyph = ({ i }: { i: number }) => <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true" className="shrink-0" fill={C(i)}>{SHAPES[i % 4]}</svg>;

/* One axis per attribute. Every axis is the panel's own scale, end to end. */
export function Axes({ s, st, sets }: { s: Species; st: Study; sets: MSet[] }) {
  const ev = useEvidence(), at = (v: number) => ((v - st.min) / (st.max - st.min)) * 100;
  return (
    <div className="flex flex-col">
      {st.keys.map((k) => (
        <div key={k} className="grid grid-cols-[7.5rem_1fr] items-center gap-3">
          <span className="text-sm">{label(k)}</span>
          <div className="relative h-9"><span className="absolute inset-x-0 top-1/2 h-px bg-[var(--line)]" />
            {sets.map((x, i) => { const r = x.rows.find((q) => q.key === k); return r?.value != null ? <button key={x.id} type="button" title={`${seriesName(x, sets)}: ${r.value}`} aria-label={`${label(k)}, ${seriesName(x, sets)}: ${r.value} on a scale of ${st.min} to ${st.max}. Show source`} onClick={() => ev.row(s, x, r)} className="dot" style={{ left: `${at(r.value)}%`, zIndex: i }}><Glyph i={i} /></button> : null; })}
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[7.5rem_1fr] gap-3 text-xs"><span /><span className="mut flex justify-between"><span>{st.min}</span><span>{(st.min + st.max) / 2}</span><span>{st.max}</span></span></div>
    </div>
  );
}

export function Radar({ s, st, sets, size = 340 }: { s: Species; st: Study; sets: MSet[]; size?: number }) {
  const ev = useEvidence(), n = st.keys.length, R = 100, [at, setAt] = useState<number | null>(null);
  const pt = (i: number, v: number): [number, number] => { const a = -Math.PI / 2 + (i / n) * 2 * Math.PI, r = ((v - st.min) / (st.max - st.min)) * R; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; }; // rounded, so server and browser draw the same digits
  const ring = (v: number) => st.keys.map((_, i) => pt(i, v).map((q) => q.toFixed(2)).join()).join(" ");
  const ticks = Array.from({ length: 4 }, (_, i) => st.min + ((i + 1) * (st.max - st.min)) / 4);
  const wedge = (i: number) => { const e = (j: number) => { const a = -Math.PI / 2 + (j / n) * 2 * Math.PI; return `${(Math.cos(a) * 128).toFixed(2)} ${(Math.sin(a) * 128).toFixed(2)}`; }; return `M0 0L${e(i - 0.5)}A128 128 0 0 1 ${e(i + 0.5)}Z`; };
  return (<div>
    <svg viewBox="-190 -132 380 264" style={{ maxWidth: size * 1.35 }} className="wheel w-full" role="group" onPointerLeave={() => setAt(null)} aria-label={`Panel scores from ${st.min} to ${st.max}`}>
      {ticks.map((t) => <polygon key={t} points={ring(t)} fill="none" stroke="var(--line)" />)}
      {st.keys.map((k, i) => { const [x, y] = pt(i, st.max), [lx, ly] = [+(x * 1.13).toFixed(2), +(y * 1.15).toFixed(2)]; return <g key={k} className="axis" data-on="" data-at={at === i ? "" : undefined} onPointerEnter={() => setAt(i)} onClick={() => setAt(i)}><path d={wedge(i)} fill="transparent" /><line x2={x} y2={y} stroke={at === i ? "var(--fg)" : "var(--line)"} /><text x={lx} y={ly + 4} fontSize="11.5" textAnchor={Math.abs(lx) < 12 ? "middle" : lx > 0 ? "start" : "end"}>{label(k).split(" ").map((w, q) => <tspan key={q} x={lx} dy={q ? 12 : 0}>{w}</tspan>)}</text></g>; })}
      {ticks.filter((_, i) => i % 2).map((t) => <text key={t} x="4" y={pt(0, t)[1] + 11} fontSize="9.5" fill="var(--mut)">{t}</text>)}
      {sets.map((x, i) => { const p = st.keys.map((k, j) => { const r = x.rows.find((q) => q.key === k); return r?.value != null ? { r, at: pt(j, r.value) } : null; }), full = p.every(Boolean);
        return <g key={x.id} className="radar-s">{full ? <polygon points={p.map((q) => q!.at.join()).join(" ")} fill={C(i)} fillOpacity=".09" stroke={C(i)} strokeWidth="2" strokeLinejoin="round" /> : null}
          {p.map((q, j) => q ? <g key={j} transform={`translate(${q.at.join()}) scale(.72)`} fill={C(i)} stroke="var(--bg)" strokeWidth="2" className="cursor-pointer" onPointerEnter={() => setAt(j)} onFocus={() => setAt(j)} role="button" tabIndex={0} aria-label={`${label(st.keys[j]!)}, ${seriesName(x, sets)}: ${q.r.value}. Show source`} onClick={() => ev.row(s, x, q.r)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ev.row(s, x, q.r); } }}><circle r="17" fill="transparent" stroke="none" />{SHAPES[i % 4]}<title>{`${label(st.keys[j]!)}, ${seriesName(x, sets)}: ${q.r.value}`}</title></g> : null)}</g>; })}
    </svg>
    <p className="min-h-[3.5rem] text-sm leading-5" aria-live="polite">{at === null ? <span className="mut">Scale {st.min} to {st.max}. Select an axis for its scores.</span> : <><b className="font-medium">{label(st.keys[at]!)}</b> {sets.map((x, i) => { const q = x.rows.find((y) => y.key === st.keys[at]); return q?.value != null ? <span key={x.id} className="mr-3 inline-flex items-center gap-1.5"><Glyph i={i} />{q.value}</span> : null; })}</>}</p></div>
  );
}

export function Bars({ s, p, only }: { s: Species; p: Profile; only?: "essential" | "other" }) {
  const ev = useEvidence(), acids = p.rows.filter((h) => !/^total/.test(h.row.key)), max = Math.max(...acids.map((h) => h.row.value!)); // totals are in All data
  const rows = acids.filter((h) => !only || ESSENTIAL.includes(h.row.key) === (only === "essential")).sort((a, b) => b.row.value! - a.row.value!);
  return <ul className="flex flex-col">{rows.map(({ set, row }) => (
    <li key={row.key}><button type="button" onClick={() => ev.row(s, set, row)} className="bar" aria-label={`${label(row.key)} ${row.value} ${row.unit}. Show source`}>
      <span className="truncate text-left">{label(row.key)}</span><span className="relative h-2.5"><span className="bar-f" style={{ transform: `scaleX(${row.value! / max})`, background: ESSENTIAL.includes(row.key) ? "var(--c1)" : "var(--track)" }} /></span><span className="min-w-[2.75rem] text-right tabular-nums">{row.value}</span></button></li>
  ))}</ul>;
}

/* Laid out like the back of a pack, on the source's own basis. No daily values: they would have to be worked out. */
const MAIN = ["energy", "fat", "carbohydrate", "fibre", "protein"], SUB: Record<string, string> = { saturated_fat: "fat", sugars: "carbohydrate" };
export function Pack({ s, x }: { s: Species; x: MSet }) {
  const order = [...MAIN.flatMap((k) => [k, ...Object.keys(SUB).filter((q) => SUB[q] === k)])], rows = [...x.rows].sort((a, b) => ((order.indexOf(a.key) + 99) % 99.5) - ((order.indexOf(b.key) + 99) % 99.5));
  const per = /per_/.test(x.basis) ? BASIS[x.basis] : `100 g ${BASIS[x.basis] ?? ""}`, main = rows.filter((r) => order.includes(r.key)).sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)), rest = rows.filter((r) => !order.includes(r.key));
  const Line = (r: Row) => <div key={r.key} className={`pack-r ${SUB[r.key] ? "pl-4" : ""} ${r.key === "protein" ? "pack-p" : ""}`}><span className={MAIN.includes(r.key) ? "font-bold" : ""}>{label(r.key)}</span><Num s={s} x={x} r={r} /></div>;
  return <div className="pack"><p className="pack-h">Nutrition</p><p className="pack-b">Per {per}</p><div className="pack-t" />{main.map(Line)}{rest.length ? <><div className="pack-t !h-1" />{rest.map(Line)}</> : null}<p className="pack-n">{sample(x)}. {/^\d/.test(String(x.record.nitrogen_factor)) ? `Protein is nitrogen × ${x.record.nitrogen_factor}.` : "Nitrogen factor not stated."}{caveat(s, x) ? ` ${caveat(s, x).replace(/^./, (c) => c.toUpperCase())}.` : ""} <Ref s={s} x={x} /></p></div>;
}

/* ---------- The 3D view: a real scan where one exists, our model for the inside ---------- */
const Live = dynamic(() => import("./Live"), { ssr: false }); // three.js and the models arrive only when a 3D view is wanted
export const LABEL = { scan: "3D scan", model: "Illustration" };
/* A still of the same specimen, framed exactly as the 3D view opens, holds its place until that view is ready.
   On the home page (`bare`) the 3D starts when someone reaches for the specimen, and one runs at a time. */
export function Model({ s, className = "", view, bare = false, pinned = true, on = true }: { s: Species; className?: string; view?: ViewName; bare?: boolean; pinned?: boolean; on?: boolean }) {
  const scan = s.scans?.[0], own = scan ? "scan" : "model", [kind, setKind] = useState<"scan" | "model">(own), [go, setGo] = useState<ViewName>(view ?? "side");
  const box = useRef<HTMLDivElement>(null), byKey = useRef(false), [live, setLive] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  // A surface scan has no inside, so asking for it hands over to the illustration, and the label changes with it.
  useEffect(() => { if (!view) return; setGo(view); setKind(scan && view !== "inside" ? "scan" : "model"); }, [view, scan]);
  useEffect(() => {
    if (bare || !box.current) return;
    // The header photo goes first. The 3D starts once the page has settled, or at the first scroll, with its still in place meanwhile.
    let wait = 0; const go = () => { clearTimeout(wait); removeEventListener("scroll", go); setLive(true); };
    const io = new IntersectionObserver(([x]) => { if (!x!.isIntersecting) return; io.disconnect(); if (scrollY > 0) go(); else { wait = window.setTimeout(go, 1000); addEventListener("scroll", go, { passive: true, once: true }); } }, { rootMargin: "75% 0px" });
    io.observe(box.current); return () => { io.disconnect(); clearTimeout(wait); removeEventListener("scroll", go); };
  }, [bare]);
  useEffect(() => { if (on) return; const t = setTimeout(() => { setLive(false); setReady(false); }, 200); return () => clearTimeout(t); }, [on]);
  const done = useCallback(() => setReady(true), []), broke = useCallback(() => { if (kind === "scan" && hasModel(s.slug)) setKind("model"); else setFailed(true); }, [kind, s.slug]);
  if (!scan && !hasModel(s.slug) || (failed && !bare)) return <Still s={s} className={className} />;
  const start = bare ? () => setLive(true) : undefined;
  return <div ref={box} className={`model ${className}`} data-bare={bare ? "" : undefined} onPointerEnter={start} onPointerDown={start}>
    {kind === own ? <Poster s={s} hidden={ready} /> : null}
    {bare && !ready ? <button type="button" className="absolute inset-0 size-full cursor-grab" aria-label={`Turn the 3D ${kind === "scan" ? "scan" : "model"} of ${s.name}`} onFocus={(e) => { byKey.current = e.currentTarget.matches(":focus-visible"); setLive(true); }} /> : null}
    {live && !failed ? <Live key={kind} s={s} kind={kind} view={go} bare={bare} pinned={pinned} focus={byKey} onReady={done} onFail={broke} onView={setGo} onInside={() => { setGo("inside"); setKind("model"); }} /> : null}
    <div className="model-t">{scan && !bare ? <div role="group" aria-label="What is shown" className="seg">{(["scan", "model"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{LABEL[k]}</button>)}</div> : <span className="tag">{LABEL[kind]}</span>}</div>
    {scan && kind === "scan" ? <p className="model-by"><a className="lk" href={scan.source_page} target="_blank" rel="noreferrer">{scan.title}</a> by {scan.creator}, <a className="lk" href={scan.licence_url} target="_blank" rel="noreferrer">{scan.licence}</a></p> : null}
  </div>;
}
const Poster = ({ s, hidden }: { s: Species; hidden: boolean }) => { const x = STILLS[s.slug]; return x ? <div className="poster" data-off={hidden ? "" : undefined}><img src={`/models/${s.slug}-s.webp`} srcSet={`/models/${s.slug}-s.webp ${x[1]}w, /models/${s.slug}.webp ${x[0]}w`} sizes="(min-width: 1024px) 50vw, 60vw" width={x[0]} height={1300} alt="" decoding="async" style={{ "--fit": x[2] } as React.CSSProperties} /></div> : null; };
/* Until a species has a model, its best real picture stands in. */
function Still({ s, className = "" }: { s: Species; className?: string }) { const i = s.images.find((x) => x.role === "cross_section") ?? s.images[0]; return <div className={`model ${className}`}>{i ? <><Pic i={i} sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 size-full object-contain" /><p className="model-by !bottom-3"><a className="lk" href={i.source_page} target="_blank" rel="noreferrer">{i.creator}</a>, <a className="lk" href={i.licence_url} target="_blank" rel="noreferrer">{i.licence}</a></p></> : null}</div>; }
/* What the model was drawn from: each measured size with its study, then what no paper measured. */
export function ModelNote({ s }: { s: Species }) {
  const all = MODEL_BASIS[s.slug]; if (!all) return null;
  const drawn = all.filter((x) => x.source === "illustrative"), from = all.filter((x) => x.source !== "illustrative");
  const Item = ({ x }: { x: ShapeReference }) => <li><span className="basis-k">{x.parameter}</span><span>{x.value}{x.reason ? <span className="mut block text-[0.92em]">{x.reason}</span> : null}{x.url || x.source !== "illustrative" ? <span className="block text-[0.92em]">{x.url ? <a className="lk" href={x.url} target="_blank" rel="noreferrer">{x.source === "illustrative" ? "Reference" : x.source}</a> : x.source}</span> : null}</span></li>;
  return <div className="basis" tabIndex={0} role="group" aria-label="Model sources"><h3>Model sources</h3>
    <h4>Measured</h4><ul>{from.map((x) => <Item key={x.parameter} x={x} />)}</ul>
    {drawn.length ? <><h4>Not measured</h4><ul>{drawn.map((x) => <Item key={x.parameter} x={x} />)}</ul></> : null}</div>;
}
export const Photo = ({ i, className = "", credit = true, eager = false, sizes = "(min-width: 40rem) 25rem, 78vw" }: { i: Species["images"][number]; className?: string; credit?: boolean; eager?: boolean; sizes?: string }) => <figure className={className}><Pic i={i} sizes={sizes} eager={eager} className="size-full object-cover" />{credit ? <figcaption className="cap"><span title={i.what}>{i.what}</span><a className="lk" href={i.source_page} target="_blank" rel="noreferrer">{maker(i)}, {i.licence}</a></figcaption> : null}</figure>;
