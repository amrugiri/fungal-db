"use client";
// Runs one model on a canvas: drag to turn, scroll or pinch to zoom, named views, and a cut that
// slides through. Draws only when something changes and it can be seen: small while moving, then
// sharp once still. The sharp picture is built a strip per frame and faded in, so no single frame
// carries it all and the page keeps scrolling.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { makeMane } from "./mane";
import { makeTufts } from "./tufts";
import { enokiGeometry, enokiVertex } from "./enoki";
import { MODELS, pinPositions, type View } from "./models";

export type ViewName = "side" | "top" | "under" | "inside";
const VERT = "void main(){ gl_Position=vec4(position.xy,0.,1.); }";
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const FOV = 26;
const SHARP = 2600000, MOVING = 205000, FADE = 160; // most pixels in a still picture, in a moving one, and ms to fade between them
const BLIT = `precision highp float; uniform sampler2D uFrom,uTo; uniform float uMix; uniform vec2 uSize; out vec4 frag;
void main(){ vec2 q=gl_FragCoord.xy/uSize; frag=uMix<=0.?texture(uFrom,q):uMix>=1.?texture(uTo,q):mix(texture(uFrom,q),texture(uTo,q),uMix); }`;

export function useSpecimen(slug: string, { start = "side" as ViewName, zoomOnScroll = false, onReady }: { start?: ViewName; zoomOnScroll?: boolean; onReady?: () => void } = {}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useMemo(() => MODELS[slug]!(), [slug]);
  const pins = useRef<(HTMLElement | null)[]>([]), told = useRef(onReady); // labels are moved directly: a React update per frame is what they must not cost
  useEffect(() => { told.current = onReady; });
  const [view, setView] = useState<ViewName | null>(start);
  const edge = model.views.side.cut;
  const [cut, setCutState] = useState(() => (edge - model.views[start].cut) / (2 * edge)); // 0 whole, 1 cut right through
  const [failed, setFailed] = useState(false);
  const api = useRef<{ go: (v: Partial<View>) => void; now: View }>(null);

  useEffect(() => {
    const cv = canvas.current!; let gl: THREE.WebGLRenderer;
    try { gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: "high-performance" }); } catch { setFailed(true); return; }
    gl.setClearColor(0, 0);
    const uniforms: Record<string, THREE.IUniform> = { uRes: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uInv: { value: new THREE.Matrix4() }, uCutN: { value: new THREE.Vector3(0, 0, 1) }, uCut: { value: edge }, uMoving: { value: false } };
    for (const [k, v] of Object.entries(model.uniforms)) uniforms[k] = { value: v.length === 4 ? new THREE.Vector4(...(v as [number, number, number, number])) : Array.from({ length: v.length / 4 }, (_, i) => new THREE.Vector4(...(v.slice(i * 4, i * 4 + 4) as [number, number, number, number]))) };
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: model.enoki ? enokiVertex : VERT, side: model.enoki ? THREE.DoubleSide : THREE.FrontSide, fragmentShader: model.fragment, uniforms, blending: THREE.NoBlending, depthTest: !!(model.mane || model.tufts || model.enoki) });
    const geo = model.enoki ? enokiGeometry(model.enoki) : new THREE.BufferGeometry();
    if (!model.enoki) geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; const scene = new THREE.Scene().add(mesh);
    const detail = model.tufts ? makeTufts(uniforms.uCut!) : model.mane && makeMane(model.mane, uniforms.uCut!);
    if (detail) scene.add(detail.mesh);
    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 30), aim = new THREE.Vector3(...model.target), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now: View = { ...model.views[start] }; let want: View = { ...now }, raf = 0, last = 0, still = 0, scale = 0.56, vy = 0, vp = 0, gone = false, compiled = false, seen = false, strip = MOVING, row = -1, fade = 0, first = true;

    const controls = cv.parentElement?.querySelector<HTMLElement>(".model-c");
    const deep = !!(detail || model.enoki), target = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: deep, generateMipmaps: false });
    const low = target(), high = target(), tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const blit = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: BLIT, blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms: { uFrom: { value: low.texture }, uTo: { value: high.texture }, uMix: { value: 0 }, uSize: { value: new THREE.Vector2() } } });
    const sheet = new THREE.Mesh(tri, blit); sheet.frustumCulled = false; const page = new THREE.Scene().add(sheet);
    const present = (mix: number) => { blit.uniforms.uMix!.value = mix; blit.uniforms.uSize!.value.set(cv.width, cv.height); gl.setRenderTarget(null); gl.render(page, cam); };

    /* Sets the camera and the size of what is about to be drawn. */
    const aimAt = (sharp: boolean) => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      // Frame the named views above the controls, even when the slider
      // wraps onto a second row. Bare canvases retain their full field.
      const frameHeight = controls?.offsetTop ? Math.min(h, controls.offsetTop - 12) : h;
      if (frameHeight <= 0) return false;
      // Render off the CSS pixel grid for subpixel coverage. Cap the total work
      // independently of devicePixelRatio on high-density and mobile displays.
      const full = Math.min(2, Math.sqrt(SHARP / (w * h))), W = Math.round(w * full), H = Math.round(h * full);
      if (cv.width !== W || cv.height !== H) gl.setSize(W, H, false);
      const k = sharp ? full : Math.min(scale, Math.sqrt(MOVING / (w * h))), into = sharp ? high : low, width = Math.round(w * k), height = Math.round(h * k);
      if (into.width !== width || into.height !== height) into.setSize(width, height);
      uniforms.uMoving!.value = !sharp;
      cam.setViewOffset(w, frameHeight, 0, 0, w, h);
      // The narrow enoki bunch fills a much wider frame seen from above.
      const aspect = model.minAspect ?? 1.05;
      const envelope = model.enoki ? THREE.MathUtils.lerp(aspect, 1.112, THREE.MathUtils.smoothstep(now.pitch, .93, 1.5)) : aspect;
      const fit = Math.max(1, envelope / cam.aspect);
      const d = now.dist * fit, c = Math.cos(now.pitch);
      cam.position.set(Math.sin(now.yaw) * c * d, Math.sin(now.pitch) * d, Math.cos(now.yaw) * c * d).add(aim); cam.up.set(0, 1, 0); cam.lookAt(aim); cam.updateMatrixWorld();
      uniforms.uEye!.value.copy(cam.position); uniforms.uInv!.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); uniforms.uCut!.value = now.cut; uniforms.uRes!.value.set(width, height);
      detail?.detail(sharp);
      return true;
    };
    const drawMoving = () => { if (!aimAt(false)) return; gl.setRenderTarget(low); gl.render(scene, cam); present(0); };
    /* Draws the next strip of the sharp picture. True once the picture is whole. */
    const drawStrip = () => {
      if (!aimAt(true)) return true;
      const rows = Math.max(16, Math.round(strip / high.width));
      if (row < high.height) {
        if (detail) detail.mesh.visible = false;
        high.scissorTest = true; high.scissor.set(0, row, high.width, rows); gl.setRenderTarget(high); gl.render(scene, cam); high.scissorTest = false;
        if (detail) detail.mesh.visible = true;
        row += rows; return !detail && row >= high.height;
      }
      // Spines and hairs go in one pass at the end, against the finished depth of the body.
      mesh.visible = false; gl.autoClear = false; gl.setRenderTarget(high); gl.render(scene, cam); gl.autoClear = true; mesh.visible = true;
      return true;
    };
    const place = () => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!pins.current.length) return;
      const v = new THREE.Vector3();
      pinPositions(model, now).forEach((p, i) => {
        const el = pins.current[i]; if (!el) return;
        v.set(...p.at).project(cam);
        const x = (v.x * 0.5 + 0.5) * w, y = (0.5 - v.y * 0.5) * h;
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.toggleAttribute("data-on", p.shown && Math.abs(v.z) <= 1 && x >= 4 && x <= w - 4 && y >= 11 && y <= h - 11);
        el.toggleAttribute("data-left", x > w - 100);
      });
    };
    const frame = (t: number) => {
      raf = 0; if (gone || !compiled || !seen) return;
      const gap = t - last, dt = clamp(gap / 1000, 0, 0.05), late = gap > 21 && gap < 300;
      last = t;
      const e = reduce ? 1 : 1 - Math.exp(-dt * 7);
      if (reduce) vy = vp = 0;
      if (!held.size) { want.yaw += vy * dt; want.pitch = clamp(want.pitch + vp * dt, -1.52, 1.52); const f = Math.exp(-dt * 4); vy *= f; vp *= f; if (Math.abs(vy) + Math.abs(vp) < 0.02 || reduce) vy = vp = 0; }
      let rest = 0; for (const k of ["yaw", "pitch", "dist", "cut"] as const) { const g = want[k] - now[k]; rest = Math.max(rest, Math.abs(g)); now[k] += g * (!reduce && held.size && k !== "dist" ? 1 - Math.exp(-dt * 30) : e); }
      if (rest > (reduce ? 0 : 0.0008) || vy || vp) {
        if (row < 0 && late) scale = Math.max(0.26, scale * 0.84);
        row = -1; drawMoving(); place(); raf = requestAnimationFrame(frame); return;
      }
      if (row < 0) { Object.assign(now, want); row = 0; fade = 0; drawMoving(); place(); raf = requestAnimationFrame(frame); return; }
      // Still: build the sharp picture strip by strip, in strips this machine can finish within a frame.
      if (!fade) {
        strip = clamp(strip * (late ? 0.6 : 1.12), 20000, 420000);
        if (drawStrip()) fade = t;
        raf = requestAnimationFrame(frame); return;
      }
      const mix = first || reduce ? 1 : Math.min(1, (t - fade) / FADE);
      present(mix);
      if (first) { first = false; told.current?.(); }
      if (mix < 1) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && !gone && compiled && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const redraw = () => { row = -1; wake(); };
    api.current = { now, go: (v) => { if (v.yaw !== undefined) { const turn = Math.PI * 2; v.yaw = now.yaw + ((((v.yaw - now.yaw) % turn) + turn * 1.5) % turn) - turn / 2; } want = { ...want, ...v }; vy = vp = 0; wake(); } };

    const held = new Map<number, { x: number; y: number }>(); let gap = 0, at = 0;
    const down = (e: PointerEvent) => { cv.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); vy = vp = 0; gap = 0; wake(); };
    const move = (e: PointerEvent) => {
      const h = held.get(e.pointerId); if (!h) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; h.x = e.clientX; h.y = e.clientY;
      if (held.size === 2) { const [a, b] = [...held.values()] as [{ x: number; y: number }, { x: number; y: number }], g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) want.dist = clamp(want.dist * (gap / g), 1, 5); gap = g; return; }
      const k = 0.0075 * clamp(now.dist / 3, 0.35, 1), t = performance.now(), dt = Math.max(0.008, (t - at) / 1000); at = t;
      want.yaw -= dx * k; want.pitch = clamp(want.pitch + dy * k, -1.52, 1.52); vy = 0.6 * vy - (0.4 * dx * k) / dt; vp = 0.6 * vp + (0.4 * dy * k) / dt; setView(null);
    };
    const up = (e: PointerEvent) => { held.delete(e.pointerId); gap = 0; if (performance.now() - at > 70) vy = vp = 0; vy = clamp(vy, -6, 6); vp = clamp(vp, -4, 4); wake(); };
    const wheel = (e: WheelEvent) => { if (!zoomOnScroll && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); want.dist = clamp(want.dist * Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), 1, 5); wake(); };
    const lost = (e: Event) => { e.preventDefault(); setFailed(true); };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("wheel", wheel, { passive: false }); cv.addEventListener("webglcontextlost", lost);
    const ro = new ResizeObserver(() => { clearTimeout(still); still = window.setTimeout(redraw, 20); }); ro.observe(cv);
    const io = new IntersectionObserver(([x]) => { seen = x!.isIntersecting; wake(); }); io.observe(cv);
    // Compiled for the off-screen target it will draw into, and in the background where the browser can.
    aimAt(false); gl.setRenderTarget(low); void gl.compileAsync(scene, cam).then(() => { if (!gone) { compiled = true; wake(); } });
    if (controls) ro.observe(controls);
    return () => { gone = true; cancelAnimationFrame(raf); clearTimeout(still); ro.disconnect(); io.disconnect(); cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); cv.removeEventListener("wheel", wheel); cv.removeEventListener("webglcontextlost", lost); detail?.dispose(); mat.dispose(); geo.dispose(); low.dispose(); high.dispose(); blit.dispose(); tri.dispose(); gl.dispose();
      // Browsers allow only a handful of 3D views at once, so hand this one back as soon as its canvas is gone.
      setTimeout(() => { if (!cv.isConnected) gl.forceContextLoss(); }); };
  }, [model, edge, start, zoomOnScroll]);

  // The slider runs from the near edge of the model to its far side.
  const setCut = useCallback((v: number) => {
    const fraction = clamp(v, 0, 1);
    setCutState(fraction);
    api.current?.go({ cut: edge * (1 - 2 * fraction) });
  }, [edge]);
  const show = useCallback((v: ViewName) => {
    const to = model.views[v];
    setView(v);
    setCutState((edge - to.cut) / (2 * edge));
    api.current?.go({ ...to });
  }, [model, edge]);
  const zoom = useCallback((k: number) => { const a = api.current; if (a) a.go({ dist: clamp(a.now.dist * k, 1, 5) }); }, []);
  const turn = useCallback((yaw: number, pitch: number) => { const a = api.current; if (a) { a.go({ yaw: a.now.yaw + yaw, pitch: clamp(a.now.pitch + pitch, -1.52, 1.52) }); setView(null); } }, []);
  return { canvas, parts: model.parts, pins, view, cut, failed, setCut, show, zoom, turn };
}
