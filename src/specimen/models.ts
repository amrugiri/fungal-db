// What each species' model is made of, and the points its labels hang from.
import { AGARICUS, ERYNGII, HERICIUM, HYPHAE, PLEUROTUS, PULMONARIUS, SCHIZOPHYLLUM, SHIITAKE, SUBRUFESCENS } from "./shaders";

import { enokiBunch, enokiFragment } from "./enoki";
import { MODEL_BASIS, type ShapeReference } from "./basis";

export type V3 = [number, number, number];
export type View = { yaw: number; pitch: number; dist: number; cut: number };
export type Part = {
  id: string;
  name: string;
  at: V3;
  inside?: boolean;
  candidates?: V3[];
  axis?: V3;
  facing?: V3;
  radius?: number;
  pitch?: [number, number];
};
export type Model = {
  enoki?: import("./enoki").Enoki[];
  basis: ShapeReference[];
  fragment: string;
  uniforms: Record<string, number[]>;
  views: Record<"side" | "top" | "under" | "inside", View>;
  parts: Part[];
  target: V3;
  minAspect?: number;
  tufts?: boolean;
  mane?: { radii: V3; spine: number };
};

// The uncut views park the plane just beyond each specimen's z extent.
const BUTTON_EDGE = 0.56, OYSTER_EDGE = 0.74, MOULD_EDGE = 0.13;

const agaricus: Model = {
  basis: MODEL_BASIS["agaricus-bisporus"]!,
  fragment: AGARICUS, uniforms: { uD: [0.52, 1.04 * 23.53 / 48.60 - 0.104, 0.52 * 18.68 / 48.60, 0.585] }, target: [0, 0.069, 0],
  views: { side: { yaw: 0.5, pitch: 0.065, dist: 2.84, cut: BUTTON_EDGE }, top: { yaw: 0.5, pitch: 1.5, dist: 3.1, cut: BUTTON_EDGE }, under: { yaw: 0.5, pitch: -1.235, dist: 2.987, cut: BUTTON_EDGE }, inside: { yaw: 0.32, pitch: 0.12, dist: 2.7, cut: 0 } },
  parts: [
    { id: "cap", name: "Cap", at: [-0.245, 0.41, -0.035], pitch: [-0.6, 1.57] },
    { id: "gills", name: "Gills", at: [0.32, 0.13, -0.009], pitch: [-1.57, -0.25] },
    { id: "stem", name: "Stem", at: [0.035, -0.28, -0.016], pitch: [-1.57, 0.67] },
    { id: "ring", name: "Ring", at: [-0.173, 0.013, -0.01], pitch: [-1.29, 0.16] },
    { id: "flesh", name: "Flesh", at: [-0.08, 0.417, 0], inside: true, radius: 0.31 },
  ],
};

const almondEdge = .225, almondScale = 1.06 / (6.62 + 2.51);
const almond: Model = {
  basis: MODEL_BASIS["agaricus-subrufescens"]!,
  fragment: SUBRUFESCENS,
  uniforms: { uD: [3.56 / 2, 2.51, 1.47 / 2, 6.62].map(d => d * almondScale) },
  target: [0,0,0], minAspect: .74,
  views: {
    side: { yaw: .28, pitch: -.112, dist: 2.78, cut: almondEdge },
    top: { yaw: -.68, pitch: 1.51, dist: 1.56, cut: almondEdge },
    under: { yaw: -.31, pitch: -1.19, dist: 1.995, cut: almondEdge },
    inside: { yaw: .15, pitch: -.073, dist: 2.72, cut: .047 },
  },
  parts: [
    { id: "cap", name: "Cap", at: [-.084,.431,-.02], pitch: [-.52,1.57] },
    { id: "stem", name: "Stem", at: [-.05,-.218,-.006], pitch: [-1.57,.91] },
    { id: "veil", name: "Veil", at: [-.124,.227,.015], pitch: [-1.38,-.065],
      candidates: [[-.121,.22,.033],[-.14,.227,-.025],[.135,.217,-.019],[-.026,.223,.128]] },
    { id: "gills", name: "Gills", at: [.133,.292,0], inside: true, radius: .073 },
    { id: "flesh", name: "Flesh", at: [-.023,.079,0], inside: true, radius: .069 },
  ],
};

// Choose one fan within the published ranges. Keep the thin layer of
// flesh in proportion to the cap, including in the section view.
const splitEdge = .523;
const splitGill: Model = {
  basis: MODEL_BASIS["schizophyllum-commune"]!,
  fragment: SCHIZOPHYLLUM, tufts: true,
  uniforms: { uD: [.816 * 244 / 21000, 0, 0, 0] },
  target: [0,-.037,0], minAspect: 1.24,
  views: {
    side: { yaw: -.42, pitch: -.37, dist: 2.48, cut: splitEdge },
    top: { yaw: -2.96, pitch: 1.38, dist: 2.59, cut: splitEdge },
    under: { yaw: .153, pitch: -1.397, dist: 2.58, cut: splitEdge },
    inside: { yaw: .03, pitch: -.08, dist: 2.4, cut: -.003 },
  },
  parts: [
    { id: "base", name: "Base", at: [0,-.11,-.368] },
    { id: "hair", name: "Hairs", at: [-.28,.069,.084], pitch: [.04,1.57] },
    { id: "gills", name: "Split gills", at: [.225,-.008,.119], pitch: [-1.57,-.2] },
    { id: "plates", name: "Split gills", at: [.238,-.014,-.003], inside: true, radius: .008 },
    { id: "flesh", name: "Flesh", at: [-.18,.036,-.003], inside: true, radius: .022 },
  ],
};

function enoki(): Model {
  const bunch=enokiBunch(), edge=.41;
  const caps=bunch.map(stem => stem.top);
  return {
    basis: MODEL_BASIS["flammulina-filiformis"]!,
    fragment: enokiFragment, enoki: bunch, uniforms: {},
    target: [0,.008,0], minAspect: .797,
    views: {
      side: { yaw: .46, pitch: .147, dist: 2.98, cut: edge },
      top: { yaw: -.34, pitch: 1.51, dist: 2.04, cut: edge },
      under: { yaw: .503, pitch: -.94, dist: 2.59, cut: edge },
      inside: { yaw: -.29, pitch: -.132, dist: 2.864, cut: 0 },
    },
    parts: [
      { id: "cap", name: "Cap", at: caps[0]!, candidates: caps.filter(p=>p[1]>.39), pitch: [-.4,1.57] },
      { id: "stem", name: "Stem", at: [-.089,-.064,-.013], pitch: [-1.08,.89] },
      { id: "base", name: "Joined base", at: [.024,-.49,0], pitch: [-1.57,.7] },
      { id: "gills", name: "Gills", at: caps[0]!, candidates: caps.filter(p=>p[1]>.398 && Math.hypot(p[0],p[2])>.247), pitch: [-1.34,-.23] },
    ],
  };
}

const phoenixEdge = .539;
const phoenix: Model = {
  basis: MODEL_BASIS["pleurotus-pulmonarius"]!,
  fragment: PULMONARIUS,
  // One cap width. Only gill depth uses the wild specimen, at its original scale.
  uniforms: { uD: [10.99 / 48.99, 45.79 / 48.99, 9.30 / (2 * 48.99), 2.5 / 48.99] },
  target: [-.054,.011,0], minAspect: 1.049,
  views: {
    side: { yaw: .734, pitch: .104, dist: 2.969, cut: phoenixEdge },
    top: { yaw: -1.417, pitch: 1.184, dist: 3.189, cut: phoenixEdge },
    under: { yaw: .794, pitch: -1.305, dist: 2.858, cut: phoenixEdge },
    inside: { yaw: -.119, pitch: -.045, dist: 2.984, cut: 0 },
  },
  parts: [
    { id: "cap", name: "Cap", at: [.099,.524,-.032], pitch: [-.45,1.57] },
    { id: "gills", name: "Gill depth (wild specimen)", at: [.068,.369,.291], pitch: [-1.57,-.16] },
    { id: "stem", name: "Stem", at: [-.342,-.16,-.031], pitch: [-1.57,.537] },
    { id: "flesh", name: "Flesh", at: [-.107,.454,0], inside: true, radius: .255 },
  ],
};

const kingEdge = .24;
const kingOyster: Model = {
  basis: MODEL_BASIS["pleurotus-eryngii"]!,
  fragment: ERYNGII,
  // One stem length is one scene unit. Radii use half the two diameters.
  uniforms: { uD: [52.5 / (2 * 135.8), 6.1 / 135.8, 49.6 / (2 * 135.8), 1] },
  target: [0,0,0], minAspect: .715,
  views: {
    side: { yaw: .24, pitch: -.047, dist: 2.73, cut: kingEdge },
    top: { yaw: -2.18, pitch: 1.52, dist: 1.66, cut: kingEdge },
    under: { yaw: -.78, pitch: -.976, dist: 2.39, cut: kingEdge },
    inside: { yaw: .22, pitch: -.031, dist: 2.72, cut: .035 },
  },
  parts: [
    { id: "cap", name: "Cap", at: [-.079,.516,-.018], pitch: [-.55,1.57] },
    { id: "gills", name: "Gills", at: [.098,.428,-.013], pitch: [-1.17,.14],
      candidates: Array.from({length: 32}, (_,i): V3 => {
        const a = i*Math.PI/16;
        return [-.017+.123*Math.sin(a), .428, -.013+.123*Math.cos(a)];
      }) },
    { id: "stem", name: "Stem", at: [-.069,-.227,-.043], pitch: [-1.57,.96] },
    { id: "flesh", name: "Flesh", at: [.049,-.071,0], inside: true, radius: .132 },
  ],
};

const maneEdge = .61;
function hericium(): Model {
  // Both outside axes include the spines.
  const width = 1.1, height = width * 4.6 / 5.5, spine = width * 1.52 / 5.5;
  const radii: V3 = [width / 2 - .213, (height - spine - .069) / 2, .329];
  return {
    basis: MODEL_BASIS["hericium-erinaceus"]!,
    fragment: HERICIUM, mane: { radii, spine }, uniforms: { uBody: [...radii, .126] },
    target: [0,0,0], minAspect: 1.15,
    views: {
      side: { yaw: -.37, pitch: .108, dist: 2.55, cut: maneEdge },
      top: { yaw: .15, pitch: 1.49, dist: 2.9, cut: maneEdge },
      under: { yaw: -2.27, pitch: -1.31, dist: 2.88, cut: maneEdge },
      inside: { yaw: .188, pitch: -.062, dist: 2.53, cut: .026 },
    },
    parts: [
      { id: "body", name: "Body", at: [-.128,.264,-.035], pitch: [-.48,1.57] },
      { id: "spines", name: "Spines", at: [.292,-.21,-.078], pitch: [-1.57,.88] },
      { id: "stem", name: "Stem", at: [-.171,-.106,-.375], facing: [-.37,-.49,-.79] },
      { id: "flesh", name: "Flesh", at: [.126,.108,0], inside: true, radius: .29 },
    ],
  };
}

const shiitakeEdge = .59;
const shiitake: Model = {
  basis: MODEL_BASIS["lentinula-edodes"]!,
  fragment: SHIITAKE,
  uniforms: { uD: [.55, 1.1 * 12.08 / 38.37, .55 * 11.27 / 38.37, 1.1 * 21.19 / 38.37] },
  target: [0,-.116,0],
  views: {
    side: { yaw: .35, pitch: -.167, dist: 2.68, cut: shiitakeEdge },
    top: { yaw: .32, pitch: 1.48, dist: 3.11, cut: shiitakeEdge },
    under: { yaw: .54, pitch: -1.285, dist: 2.9, cut: shiitakeEdge },
    inside: { yaw: .11, pitch: -.169, dist: 2.62, cut: .104 },
  },
  parts: [
    { id: "cap", name: "Cap", at: [-.294,.227,-.048], pitch: [-.47,1.57] },
    { id: "gills", name: "Gills", at: [.335,.065,-.008], pitch: [-1.57,-.065] },
    { id: "stem", name: "Stem", at: [-.012,-.334,0], pitch: [-1.57,.74] },
    { id: "flesh", name: "Flesh", at: [.117,.216,0], inside: true, radius: .349 },
  ],
};

const pleurotus: Model = {
  basis: MODEL_BASIS["pleurotus-ostreatus"]!,
  fragment: PLEUROTUS, uniforms: { uD: [0.435, 0.087, 0.046, 0.435 * 9.33 / 30.48] }, target: [0.105, -0.086, 0.012],
  views: { side: { yaw: 0.405, pitch: 0.345, dist: 2.65, cut: OYSTER_EDGE }, top: { yaw: 0.15, pitch: 1.48, dist: 3.59, cut: OYSTER_EDGE }, under: { yaw: 0.56, pitch: -0.63, dist: 3.24, cut: OYSTER_EDGE }, inside: { yaw: 0.33, pitch: -0.133, dist: 2.52, cut: 0.087 } },
  parts: [
    { id: "cap", name: "Cap", at: [0.38, 0.226, 0.035], pitch: [-0.25, 1.57] },
    { id: "gills", name: "Gills", at: [0.275, 0.17, 0.04], pitch: [-1.57, 0.15] },
    { id: "stem", name: "Stem", at: [-0.22, -0.458, 0.024], pitch: [-1.57, 0.62] },
    { id: "flesh", name: "Flesh", at: [0.09, 0.244, 0.012], inside: true, radius: 0.24 },
  ],
};

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Build each specimen in its own coordinate system. Only the final uniform
// packing maps those coordinates into the camera's scene units.
function mycelium(scale: number, radius: number, wall: number, septumHalf: number, edge: number) {
  const A: number[] = [], B: number[] = [], P: number[] = [], Q: number[] = [];
  const first: number[] = [], axes: number[] = [];
  const point = (v: V3): V3 => [v[0] * scale, v[1] * scale, v[2] * scale];
  return {
    point,
    get segments() { return A.length / 4; },
    tube(a: V3, b: V3, r: number, end = r, branch = false) {
      // Negative start radius marks a branch junction for the smooth union.
      A.push(...point(a), scale * (branch ? -r : r));
      B.push(...point(b), scale * end);
    },
    septum(p: V3, axis: V3, r: number, poreRadius = 0) {
      P.push(...point(p), scale * r);
      Q.push(...unit(axis), scale * poreRadius);
    },
    chain(p: V3, axis: V3, r: number, count: number) {
      first.push(...point(p), scale * r);
      axes.push(...unit(axis), count);
    },
    render(head?: { bases: number[]; directions: number[]; sizes: number[] } | { vesicle: number[]; nuclei: number[] } | {
      flat: number; stems: number[]; loose: number[]; sac: number[]; dome: number[]; exposed: number[]; sizes: number[];
    }): Pick<Model, "uniforms" | "fragment"> {
      // Interpolate each path through its knots with a common unit tangent
      // on either side. A zero outgoing length ends the path. Branches
      // start a new curve, even if they share a knot with the parent.
      const knots: number[] = [], tangents: number[] = [];
      const continuous = (j: number) => j > 0 && j < A.length && A[j+3]! > 0 &&
        A[j] === B[j-4] && A[j+1] === B[j-3] && A[j+2] === B[j-2];
      let previous: V3 = [0,0,0], flat = 0;
      for (let j = 0; j < A.length; j += 4) {
        const chord: V3 = [B[j]!-A[j]!, B[j+1]!-A[j+1]!, B[j+2]!-A[j+2]!];
        const direction = unit(chord);
        const tangent = continuous(j) ? unit(add(previous, direction)) : direction;
        knots.push(...A.slice(j,j+4));
        tangents.push(...tangent, Math.hypot(...chord));
        if (!continuous(j+4)) {
          knots.push(...B.slice(j,j+4));
          tangents.push(...direction, 0);
        }
        previous = direction;
        if (head && "flat" in head && j/4+1 === head.flat) flat = knots.length/4;
      }
      // Transfer cross-walls from their construction chords onto the
      // same Hermite curves, perpendicular to the local direction.
      for (let i = 0; i < P.length; i += 4) {
        for (let j = 0; j < knots.length; j += 4) {
          const length = tangents[j+3]!;
          if (!length) continue;
          const components = [0,1,2];
          const e = components.map(k => knots[j+k+4]!-knots[j+k]!);
          const q = components.map(k => P[i+k]!-knots[j+k]!);
          const t = q.reduce((s,x,k) => s+x*e[k]!,0)/(length*length);
          if (t<0 || t>1 || q.some((x,k) => Math.abs(x-t*e[k]!)>1e-7)) continue;
          const axis = components.map(k => {
            const v = length*tangents[j+k]!, w = length*tangents[j+k+4]!;
            const c = 3*e[k]!-2*v-w, h = v+w-2*e[k]!;
            P[i+k] = knots[j+k]! + t*(v+t*(c+t*h));
            return v+t*(2*c+3*t*h);
          }) as V3;
          Q.splice(i,3,...unit(axis));
          break;
        }
      }
      const uniforms: Model["uniforms"] = {
        uMorph: [radius * scale, wall * scale, septumHalf * scale, edge],
        uKnot: knots, uTangent: tangents,
      };
      if (P.length) Object.assign(uniforms, { uP: P, uQ: Q });
      if (first.length) Object.assign(uniforms, { uFirst: first, uAxis: axes });
      if (head && "vesicle" in head) Object.assign(uniforms, { uVesicle: head.vesicle, uNuclei: head.nuclei });
      if (head && "bases" in head) Object.assign(uniforms, {
        uPhialide: head.bases, uDirection: head.directions, uConidium: head.sizes,
      });
      if (head && "sac" in head) Object.assign(uniforms, {
        uStems: head.stems, uLoose: head.loose, uSac: head.sac, uDome: head.dome, uExposed: head.exposed, uSizes: head.sizes,
      });
      const segments = knots.length / 4 - 1;
      // Bound consecutive tube segments together. Small networks already
      // fit in a single shader loop and need no extra bounding boxes.
      const group = head && ("vesicle" in head || "bases" in head) ? 6 : segments > 40 ? 8 : segments;
      if (segments > group) {
        const lo: number[] = [], hi: number[] = [];
        for (let start = 0; start < segments * 4; start += 4 * group) {
          for (let axis = 0; axis < 3; axis++) {
            let min = Infinity, max = -Infinity;
            for (let j = start; j < Math.min(segments * 4, start + 4 * group); j += 4) {
              const third = tangents[j+3]! / 3;
              if (!third) continue;
              // The four Bézier control points bound the entire cubic.
              const a = knots[j+axis]!, b = knots[j+axis+4]!;
              const c = a + third*tangents[j+axis]!, d = b - third*tangents[j+axis+4]!;
              const padding = Math.max(Math.abs(knots[j+3]!), knots[j+7]!) + radius * scale * .1;
              min = Math.min(min, Math.min(a,b,c,d) - padding);
              max = Math.max(max, Math.max(a,b,c,d) + padding);
            }
            lo.push(min);
            hi.push(max);
          }
          lo.push(0);
          hi.push(0);
        }
        uniforms.uLo = lo;
        uniforms.uHi = hi;
      }
      const layout = head && ("sac" in head
        ? { flat, loose: head.loose.length / 4 }
        : "bases" in head ? { phialides: head.bases.length / 4 } : { nuclei: head.nuclei.length / 4 });
      return { uniforms, fragment: HYPHAE(segments, P.length / 4, first.length / 4, group, layout) };
    },
  };
}

function fusarium(): Model {
  const r = rng(11);
  let septum: V3 = [0, 0, 0], tip: V3 = [0, 0, 0];
  const R = 0.052;
  const network = mycelium(1, R, 0.0085, 0.0055, MOULD_EDGE);
  const run = (from: V3, dir: V3, steps: number, rad: number, bend: number, first: boolean) => {
    let p = from, d = unit(dir); const nodes: { p: V3; d: V3 }[] = [];
    for (let i = 0; i < steps; i++) {
      d = unit([d[0] + (r() - 0.5) * bend, d[1] + (r() - 0.5) * bend, d[2] * 0.6 + (r() - 0.5) * bend * 0.12 - p[2] * 0.6]);
      const q = add(p, d, 0.155), last = i === steps - 1;
      network.tube(p, q, rad, last ? rad * 0.72 : rad, !first && i === 0);
      if (i % 3 === 1) {
        const m = add(p, d, 0.08);
        network.septum(m, d, rad);
        if (first && i === 4) septum = m;
      }
      nodes.push({ p: q, d }); p = q;
    }
    return { nodes, end: p };
  };
  const main = run([-0.9, -0.2, 0], [1, 0.22, 0], 11, R, 0.32, true); tip = main.end;
  const off = (i: number, up: number, side: number, n: number, k = 0.9) => { const s = main.nodes[i]!; return run(add(s.p, s.d, -0.05), [s.d[0] * 0.75, up, side], n, R * k, 0.34, false); };
  const b1 = off(2, 0.95, 0.12, 6); off(4, -0.9, 0.14, 5); off(6, 0.85, -0.14, 4); off(8, -0.8, -0.1, 3);
  const s = b1.nodes[3]; if (s) run(s.p, [-0.7, 0.45, 0.1], 3, R * 0.8, 0.3, false);
  return {
    basis: MODEL_BASIS["fusarium-venenatum"]!,
    ...network.render(), target: [0, 0.02, 0],
    views: { side: { yaw: 0.3, pitch: 0.2, dist: 3.9, cut: MOULD_EDGE }, top: { yaw: 0.2, pitch: 1.2, dist: 3.9, cut: MOULD_EDGE }, under: { yaw: 0.3, pitch: -0.9, dist: 3.9, cut: MOULD_EDGE }, inside: { yaw: 0.12, pitch: 0.08, dist: 2.5, cut: 0.0 } },
    parts: [{ id: "tip", name: "Growing tip", at: tip }, { id: "septum", name: "Septum", at: septum, inside: true, radius: R * 0.78 }, { id: "wall", name: "Cell wall", at: add(main.nodes[1]!.p, main.nodes[1]!.d, -0.054), axis: main.nodes[1]!.d, radius: R }],
  };
}

// A spore-forming laboratory specimen. Paths use micrometres internally,
// with distances along the centreline measured back from the growing apex.
function paecilomyces(): Model {
  // Laboratory form only. Spore and phialide sizes are chosen within
  // EML-DG33-1 ranges. All filament radii and paths are drawing choices.
  const scale = 1 / 87, edge = .31;
  const network = mycelium(scale, 2.25, .37, .287, edge);
  const { point, tube, septum } = network;
  function thread(path: V3[], radii: number[], partitions: number[], branch = true) {
    for (let i=1; i<path.length; i++) {
      const a = path[i-1]!, b = path[i]!, t = partitions[i-1];
      tube(a, b, radii[i-1]!, radii[i]!, branch && i === 1);
      if (t) {
        const axis = add(b,a,-1);
        septum(add(a,axis,t), axis, Math.max(radii[i-1]!,radii[i]!));
      }
    }
  }
  const left: V3 = [-33,-24,0], foot: V3 = [-8,-28,0], right: V3 = [16,-31,0];
  thread([[-54,-19,0],[-43,-23,0],left,[-18,-25,0],foot,[3,-31,0],right,[33,-29,0],[51,-23,0]],
    [1.69,2.43,2.09,2.59,2.23,1.98,2.46,2.07,1.69], [.73,.74,.63,.7,.53,.72,.69,.51], false);
  thread([left,[-40,-16,-3],[-47,-12,-7],[-51,-3,-13]], [1.92,2.07,1.83,1.69], [.59,.76]);
  thread([right,[22,-35,7],[30,-36,16],[42,-32,22]], [1.73,1.92,1.78,1.5], [.54,.78,.55]);
  thread([[33,-29,0],[39,-22,-3],[46,-18,-6]], [1.49,1.7,1.41], [.67,.51]);

  const fork: V3 = [-5,-14,0], node: V3 = [-1,-4,0], apex: V3 = [6,15,0];
  const west: V3 = [-25,-5,-5], east: V3 = [20,8,7];
  thread([foot,fork,node,[1,7,0],apex],[1.57,1.48,1.48,1.24,1.21],[]);
  thread([fork,[-15,-11,-3],west],[1.32,1.23,1.08],[]);
  thread([node,[9,3,3],east],[1.31,1.25,1.16],[]);

  const bases: number[] = [], directions: number[] = [], sizes: number[] = [];
  function phialide(base: V3, direction: V3, length: number, count: number, long: number, wide: number, bend: number) {
    const axis = unit(direction);
    bases.push(...point(base),length*scale);
    directions.push(...axis,count);
    sizes.push(wide*scale/2,long*scale,(1.32+.018*length)*scale,bend*scale);
    return add(base,axis,length+long/2);
  }
  // Keep one spray in the cutting plane, and turn its neighbours in depth.
  const first = phialide(apex,[.16,1,0],16.2,5,4.7,3.26,2.38);
  phialide(apex,[-.18,1,.42],13.7,4,5.5,3.42,-2.91);
  phialide(apex,[.53,1,-.44],14.8,4,4.5,3.19,1.09);
  phialide(apex,[1.08,1,.36],11.4,2,5.2,3.6,.72);
  phialide(west,[-.66,1,-.32],15.2,4,4.8,3.16,2.1);
  phialide(west,[-.22,1,.088],13.6,3,5.5,3.41,2.2);
  phialide(west,[-1,.74,-.04],10.9,2,4.6,3.33,-.74);
  phialide(east,[.48,1,.38],14.7,2,5.6,3.16,.5);
  phialide(east,[1,.8,-.15],12.8,4,4.7,3.52,2.7);
  phialide(east,[1,.37,.24],16,3,5.1,3.2,-1.32);
  return {
    basis: MODEL_BASIS["paecilomyces-variotii"]!,
    ...network.render({bases,directions,sizes}),
    target: [0,.091,0], minAspect: 1.22,
    views: {
      side: { yaw: -.147, pitch: .105, dist: 2.88, cut: edge },
      top: { yaw: .142, pitch: .872, dist: 2.77, cut: edge },
      under: { yaw: 2.94, pitch: -.79, dist: 2.86, cut: edge },
      inside: { yaw: -.12, pitch: .031, dist: 2.77, cut: 0 },
    },
    parts: [
      { id: "hypha", name: "Hypha", at: point([29,-29.6,0]) },
      { id: "septum", name: "Septum", at: point([-23.55,-24.63,0]) },
      { id: "stalk", name: "Spore stalk", at: point([-5,-14,0]) },
      { id: "phialide", name: "Phialide", at: point(add(west,unit([-.66,1,-.32]),5)) },
      { id: "conidia", name: "Conidia", at: point(add(first,unit([.16,1,0]),9.4)) },
    ],
  };
}

function neurospora(): Model {
  const edge = 0.23;
  const radius = 8.46 / 2, spacing = 92, branchSpacing = 143, tipLength = 250;
  const pore = 0.2 / 2, bead = 4.9 / 2;
  const scale = 1 / 210;
  const network = mycelium(scale, radius, 0.54, 0.52, edge);
  const { point, tube, septum, chain } = network;
  const tip: V3 = [178, 3, 0];
  const tipRadius = radius * 0.78;
  let p = add(tip, [-1, 0, 0], tipRadius);
  let distance = tipRadius;
  const path: { start: V3; direction: V3; distance: number }[] = [];
  const slopes = [0, -0.08, -0.17, -0.25, -0.21, -0.11, 0.01, 0.12, 0.14, 0.05, -0.08, -0.19, -0.23, -0.22, -0.13];
  for (let index = 0; index < 2 * slopes.length; index++) {
    const i = Math.floor(index / 2);
    const slope = index % 2 === 0 ? slopes[i]! : (slopes[i]! + (slopes[i+1] ?? slopes[i]!)) / 2;
    const direction = unit([-1, slope, 0]);
    path.push({ start: p, direction, distance });
    const q = add(p, direction, 16);
    tube(p, q, index === 0 ? tipRadius : radius, radius);
    p = q;
    distance += 16;
  }
  const along = (d: number) => {
    const section = path.findLast(s => s.distance <= d)!;
    return { at: add(section.start, section.direction, d - section.distance), axis: section.direction };
  };
  const forming = along(165);
  septum(forming.at, forming.axis, radius, radius * 0.62);
  for (let d = tipLength; d < distance; d += spacing) {
    const s = along(d);
    septum(s.at, s.axis, radius, pore);
  }

  // Cut the corners of an illustrative path, keeping its endpoints fixed.
  const rounded = (offsets: V3[]): V3[] => offsets.flatMap((v, i) => {
    const next = offsets[i + 1];
    const straight = v.map(x => x * (1 - (i ? 0.28 : 0) - (next ? 0.28 : 0))) as V3;
    if (!next) return [straight];
    return [straight, add(v, next).map(x => x * 0.28) as V3];
  });
  const lateral = (start: V3, offsets: V3[], r: number) => {
    let a = start;
    for (const [i, offset] of offsets.entries()) {
      const b = add(a, offset);
      tube(a, b, r, i === offsets.length - 1 ? r * 0.8 : r, i === 0);
      a = b;
    }
    return a;
  };
  const firstBranch = 79;
  const branch = along(firstBranch).at;
  const firstLeg: V3 = [16,-22,7];
  lateral(branch, [firstLeg,[22,-21,11],[39,-26,9],[32,-24,5]], 3.24);
  const back = along(firstBranch + 2 * branchSpacing).at;
  lateral(back, [[10,27,-8],[22,36,-9],[34,29,-7],[33,26,-5]], 3.4);

  // The primary aerial axis and its central chain lie in the section plane.
  const foot = along(firstBranch + branchSpacing).at;
  const fork = lateral(foot, [[7,27,0],[2,26,0]], 2.75);
  const crown = lateral(fork, [[-2,19,0],[3,18,0]], 2.1);
  const axis = unit([0.14,1,0]);
  const centre = add(crown, axis, 2);
  chain(centre, axis, bead, 9);
  const left = lateral(fork, [[-12,14,-2],[-12,8,-3]], 1.85);
  chain(left, [-0.73,0.68,-0.14], bead, 7);
  const forkRight = lateral(add(fork, [-1,11,0]), [[15,10,4]], 1.93);
  const right = lateral(forkRight, [[14,5,3]], 1.93);
  chain(right, [0.88,0.46,0.21], bead, 8);
  const upper = lateral(forkRight, [[6,16,1]], 1.72);
  chain(upper, [0.44,0.9,0.13], bead, 6);

  // A second, deeper thread crosses the field without fusing with the first.
  const second: V3 = [-255, 4, -34];
  let a = second, next = 78, travelled = 0, offshoot = second;
  const crossing: V3[] = [[76,-26,5],[73,-39,1],[65,-23,-3],[70,3,-4],[65,21,-2],[64,7,-3],[85,-15,1]];
  for (const [i, offset] of rounded(crossing).entries()) {
    if (i === 3) offshoot = a;
    const b = add(a, offset);
    tube(a, b, radius);
    const length = Math.hypot(...offset);
    if (next < travelled + length) {
      septum(add(a, unit(offset), next - travelled), offset, radius, pore);
      next += spacing;
    }
    a = b;
    travelled += length;
  }
  lateral(offshoot, [[23,5,1],[33,14,2],[29,22,2],[48,41,5],[28,13,2],[36,10,-4]], 3.36);
  return {
    basis: MODEL_BASIS["neurospora-crassa"]!,
    ...network.render(),
    target: [-0.12, 0.025, 0],
    views: {
      side: { yaw: 0.37, pitch: 0.24, dist: 3.66, cut: edge },
      top: { yaw: -0.49, pitch: 1.12, dist: 3.78, cut: edge },
      under: { yaw: 0.75, pitch: -0.84, dist: 3.86, cut: edge },
      inside: { yaw: 0.08, pitch: 0.015, dist: 2.64, cut: 0 },
    },
    parts: [
      { id: "tip", name: "Growing tip", at: point(add(tip, [-1,0,0], tipRadius)) },
      { id: "septum", name: "Septum", at: point(along(tipLength).at) },
      { id: "wall", name: "Cell wall", at: point(along(310).at), axis: along(310).axis, radius: radius * scale },
      { id: "branch", name: "Side branch", at: point(add(branch, firstLeg, 0.65)) },
      { id: "conidia", name: "Conidia", at: point(add(centre, axis, 5 * 2.08 * bead)) },
    ],
  };
}

function koji(): Model {
  const scale = 1 / 76, radius = 3.32 / 2, spacing = 30, growthUnit = 97;
  const edge = 0.78;
  const network = mycelium(scale, radius, 0.235, 0.23, edge);
  const { point, tube, septum } = network;
  const nuclei: number[] = [];

  // Sample by distance along each path. The tip extends beyond the last
  // regular compartment. Keep the nuclei inside the thin hyphal wall.
  function filament(start: V3, length: number, headings: V3[], firstSeptum: number, lateral = false) {
    let p = start;
    const step = length / headings.length;
    const segments = headings.map((v, i) => {
      const axis = unit(v), end = add(p, axis, step);
      const segment = { start: p, axis };
      tube(p, end, radius, radius, lateral && i === 0);
      p = end;
      return segment;
    });
    const along = (s: number) => {
      const i = Math.min(segments.length - 1, Math.floor(s / step));
      const { start, axis } = segments[i]!;
      return { at: add(start, axis, s - i * step), axis };
    };
    for (let s = firstSeptum; s < length - spacing; s += spacing) {
      const { at, axis } = along(s);
      septum(at, axis, radius);
    }
    for (let s = firstSeptum + 8; s < length - 3; s += spacing) {
      for (const offset of [0, 11]) {
        if (s + offset < length - 3) nuclei.push(...point(along(s + offset).at), 0.54 * scale);
      }
    }
    return along;
  }

  // Four growing tips share the observed total length per tip. The
  // curves, branch angles and proportions of the four paths are drawn.
  const main = filament([-77, -36, 0], 148, [
    [1,-.13,0], [1,-.16,0], [1,-.07,0], [1,.02,0], [1,.11,0],
    [1,.14,0], [1,.10,0], [1,.02,0], [1,-.08,0], [1,-.14,0],
    [1,-.10,0], [1,.02,0], [1,.12,0], [1,.18,0], [1,.2,0],
  ], 14);
  filament(main(113).at, 53, [[1,.02,.67],[1,.05,.91],[.77,.02,1],[.55,-.08,1],[.32,-.03,1]], 12, true);
  const rear = filament([-67, -41, 46], 137, [
    [.5,-.09,-1],[.64,-.12,-1],[.81,-.07,-1],[1,-.02,-.89],[1,.08,-.7],
    [1,.12,-.48],[1,.15,-.36],[1,.14,-.28],[1,.08,-.32],[1,.06,-.46],[1,-.04,-.62],
  ], 10);
  filament(rear(101).at, growthUnit * 4 - 148 - 53 - 137, [[.82,.05,-1],[.67,-.01,-1],[.58,-.04,-1],[.63,-.08,-1],[.84,-.06,-1]], 13, true);

  // The unmeasured spore head is drawn directly in scene coordinates.
  const vesicle: V3 = [0, 0.275, 0], headRadius = 0.18;
  // Lock two chain axes to the section in radiate(). Anchor to the
  // centre of a phialide and the fourth spore, respectively.
  const atRow = (row: number, side: number, distance: number) =>
    add(vesicle, [side * Math.sin(row * .194), Math.cos(row * .194), 0], headRadius * distance);
  const phialide = atRow(11, -1, 1.22);
  const conidium = atRow(5, 1, 1.4625 + .104 + 3 * 1.97 * .1125);
  return {
    basis: MODEL_BASIS["aspergillus-oryzae"]!,
    ...network.render({ vesicle: [...vesicle, headRadius], nuclei }),
    target: [-0.022, 0.077, 0], minAspect: 1.29,
    views: {
      side: { yaw: -0.2, pitch: 0.188, dist: 4.27, cut: edge },
      top: { yaw: 0.42, pitch: 1.32, dist: 4.42, cut: edge },
      under: { yaw: -0.38, pitch: -0.79, dist: 4.89, cut: edge },
      inside: { yaw: 0.12, pitch: 0.01, dist: 3.89, cut: 0 },
    },
    parts: [
      { id: "hypha", name: "Hypha", at: point(main(17).at) },
      { id: "septum", name: "Septum", at: point(main(104).at), inside: true, radius: radius * scale * 0.8 },
      { id: "stalk", name: "Stalk", at: [0.011, -0.215, 0], pitch: [-1.05, 0.56] },
      { id: "vesicle", name: "Vesicle", at: vesicle, inside: true, radius: headRadius * 0.97 },
      { id: "phialides", name: "Phialides", at: phialide, inside: true, radius: 0.013 },
      { id: "conidia", name: "Conidia", at: conidium },
    ],
  };
}

// A section through the runner and the taller of two stalks. Centreline
// coordinates are in micrometres. Individual sizes within ranges are drawn.
function rhizopus(): Model {
  const scale = 1 / 156, edge = .57;
  const network = mycelium(scale, 7, .76, 0, edge);
  const { point, tube } = network;
  type Node = [number, number, number, number];
  function path(nodes: Node[], branch = true) {
    for (let i = 1; i < nodes.length; i++) {
      const [x,y,z,r] = nodes[i-1]!, [a,b,c,s] = nodes[i]!;
      tube([x,y,z], [a,b,c], r, s, branch && i === 1);
    }
  }

  // Along the section plane the stolon stays open through its swollen node.
  path([[-155,-74,0,5.8],[-96,-67,0,7],
    [-49,-71,0,6],[-28,-75,0,6.4],[0,-77,0,7.5],
    [18,-75,0,6.8],[70,-64,0,6.6],[95,-63,0,7],
    [148,-71,0,5.7]], false);
  path([[-96,-67,0,4.4],[-105,-70,14,4.3],[-119,-74,31,4],[-130,-77,61,3.5]]);
  path([[70,-64,0,4.8],[79,-65,14,4.6],[89,-67,23,4.7],[113,-69,39,4.1],[129,-70,58,3.7]]);
  path([[-135,-81,34,4.1],[-108,-83,19,4.6],[-75,-84,-9,5.1],[-45,-81,-30,5.5],
    [-14,-75,-44,5.2],[22,-70,-51,4.7],[53,-69,-62,4.1],[78,-70,-78,3.6]], false);
  path([[22,-70,-51,3.8],[56,-70,-41,3.7],[81,-74,-27,3.4],[112,-78,-21,3.1]]);
  const flat = network.segments;

  const closed: V3 = [43, 86, 0], open: V3 = [-56, 21, -36];
  const dome: V3 = [43, 77, 0];
  // Cubic centreline per stalk. Base and tip include radii, followed
  // by the two horizontal control points at equal intervals in height.
  const stems = [
    4,-77,0,8.2, ...dome,6.05, 30,0, 57,0,
    -5,-77,-2,7.3, ...open,5.75, -35,-28, -56,-36,
  ].map(x => x * scale);

  // Mostly simple, unequal rhizoids, with one shorter lateral.
  path([[-6,-78,0,5.8],[-20,-89,0,5.1],[-33,-96,0,4.3],[-41,-98,0,3.8],[-50,-97,0,3.2]]);
  path([[-4,-78,3,5.1],[-13,-94,11,4.8],[-16,-102,14,4.3],[-17,-109,17,4],[-14,-118,20,3.1]]);
  path([[-13,-94,11,3.1],[-23,-100,19,2.8],[-30,-101,27,2.3]]);
  path([[1,-78,-2,5.2],[-2,-91,-11,4.6],[-10,-99,-21,3.5]]);
  path([[3,-78,0,5.8],[11,-95,0,5],[12,-108,0,4.1],[15,-116,0,3.8],[20,-121,0,3.5]]);
  path([[7,-76,2,5],[21,-85,13,4.3],[32,-88,21,3.4],[40,-92,25,3.2],[43,-97,28,3]]);
  path([[8,-77,-2,4.7],[23,-86,-11,4.1],[33,-99,-14,3.3]]);

  // Place individual, touching spores on the exposed columella. The
  // undisturbed mass only needs to be evaluated on the cutting plane.
  const sporeLength = 8.9, breadth = 6.3;
  const loose: number[] = [], random = rng(49);
  const centres: V3[] = [];
  for (let layer = 0; layer < 2; layer++) {
    const limit = layer ? 67 : 49;
    for (let i = 0; i < 700 && centres.length < limit; i++) {
      const y = random() * (layer ? .46 : 1.01) + (layer ? .54 : -.01);
      const a = random() * 2 * Math.PI, r = Math.sqrt(1-y*y);
      const extra = layer ? 7.9 : 2.5;
      const v: V3 = [(20+extra)*r*Math.cos(a),(16+extra)*y,(20+extra)*r*Math.sin(a)];
      if (v[2] > 8 && y < .24 && Math.abs(v[0]) < 11) continue;
      const c = add(open, v);
      const distance = Math.min(...centres.map(p => Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])));
      if (distance < 5.95 || (layer && distance > 6.28)) continue;
      centres.push(c);
      loose.push(...point(c), random());
    }
  }
  const spores = centres.map(point);
  return {
    basis: MODEL_BASIS["rhizopus-microsporus"]!,
    ...network.render({ flat, stems, loose, sac: [...point(closed), 37*scale], dome: [...point(dome), 21*scale],
      exposed: [...point(open), 20*scale], sizes: [18*scale,16*scale,sporeLength*scale/2,breadth*scale/2] }),
    target: [0,0,0], minAspect: 1.23,
    views: {
      side: { yaw: .135, pitch: .315, dist: 4.08, cut: edge },
      top: { yaw: -.44, pitch: 1.32, dist: 4.32, cut: edge },
      under: { yaw: .37, pitch: -.89, dist: 4.26, cut: edge },
      inside: { yaw: .085, pitch: .01, dist: 3.9, cut: 0 },
    },
    parts: [
      { id: "stolon", name: "Stolon", at: point([-116,-68.5,0]) },
      { id: "rhizoids", name: "Rhizoids", at: point([14,-110,0]), pitch: [-1.35,.61] },
      { id: "stalk", name: "Sporangiophore", at: point([38.5,0,0]), pitch: [-1.18,.77] },
      { id: "sac", name: "Sporangium", at: point([43,114,0]) },
      { id: "dome", name: "Columella", at: point(dome), inside: true, radius: 20*scale },
      { id: "spores", name: "Spores", at: spores[0]!, candidates: spores, pitch: [-1.08,1.57] },
    ],
  };
}

// Anchor points are in model space. Points inside a solid project onto its
// visible surface along the same eye ray as the shader. Cut-face labels
// follow the section plane. Wall labels track the outline of the tube.
export function pinPositions(model: Model, view: View): (Part & { shown: boolean })[] {
  const { yaw, pitch, cut } = view;
  const eye: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  return model.parts.map(part => {
    let at = part.at;
    let visible = !part.pitch || (pitch >= part.pitch[0] && pitch <= part.pitch[1]);
    if (part.facing) visible &&= part.facing[0]*eye[0]+part.facing[1]*eye[1]+part.facing[2]*eye[2]>.42;
    if (part.candidates) {
      // Prefer the nearest surviving point on a ring of similar structures.
      let nearest = -Infinity;
      for (const p of part.candidates) {
        const depth = p[0]*eye[0] + p[1]*eye[1] + p[2]*eye[2];
        if (p[2] <= cut && depth > nearest) { nearest = depth; at = p; }
      }
      visible &&= nearest > -Infinity;
    } else if (part.id === "ring" && pitch < -0.4) {
      // From below the stem base obscures the far half of the ring.
      const x = 0.025 + 0.197 * Math.sin(yaw), z = 0.005 + 0.197 * Math.cos(yaw);
      at = [x, 0.02 + 0.043 * x - 0.022 * z, z];
    } else if (part.inside) {
      visible = eye[2] > 0 && Math.abs(cut - at[2]) < (part.radius ?? 0);
      at = [at[0], at[1], cut];
    } else if (part.axis && part.radius) {
      const [x, y, z] = part.axis;
      const normal = unit([y * eye[2] - z * eye[1], z * eye[0] - x * eye[2], x * eye[1] - y * eye[0]]);
      const flank = add(at, normal, part.radius * 0.93);
      at = flank[2] > cut ? add(at, normal, -part.radius * 0.93) : flank;
    }
    return { ...part, at, shown: visible && at[2] <= cut };
  });
}

export const MODELS: Record<string, () => Model> = { "agaricus-bisporus": () => agaricus, "agaricus-subrufescens": () => almond, "lentinula-edodes": () => shiitake, "pleurotus-ostreatus": () => pleurotus, "pleurotus-pulmonarius": () => phoenix, "pleurotus-eryngii": () => kingOyster, "hericium-erinaceus": hericium, "fusarium-venenatum": fusarium, "neurospora-crassa": neurospora, "aspergillus-oryzae": koji, "rhizopus-microsporus": rhizopus, "paecilomyces-variotii": paecilomyces, "schizophyllum-commune": () => splitGill, "flammulina-filiformis": enoki };
