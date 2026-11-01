import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Species } from "./types";

const DIR = path.join(process.cwd(), "content", "species");

export async function listSpecies(): Promise<Species[]> {
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json"));
  const all = await Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(DIR, f), "utf8")) as Species));
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getSpecies(slug: string): Promise<Species | null> {
  return (await listSpecies()).find((s) => s.slug === slug) ?? null;
}

export { weakest, STATUS_LABEL, STATUS_CLASS } from "./status";
