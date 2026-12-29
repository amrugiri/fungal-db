"use client";
// The moving part of the 3D view. Loaded on demand, because it brings three.js and every model with it.
import { useEffect, useId, useRef, type RefObject } from "react";
import type { Scan, Species } from "@/data/types";
import { useScan, type ScanView } from "@/specimen/useScan";
import { useSpecimen, type ViewName } from "@/specimen/useSpecimen";

type P = { s: Species; view: ViewName; bare: boolean; pinned: boolean; focus: RefObject<boolean>; onReady: () => void; onFail: () => void; onView: (v: ViewName) => void; onInside: () => void };
const keys = (turn: (a: number, b: number) => void, zoom: (k: number) => void) => (e: React.KeyboardEvent) => { const k = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); turn(k[0]!, k[1]!); } if (e.key === "+" || e.key === "=") zoom(0.8); if (e.key === "-") zoom(1.25); };
const Zoom = ({ zoom }: { zoom: (k: number) => void }) => <div className="seg"><button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)}>−</button><button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)}>+</button></div>;
const names = (s: Species): [ViewName, string][] => [["side", s.kind === "microscopic" ? "Whole" : "Side"], ["top", "Top"], ["under", "Underneath"], ["inside", "Inside"]];
const CANVAS = "absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing";
/* Someone who arrived by keyboard keeps their place when the canvas takes over from the still. */
const useReady = (canvas: RefObject<HTMLCanvasElement | null>, { focus, onReady }: P) => () => { if (focus.current) { focus.current = false; canvas.current?.focus({ preventScroll: true }); } onReady(); };

export default function Live({ kind, ...p }: P & { kind: "scan" | "model" }) { const scan = p.s.scans?.[0]; return kind === "scan" && scan ? <ScanView3D {...p} scan={scan} /> : <Solid {...p} />; }

function ScanView3D(p: P & { scan: Scan }) {
  const { s, view, bare, scan, onFail, onView, onInside } = p, at = useRef<() => void>(() => {});
  const from = useRef<ScanView>(view === "inside" ? "side" : view), m = useScan(scan.file, scan.up, from.current, () => at.current()), { show } = m, ready = useReady(m.canvas, p);
  useEffect(() => { at.current = ready; });
  useEffect(() => { if (view !== "inside") show(view); }, [view, show]);
  useEffect(() => { if (m.state === "failed") onFail(); }, [m.state, onFail]);
  return <>
    <canvas ref={m.canvas} tabIndex={0} onKeyDown={keys(m.turn, m.zoom)} role="application" aria-label={`3D scan of a real ${s.name}, by ${scan.creator}. Drag or use the arrow keys to turn it, plus and minus to zoom.`} className={CANVAS} />
    {bare ? null : <div className="model-c"><div role="group" aria-label="View" className="seg">{names(s).map(([v, n]) => <button key={v} type="button" aria-pressed={m.view === v} onClick={() => { if (v === "inside") onInside(); else { show(v); onView(v); } }}>{n}</button>)}</div><div className="model-x"><Zoom zoom={m.zoom} /></div></div>}
  </>;
}
function Solid(p: P) {
  const { s, view, bare, pinned, onFail, onView } = p, at = useRef<() => void>(() => {});
  const m = useSpecimen(s.slug, { onReady: () => at.current() }), id = useId(), first = useRef(true), ready = useReady(m.canvas, p);
  useEffect(() => { at.current = ready; });
  const { show: go } = m; useEffect(() => { if (first.current) { first.current = false; if (view === "side") return; } go(view); }, [view, go]);
  useEffect(() => { if (m.failed) onFail(); }, [m.failed, onFail]);
  return <>
    <canvas ref={m.canvas} tabIndex={0} onKeyDown={keys(m.turn, m.zoom)} role="application" aria-label={`Illustrated 3D model of ${s.name}. Drag or use the arrow keys to turn it, plus and minus to zoom.`} className={CANVAS} />
    {pinned ? m.parts.map((x, i) => <span key={x.id} ref={(el) => { m.pins.current[i] = el; }} aria-hidden="true" className="pin"><i /><b>{x.name}</b></span>) : null}
    {bare ? null : <div className="model-c"><div role="group" aria-label="View" className="seg">{names(s).map(([v, n]) => <button key={v} type="button" aria-pressed={m.view === v} onClick={() => { m.show(v); onView(v); }}>{n}</button>)}</div>
      <div className="model-x"><label htmlFor={id} className="text-sm">Cut</label><input id={id} type="range" min="0" max="1" step="0.01" value={m.cut} onChange={(e) => m.setCut(Number(e.target.value))} className="w-28 accent-[var(--acc)]" /><Zoom zoom={m.zoom} /></div></div>}
  </>;
}
