// Everything verified for one species as a spreadsheet, each row with its source and quote.
import type { Species } from "./types";
import { source } from "./select";

const HEAD = ["species", "type", "measure", "value", "min", "max", "sd", "text", "unit", "material", "basis", "sample", "caution", "authors", "year", "title", "doi", "url", "peer_reviewed", "locator", "quote"];
// A cell that starts like a formula is neutralised, because spreadsheets would run it.
const cell = (v: unknown) => { const t = v == null ? "" : String(v), safe = typeof v === "string" && /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };
export function csv(s: Species): string {
  const from = (id: string) => { const x = source(s, id); return [x.authors, x.year, x.title, x.doi, x.url, ["journal", "review"].includes(x.kind) ? "yes" : "no"]; };
  const rows = [
    ...s.sets.flatMap((x) => x.rows.map((r) => [s.name, x.kind, r.key, r.value, r.min, r.max, r.sd, r.text, r.unit, x.material, x.basis, x.record.strain_or_product ?? x.record.preparation, x.record.caution, ...from(x.source), x.locator, r.quote])),
    ...s.facts.map((f) => [s.name, "fact", f.field, null, null, null, null, f.value, null, f.record?.material, null, null, f.record?.caution, ...from(f.source), f.locator, f.quote]),
  ];
  return "\ufeff" + [HEAD, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
