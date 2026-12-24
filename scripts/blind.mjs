#!/usr/bin/env node
// Prints what the second reader must find in one source, without the first reader's answers.
//   node scripts/blind.mjs research/<slug>/sources/<source-id>.json
import { readFileSync } from "node:fs";
const DICT = JSON.parse(readFileSync(new URL("../data/fields.json", import.meta.url), "utf8"));
const d = JSON.parse(readFileSync(process.argv[2], "utf8")), s = d.source;
console.log(`SOURCE ${s.id}: ${s.authors} (${s.year}). ${s.title}. ${s.venue ?? ""}\nOPEN   ${s.read_at ?? (s.doi ? `https://doi.org/${s.doi}` : s.url)}\nSPECIES ${process.argv[2].split("/").at(-3)}\n`);
// The first reader's sample text is shown only when two sets share a locator and nothing else tells them apart.
const twin = (x) => d.sets.filter((y) => y.kind === x.kind && y.locator === x.locator).length > 1;
for (const x of d.sets ?? []) console.log(`SET ${x.id}\n  kind: ${x.kind}\n  look at: ${x.locator}\n  sample: ${twin(x) ? x.record?.strain_or_product ?? x.record?.preparation : "read it at the locator and copy the source's own words"}\n  find: ${x.rows.map((r) => r.key).join(", ")}\n  also state: material (${DICT.materials.join(" | ")}), basis (${DICT.bases.join(" | ")}), ${DICT.set_kinds[x.kind].record.filter((r) => !["material", "basis"].includes(r)).join(", ")}\n`);
for (const x of d.facts ?? []) console.log(`FACT ${x.id}\n  question: what does this source state about "${x.field}" for this species?\n  look at: ${x.locator}\n  also state: ${(DICT.facts[x.field].record ?? []).join(", ") || "nothing more"}\n`);
