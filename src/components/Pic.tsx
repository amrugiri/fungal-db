"use client";
// A published picture. Every size is made ahead of time by scripts/pictures.mjs, so nothing is resized while someone waits.
import type { Img } from "@/data/types";

const at = (file: string, w: number) => `${file.replace(/^\/species/, "/img").replace(/\.\w+$/, "")}-${w}.webp`;
const set = (i: Img) => i.pic?.w.map((w) => `${at(i.file, w)} ${w}w`).join(", ");
export const FILLS = 2000; // narrowest original, in pixels, that still looks sharp across a whole window
export const heroSizes = (i: Img) => (i.width >= FILLS ? "100vw" : `(min-width: 1024px) min(48vw, ${Math.round(i.width / 1.5)}px), 100vw`);

export function Pic({ i, alt = i.what, sizes, eager = false, className }: { i: Img; alt?: string; sizes: string; eager?: boolean; className?: string }) {
  return <img src={i.pic ? at(i.file, i.pic.w[Math.min(1, i.pic.w.length - 1)]!) : i.file} srcSet={set(i)} sizes={sizes} alt={alt} width={i.width} height={i.height} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={className} style={eager && i.pic?.blur ? { backgroundImage: `url(${i.pic.blur})`, backgroundSize: "cover" } : undefined} />;
}

/* Starts a header photo as soon as someone points at its species, so it is there when the page opens. */
const warmed = new Set<string>();
export function warm(i?: Pick<Img, "file" | "width" | "pic">) {
  if (!i?.pic || warmed.has(i.file)) return; warmed.add(i.file);
  const x = new Image(); x.sizes = heroSizes(i as Img); x.srcset = set(i as Img)!; void x.decode?.().catch(() => {});
}
