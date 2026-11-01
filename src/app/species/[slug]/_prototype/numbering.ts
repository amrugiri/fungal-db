import type { Source, Species } from "@/content/types";

export type Numbered = Source & { n: number };

/** Number each source once, in the order a reader first meets it on the page. */
export function numberSources(s: Species): Map<string, Numbered> {
  const out = new Map<string, Numbered>();
  for (const sec of s.sections)
    for (const c of sec.claims)
      for (const r of c.sources) {
        const src = s.sources.find((x) => x.id === r.source);
        if (src && !out.has(src.id)) out.set(src.id, { ...src, n: out.size + 1 });
      }
  return out;
}

export function shortCite(x: Source): string {
  const first = x.authors.split(",")[0]?.trim().split(" ")[0] ?? x.authors;
  return `${first}${x.authors.includes(",") ? " et al." : ""}, ${x.year}`;
}

export function sourceLink(x: Source): { href: string; label: string } | null {
  if (x.doi) return { href: `https://doi.org/${x.doi}`, label: `doi:${x.doi}` };
  if (x.url) return { href: x.url, label: new URL(x.url).hostname.replace(/^www\./, "") };
  return null;
}

export type VariantProps = {
  s: Species;
  sources: Map<string, Numbered>;
  neighbours: { previous: Species | null; next: Species | null };
  variant: string;
};
