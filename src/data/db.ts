// Reads the published species from Supabase. Everything there passed scripts/check.mjs.
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import pictures from "./pictures.json";
import { version } from "./version.json";
import type { Fact, Img, MSet, Row, Scan, Source, Species } from "./types";

type DbSet = Omit<MSet, "rows"> & { measurements: (Row & { position: number })[] };
type DbSpecies = Pick<Species, "slug" | "name" | "kind" | "ladder" | "shape"> & { images: Img[]; scans: Scan[]; facts: Fact[]; measurement_sets: DbSet[] };

async function read<T>(query: string): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_KEY;
  if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_KEY");
  const r = await fetch(`${url}/rest/v1/${query}`, { headers: { apikey: key, "x-data-version": version }, next: { revalidate: 3600, tags: ["species"] } });
  if (!r.ok) throw new Error(`Supabase answered ${r.status} for ${query.split("?")[0]}`);
  return r.json() as Promise<T>;
}

export const allSpecies = cache(async (): Promise<Species[]> => {
  // One request per species: Next caches nothing over 2 MB, and all of them together are larger than that.
  const [names, sources] = await Promise.all([read<{ slug: string }[]>("species?select=slug&order=name"), read<Source[]>("sources?select=*")]);
  const rows = (await Promise.all(names.map(({ slug }) => read<DbSpecies[]>(`species?slug=eq.${encodeURIComponent(slug)}&select=slug,name,kind,ladder,shape,images(*),scans(*),facts(*),measurement_sets(*,measurements(*))`)))).flat();
  if (!rows.length) {
    // Before the first load there is nothing to show. A local bundle stands in while developing, never in production.
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_DATA !== "1") throw new Error("Supabase holds no species. Run: npm run bundle && npm run load");
    return JSON.parse(await readFile(path.join(process.cwd(), "data/published.json"), "utf8")) as Species[];
  }
  const pics = pictures as Record<string, Img["pic"]>;
  return rows.map(({ measurement_sets, facts, images, ...s }) => {
    const id = (x: string) => x.slice(s.slug.length + 1); // ids are stored as "<slug>:<id>"
    // Huitlacoche is a gall that fungus and maize make together, so it is never called a whole mushroom.
    const part = (m: string) => (s.slug === "ustilago-maydis" && m === "fruiting_body" ? "gall" : m);
    const sets = measurement_sets.map(({ measurements, ...x }) => ({ ...x, material: part(x.material), id: id(x.id), rows: measurements.sort((a, b) => a.position - b.position) })), own = facts.map((f) => ({ ...f, id: id(f.id) }));
    const used = new Set([...sets, ...own].map((x) => x.source));
    return { ...s, images: images.map((i) => ({ ...i, pic: pics[i.file] })), sets, facts: own, sources: sources.filter((q) => used.has(q.id)) };
  });
});
export const oneSpecies = async (slug: string) => (await allSpecies()).find((s) => s.slug === slug) ?? null;
