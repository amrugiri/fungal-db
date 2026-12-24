"use client";
// Evidence, charts and the 3D viewer. Colours come from the CSS variables in app/globals.css.
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import type { Fact, MSet, Row, Scan, Species } from "@/data/types";
import { BASIS, caveat, cite, ESSENTIAL, label, link, MATERIAL, type Profile, sample, show, source, type Study, unitOf } from "@/data/select";
import { hasModel, MODEL_BASIS, type ShapeReference } from "@/specimen/models";
import { useScan, type ScanView } from "@/specimen/useScan";
import { useSpecimen, type ViewName } from "@/specimen/useSpecimen";

/* ---------- Evidence: every value opens the sentence it was copied from ---------- */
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
      <dialog ref={box} className="ev" aria-label="Where this comes from" onKeyDown={(k) => { if (k.key === "Escape") close(); }}>
        {e && src ? (
          <div key={e.from + e.what} className="ev-in">
            <div className="flex items-start justify-between gap-4"><p className="font-medium">{e.what}</p><button type="button" className="hit -my-2 -mr-1" onClick={close} autoFocus>Close</button></div>
            <blockquote className="border-l-2 border-[var(--acc)] pl-3 text-[0.95em] leading-6">{e.quote}</blockquote>
            <p className="leading-5"><a className="lk" href={link(src)} target="_blank" rel="noreferrer">{cite(src)}</a>. {src.title}.{src.venue ? ` ${src.venue}.` : ""} {e.locator ? <span className="mut">{e.locator}.</span> : null}</p>
            {e.record && Object.keys(e.record).length ? <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.86em] leading-5">{e.basis ? <><dt className="mut">Basis</dt><dd>{e.basis}</dd></> : null}{Object.entries(e.record).filter(([k]) => !/^scale_m/.test(k)).map(([k, v]) => <div key={k} className="contents"><dt className="mut">{label(k)}</dt><dd>{String(v)}</dd></div>)}</dl> : null}
            <p className="mut text-[0.86em]">{["journal", "review"].includes(src.kind) ? "Peer-reviewed." : src.kind === "regulatory" ? "Regulator’s own document." : src.kind === "catalogue" ? "Culture collection’s own page." : src.kind === "product_page" ? "Maker’s own page, not peer-reviewed." : "Taxonomic database."} Read twice, independently.{src.funding && src.funding !== "not stated" && !e.record?.funding ? ` Funding: ${src.funding}` : ""}</p>
          </div>
        ) : null}
      </dialog>
    </EvCtx.Provider>
  );
}
const setEv = (s: Species, x: MSet, r: Row): Ev => ({ s, quote: r.quote, locator: x.locator, from: x.source, what: `${label(r.key)}: ${show(r)} ${unitOf(r)}`.trim(), record: x.record, basis: [MATERIAL[x.material], BASIS[x.basis]].filter(Boolean).join(", ") });
export function useEvidence() { const open = useContext(EvCtx); return { row: (s: Species, x: MSet, r: Row) => open(setEv(s, x, r)), fact: (s: Species, f: Fact) => open({ s, quote: f.quote, locator: f.locator, from: f.source, what: f.value, record: f.record }) }; }
export function Num({ s, x, r, unit = true, className = "" }: { s: Species; x: MSet; r: Row; unit?: boolean; className?: string }) {
  const ev = useEvidence();
  return <button type="button" className={`num ${className}`} onClick={() => ev.row(s, x, r)} aria-label={`${label(r.key)} ${show(r)} ${r.unit}. Show source`}>{show(r)}{unit && unitOf(r) ? <span className="unit"> {unitOf(r)}</span> : null}</button>;
}
export function FactLine({ s, f, children }: { s: Species; f: Fact; children?: React.ReactNode }) { const ev = useEvidence(); return <button type="button" className="fact" onClick={() => ev.fact(s, f)}>{children ?? f.value}</button>; }
export const None = ({ children = "No verified value" }: { children?: React.ReactNode }) => <span className="none">{children}</span>;
export const From = ({ s, id }: { s: Species; id: string }) => { const x = source(s, id); return <a className="lk" href={link(x)} target="_blank" rel="noreferrer">{cite(x)}</a>; };

/* ---------- Choosing between studies: a plain select, because averages would invent a value ---------- */
export function Choose<T>({ items, value, on, text, name }: { items: T[]; value: number; on: (i: number) => void; text: (t: T) => string; name: string }) {
  const id = useId(); if (items.length < 2) return items[0] ? <p className="mut text-sm">{text(items[0])}</p> : null;
  return <div className="flex min-w-0 items-center gap-2 text-sm"><label htmlFor={id} className="mut shrink-0">{name}</label><select id={id} className="sel" value={value} onChange={(e) => on(Number(e.target.value))}>{items.map((t, i) => <option key={i} value={i}>{text(t)}</option>)}</select></div>;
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
  const ev = useEvidence(), n = st.keys.length, R = 100;
  const pt = (i: number, v: number): [number, number] => { const a = -Math.PI / 2 + (i / n) * 2 * Math.PI, r = ((v - st.min) / (st.max - st.min)) * R; return [+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]; }; // rounded, so server and browser draw the same digits
  const ring = (v: number) => st.keys.map((_, i) => pt(i, v).map((q) => q.toFixed(2)).join()).join(" ");
  const ticks = Array.from({ length: 4 }, (_, i) => st.min + ((i + 1) * (st.max - st.min)) / 4);
  return (
    <svg viewBox="-190 -132 380 264" style={{ maxWidth: size * 1.35 }} className="w-full" role="group" aria-label={`Panel scores from ${st.min} to ${st.max}`}>
      {ticks.map((t) => <polygon key={t} points={ring(t)} fill="none" stroke="var(--line)" />)}
      {st.keys.map((k, i) => { const [x, y] = pt(i, st.max), [lx, ly] = [+(x * 1.13).toFixed(2), +(y * 1.15).toFixed(2)]; return <g key={k}><line x2={x} y2={y} stroke="var(--line)" /><text x={lx} y={ly + 4} fontSize="11.5" fill="var(--fg)" textAnchor={Math.abs(lx) < 12 ? "middle" : lx > 0 ? "start" : "end"}>{label(k).split(" ").map((w, q) => <tspan key={q} x={lx} dy={q ? 12 : 0}>{w}</tspan>)}</text></g>; })}
      {ticks.filter((_, i) => i % 2).map((t) => <text key={t} x="4" y={pt(0, t)[1] + 11} fontSize="9.5" fill="var(--mut)">{t}</text>)}
      {sets.map((x, i) => { const p = st.keys.map((k, j) => { const r = x.rows.find((q) => q.key === k); return r?.value != null ? { r, at: pt(j, r.value) } : null; }), full = p.every(Boolean);
        return <g key={x.id} className="radar-s">{full ? <polygon points={p.map((q) => q!.at.join()).join(" ")} fill={C(i)} fillOpacity=".09" stroke={C(i)} strokeWidth="2" strokeLinejoin="round" /> : null}
          {p.map((q, j) => q ? <g key={j} transform={`translate(${q.at.join()}) scale(.72)`} fill={C(i)} stroke="var(--bg)" strokeWidth="2" className="cursor-pointer" role="button" tabIndex={0} aria-label={`${label(st.keys[j]!)}, ${seriesName(x, sets)}: ${q.r.value}. Show source`} onClick={() => ev.row(s, x, q.r)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ev.row(s, x, q.r); } }}><circle r="17" fill="transparent" stroke="none" />{SHAPES[i % 4]}<title>{`${label(st.keys[j]!)}, ${seriesName(x, sets)}: ${q.r.value}`}</title></g> : null)}</g>; })}
    </svg>
  );
}

export function Bars({ s, p, only }: { s: Species; p: Profile; only?: "essential" | "other" }) {
  const ev = useEvidence(), max = Math.max(...p.rows.map((h) => h.row.value!));
  const rows = p.rows.filter((h) => !only || ESSENTIAL.includes(h.row.key) === (only === "essential")).sort((a, b) => b.row.value! - a.row.value!);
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
  return <div className="pack"><p className="pack-h">Nutrition</p><p className="pack-b">Per {per}</p><div className="pack-t" />{main.map(Line)}{rest.length ? <><div className="pack-t !h-1" />{rest.map(Line)}</> : null}<p className="pack-n">{sample(x)}. {/^\d/.test(String(x.record.nitrogen_factor)) ? `Protein is nitrogen × ${x.record.nitrogen_factor}.` : "Protein factor not stated."}{caveat(s, x) ? ` This is ${caveat(s, x)}.` : ""}</p></div>;
}

/* ---------- The 3D view: a real scan where one exists, our model for the inside ---------- */
type MP = { s: Species; className?: string; view?: ViewName; bare?: boolean; pinned?: boolean };
type Kind = { kind: "scan" | "model"; setKind: (k: "scan" | "model") => void };
export function Model(p: MP) {
  const scan = p.s.scans?.[0], [kind, setKind] = useState<"scan" | "model">(scan ? "scan" : "model"), [go, setGo] = useState<ViewName>(p.view ?? "side");
  const want = p.view; useEffect(() => { if (!want) return; setGo(want); setKind(scan && want !== "inside" ? "scan" : "model"); }, [want, scan]);
  // A surface scan has no inside, so asking for it hands over to the illustration, and the label changes with it.
  return kind === "scan" && scan ? <ScanBox {...p} scan={scan} kind={kind} setKind={setKind} view={go} inside={() => { setGo("inside"); setKind("model"); }} seen={setGo} /> : <SolidBox {...p} kind={kind} setKind={setKind} view={go} seen={setGo} />;
}
const LABEL = { scan: "Scan of a real specimen", model: "Illustration" };
const Tag = ({ s, kind, setKind, bare }: Kind & { s: Species; bare?: boolean }) => <div className="model-t">{s.scans?.length && !bare ? <div role="group" aria-label="What is shown" className="seg">{(["scan", "model"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{LABEL[k]}</button>)}</div> : <span className="tag">{LABEL[kind]}</span>}</div>;
const keys = (turn: (a: number, b: number) => void, zoom: (k: number) => void) => (e: React.KeyboardEvent) => { const k = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); turn(k[0]!, k[1]!); } if (e.key === "+" || e.key === "=") zoom(0.8); if (e.key === "-") zoom(1.25); };
const Zoom = ({ zoom }: { zoom: (k: number) => void }) => <div className="seg"><button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)}>−</button><button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)}>+</button></div>;
const names = (s: Species): [ViewName, string][] => [["side", s.kind === "microscopic" ? "Whole" : "Side"], ["top", "Top"], ["under", "Underneath"], ["inside", "Inside"]];

function ScanBox({ s, className = "", view = "side", bare, scan, kind, setKind, inside, seen }: MP & Kind & { scan: Scan; inside: () => void; seen: (v: ViewName) => void }) {
  const from = useRef<ScanView>(view === "inside" ? "side" : view), m = useScan(scan.file, scan.up, from.current), { show } = m;
  useEffect(() => { if (view !== "inside") show(view); }, [view, show]);
  if (m.state === "failed") return <SolidBox s={s} className={className} view={view} bare={bare} kind="model" setKind={setKind} seen={seen} />;
  return <div className={`model ${className}`}>
    <canvas ref={m.canvas} tabIndex={0} onKeyDown={keys(m.turn, m.zoom)} role="application" aria-label={`3D scan of a real ${s.name}, by ${scan.creator}. Drag or use the arrow keys to turn it, plus and minus to zoom.`} className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing" />
    {m.state === "loading" ? <p className="mut absolute inset-0 grid place-items-center text-sm" role="status">Loading the scan…</p> : null}
    <Tag s={s} kind={kind} setKind={setKind} bare={bare} />
    <p className="model-by"><a className="lk" href={scan.source_page} target="_blank" rel="noreferrer">{scan.title}</a> by {scan.creator}, <a className="lk" href={scan.licence_url} target="_blank" rel="noreferrer">{scan.licence}</a></p>
    {bare ? null : <div className="model-c"><div role="group" aria-label="View" className="seg">{names(s).map(([v, n]) => <button key={v} type="button" aria-pressed={m.view === v} onClick={() => { if (v === "inside") inside(); else { show(v); seen(v); } }}>{n}</button>)}</div><div className="model-x"><Zoom zoom={m.zoom} /></div></div>}
  </div>;
}
/* Until a species has a model, its best real picture stands in. */
function Still({ s, className = "" }: { s: Species; className?: string }) { const i = s.images.find((x) => x.role === "cross_section") ?? s.images[0]; return <div className={`model ${className}`}>{i ? <><img src={i.file} alt={i.what} className="absolute inset-0 size-full object-contain" /><p className="model-by !bottom-3"><a className="lk" href={i.source_page} target="_blank" rel="noreferrer">{i.creator}</a>, <a className="lk" href={i.licence_url} target="_blank" rel="noreferrer">{i.licence}</a></p></> : null}</div>; }
function SolidBox(p: MP & Kind & { seen: (v: ViewName) => void }) { return hasModel(p.s.slug) ? <Solid {...p} /> : <Still s={p.s} className={p.className} />; }
function Solid({ s, className = "", view: want = "side", bare = false, pinned = true, kind, setKind, seen }: MP & Kind & { seen: (v: ViewName) => void }) {
  const m = useSpecimen(s.slug), id = useId(), first = useRef(true);
  const { show: go } = m; useEffect(() => { if (first.current) { first.current = false; if (want === "side") return; } go(want); }, [want, go]);
  if (m.failed) return <Still s={s} className={className} />;
  return (
    <div className={`model ${className}`}>
      <canvas ref={m.canvas} tabIndex={0} onKeyDown={keys(m.turn, m.zoom)} role="application" aria-label={`Illustrated 3D model of ${s.name}. Drag or use the arrow keys to turn it, plus and minus to zoom.`} className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing" />
      {pinned ? m.pins.map((p) => <span key={p.id} aria-hidden="true" className="pin" data-on={p.shown ? "" : undefined} data-left={p.x > (m.canvas.current?.clientWidth ?? 9999) - 100 ? "" : undefined} style={{ transform: `translate(${p.x}px, ${p.y}px)` }}><i /><b>{p.name}</b></span>) : null}
      <Tag s={s} kind={kind} setKind={setKind} bare={bare} />
      {bare ? null : <div className="model-c"><div role="group" aria-label="View" className="seg">{names(s).map(([v, n]) => <button key={v} type="button" aria-pressed={m.view === v} onClick={() => { m.show(v); seen(v); }}>{n}</button>)}</div>
        <div className="model-x"><label htmlFor={id} className="text-sm">Cut</label><input id={id} type="range" min="0" max="1" step="0.01" value={m.cut} onChange={(e) => m.setCut(Number(e.target.value))} className="w-28 accent-[var(--acc)]" /><Zoom zoom={m.zoom} /></div></div>}
    </div>
  );
}
/* What the model was drawn from: each measured size with its study, then what was drawn without one. */
export function ModelNote({ s }: { s: Species }) {
  const all = MODEL_BASIS[s.slug]; if (!all) return null;
  const drawn = all.filter((x) => x.source === "illustrative"), from = all.filter((x) => x.source !== "illustrative");
  const Item = ({ x }: { x: ShapeReference }) => <li><b className="font-medium">{x.parameter}.</b> {x.value}. {x.source !== "illustrative" ? x.url ? <a className="lk" href={x.url} target="_blank" rel="noreferrer">{x.source}</a> : x.source : x.url ? <a className="lk" href={x.url} target="_blank" rel="noreferrer">Reference used</a> : null}{x.reason ? <span className="mut block">{x.reason}</span> : null}</li>;
  return <details className="text-sm"><summary className="hit cursor-pointer mut">{s.scans?.length ? "What the illustration is based on" : "The 3D model is an illustration. What it is based on"}</summary>
    <div className="flex max-w-prose flex-col gap-4 pb-3 leading-5">
      <div><p className="mut pb-1">From published sources</p><ul className="flex flex-col gap-2">{from.map((x) => <Item key={x.parameter} x={x} />)}</ul></div>
      {drawn.length ? <div><p className="mut pb-1">Drawn without a measurement</p><ul className="flex flex-col gap-2">{drawn.map((x) => <Item key={x.parameter} x={x} />)}</ul></div> : null}
    </div></details>;
}
export const Photo = ({ i, className = "", credit = true, eager = false }: { i: Species["images"][number]; className?: string; credit?: boolean; eager?: boolean }) => <figure className={className}><img src={i.file} alt={i.what} width={i.width} height={i.height} loading={eager ? "eager" : "lazy"} className="size-full object-cover" />{credit ? <figcaption className="cap">{i.what} <a className="lk" href={i.source_page} target="_blank" rel="noreferrer">{i.creator}, {i.licence}</a></figcaption> : null}</figure>;
