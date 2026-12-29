"use client";
// Shows a real 3D scan: drag to turn, zoom, named views. Draws only when something changes.
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type ScanView = "side" | "top" | "under";
const VIEWS: Record<ScanView, [number, number]> = { side: [0.5, 0.12], top: [0.5, 1.45], under: [0.6, -0.95] };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/* `up` points from the stem to the cap in the file's own space, so any scan can be stood upright. */
export function useScan(file: string, up: [number, number, number], start: ScanView = "side", onReady?: () => void) {
  const canvas = useRef<HTMLCanvasElement>(null), api = useRef<{ to: (v: { yaw?: number; pitch?: number; dist?: number; by?: [number, number, number] }) => void }>(null);
  const [view, setView] = useState<ScanView | null>(start), [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [ux, uy, uz] = up, told = useRef(onReady); useEffect(() => { told.current = onReady; });
  useEffect(() => {
    const cv = canvas.current!; let gl: THREE.WebGLRenderer; try { gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { setState("failed"); return; }
    gl.setClearColor(0, 0); gl.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.05, 30), pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75;
    const key = new THREE.DirectionalLight(0xfff4e6, 1.5); key.position.set(2, 3, 2.4); scene.add(key);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, now = { yaw: VIEWS[start][0], pitch: VIEWS[start][1], dist: 3.1 }, want = { ...now }, held = new Map<number, { x: number; y: number }>();
    let raf = 0, last = 0, gone = false, seen = false, loaded = false, size = "", vy = 0, vp = 0, at = 0, gap = 0;
    const draw = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const ratio = Math.min(devicePixelRatio, 2), z = `${w} ${h} ${ratio}`; if (z !== size) { size = z; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } const d = now.dist * Math.max(1, 1.05 / cam.aspect), c = Math.cos(now.pitch); cam.position.set(Math.sin(now.yaw) * c * d, Math.sin(now.pitch) * d, Math.cos(now.yaw) * c * d); cam.lookAt(0, 0, 0); gl.render(scene, cam); };
    const frame = (t: number) => { raf = 0; if (gone || !seen) return; const dt = clamp((t - last) / 1000, 0, 0.05); last = t; if (!held.size) { want.yaw += vy * dt; want.pitch = clamp(want.pitch + vp * dt, -1.5, 1.5); const f = Math.exp(-dt * 4); vy *= f; vp *= f; if (Math.abs(vy) + Math.abs(vp) < 0.02 || reduce) vy = vp = 0; }
      const e = reduce ? 1 : 1 - Math.exp(-dt * (held.size ? 30 : 7)); let rest = 0; for (const k of ["yaw", "pitch", "dist"] as const) { const g = want[k] - now[k]; rest = Math.max(rest, Math.abs(g)); now[k] += g * e; } draw(); raf = rest > 0.0008 || vy || vp || held.size ? requestAnimationFrame(frame) : 0; };
    const wake = () => { if (!raf && !gone && seen && loaded) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new GLTFLoader().load(file, (g) => {
      if (gone) return; const o = g.scene, hold = new THREE.Group(); hold.add(o); hold.quaternion.setFromUnitVectors(new THREE.Vector3(ux, uy, uz).normalize(), new THREE.Vector3(0, 1, 0)); hold.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(hold, true), c = box.getCenter(new THREE.Vector3()), k = 1.18 / box.getSize(new THREE.Vector3()).length() * 1.32; const fit = new THREE.Group(); hold.position.sub(c); fit.add(hold); fit.scale.setScalar(k); scene.add(fit);
      void gl.compileAsync(scene, cam).then(() => { if (gone) return; loaded = true; draw(); setState("ready"); told.current?.(); wake(); });
    }, undefined, () => { if (!gone) setState("failed"); });
    api.current = { to: ({ yaw, pitch, dist, by }) => { if (yaw !== undefined) { const T = Math.PI * 2; want.yaw = now.yaw + ((((yaw - now.yaw) % T) + T * 1.5) % T) - T / 2; } if (pitch !== undefined) want.pitch = pitch; if (dist !== undefined) want.dist = dist; if (by) { want.yaw += by[0]; want.pitch = clamp(want.pitch + by[1], -1.5, 1.5); want.dist = clamp(want.dist * by[2], 1, 5); } vy = vp = 0; wake(); } };
    const down = (e: PointerEvent) => { cv.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); vy = vp = gap = 0; wake(); };
    const move = (e: PointerEvent) => { const h = held.get(e.pointerId); if (!h) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; h.x = e.clientX; h.y = e.clientY; if (held.size === 2) { const [a, b] = [...held.values()], g = Math.hypot(a!.x - b!.x, a!.y - b!.y); if (gap) want.dist = clamp(want.dist * (gap / g), 1, 5); gap = g; return; } const k = 0.0075 * clamp(now.dist / 3, 0.35, 1), t = performance.now(), dt = Math.max(0.008, (t - at) / 1000); at = t; want.yaw -= dx * k; want.pitch = clamp(want.pitch + dy * k, -1.5, 1.5); vy = 0.6 * vy - (0.4 * dx * k) / dt; vp = 0.6 * vp + (0.4 * dy * k) / dt; setView(null); };
    const lift = (e: PointerEvent) => { held.delete(e.pointerId); gap = 0; if (performance.now() - at > 70) vy = vp = 0; vy = clamp(vy, -6, 6); vp = clamp(vp, -4, 4); wake(); };
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); want.dist = clamp(want.dist * Math.exp(e.deltaY * 0.01), 1, 5); wake(); };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift); cv.addEventListener("wheel", wheel, { passive: false });
    const ro = new ResizeObserver(wake); ro.observe(cv);
    const io = new IntersectionObserver(([x]) => { seen = x!.isIntersecting; wake(); }); io.observe(cv);
    return () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", lift); cv.removeEventListener("pointercancel", lift); cv.removeEventListener("wheel", wheel); scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const t = m.material as THREE.MeshStandardMaterial; for (const x of [t.map, t.normalMap, t.roughnessMap, t.aoMap]) x?.dispose(); t.dispose(); } }); pm.dispose(); gl.dispose(); setTimeout(() => { if (!cv.isConnected) gl.forceContextLoss(); }); };
  }, [file, ux, uy, uz, start]);
  const show = useCallback((v: ScanView) => { setView(v); api.current?.to({ yaw: VIEWS[v][0], pitch: VIEWS[v][1] }); }, []);
  const zoom = useCallback((k: number) => api.current?.to({ by: [0, 0, k] }), []);
  const turn = useCallback((a: number, b: number) => { api.current?.to({ by: [a, b, 1] }); setView(null); }, []);
  return { canvas, view, state, show, zoom, turn };
}
