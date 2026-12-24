// Full references and credits, built from the stored records. Nothing is filled in: a missing field is left out.
import type { Img, Scan, Source, Species } from "./types";

const dot = (t: string) => (/[.?!]$/.test(t) ? t : `${t}.`);
export const reference = (s: Source) => [dot(s.authors), `(${s.year}).`, dot(s.title), s.venue ? dot(s.venue) : ""].filter(Boolean).join(" ");
export const address = (s: Source) => (s.doi ? `https://doi.org/${s.doi}` : s.url ?? "");
export const creditScan = (s: Scan) => `"${s.title}" by ${s.creator}, ${s.site}, ${s.published}. Licensed under ${s.licence} (${s.licence_url}). ${s.source_page} Changes: ${s.changes}`;
export const creditImage = (i: Img) => `${i.creator}. ${i.licence}${i.licence_url ? ` (${i.licence_url})` : ""}. ${i.source_page}`;

const tex = (t: string) => t.replace(/([&%$#_{}])/g, "\\$1");
const TYPE: Record<string, string> = { journal: "article", review: "article" };
export const bibtex = (s: Species) => [...s.sources].sort((a, b) => a.id.localeCompare(b.id)).map((x) => `@${TYPE[x.kind] ?? "misc"}{${x.id},\n${([["author", !TYPE[x.kind] ? `{${x.authors}}` : x.authors.split(/,\s*/).join(" and ").replace(/ et al\.?$/, " and others")], ["title", `{${x.title}}`], [TYPE[x.kind] ? "journal" : "howpublished", x.venue], ["year", String(x.year)], ["doi", x.doi], ["url", x.url]] as [string, string | null | undefined][]).filter(([, v]) => v).map(([k, v]) => `  ${k} = {${k === "url" || k === "doi" ? v : tex(v!).replace(/\\([{}])/g, "$1")}}`).join(",\n")}\n}`).join("\n\n")
  + (s.scans ?? []).map((x) => `\n\n@misc{scan-${s.slug},\n  author = {{${tex(x.creator)}}},\n  title = {{${tex(x.title)}}},\n  howpublished = {3D scan, ${x.site}},\n  year = {${x.published.slice(0, 4)}},\n  url = {${x.source_page}},\n  note = {${x.licence}. ${tex(x.changes)}}\n}`).join("") + "\n";
