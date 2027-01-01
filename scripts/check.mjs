#!/usr/bin/env node
// Decides each value's status from the files in research/. Nothing else may.
//   node scripts/check.mjs [slug…]          report, exit 1 on format errors
//   node scripts/check.mjs --bundle [slug…] also write data/published.json (verified values only)
//   node scripts/check.mjs --seal <slug…>   remember what was verified, so a later edit needs a new reading
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const DICT = JSON.parse(readFileSync(join(ROOT, "data/fields.json"), "utf8"));
const args = process.argv.slice(2), bundle = args.includes("--bundle"), seal = args.includes("--seal");
const base = join(ROOT, "research");
const slugs = args.filter((a) => !a.startsWith("--")).length ? args.filter((a) => !a.startsWith("--")) : readdirSync(base).filter((d) => existsSync(join(base, d, "species.json")));
const load = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);
const files = (d) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".json")) : []);
const norm = (s) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[‐-―−]/g, "-").replace(/\s+/g, " ").trim();
const unit = (s) => norm(s).replace(/[\s.·()]/g, "").replace(/grams?/g, "g").replace(/-1/g, "").replace(/percent/g, "%");
const hash = (x) => createHash("sha256").update(JSON.stringify(x ?? null)).digest("hex").slice(0, 16);
const same = (a, b) => (a ?? null) === (b ?? null) || (a != null && b != null && Math.abs(Number(a) - Number(b)) < 1e-9);
// A number counts as quoted if its digits are there, whatever the decimal mark or trailing zeros.
// Printed thousands ("15 325.0", "15,325.0") and decimal commas ("28,40") are read as they stand: quotes are never retyped to fit.
const quoted = (n, q) => { const t = norm(q), want = Math.abs(Number(n)); return [t.replace(/(\d),(\d)/g, "$1.$2"), t.replace(/(\d),(?=\d{3})/g, "$1"), t.replace(/(?<![\d.])(\d{1,3})((?: \d{3})+)(?![\d])/g, (m) => m.replace(/ /g, ""))].some((x) => (x.match(/\d+(?:\.\d+)?/g) ?? []).some((y) => Number(y) === want)); };

// A bundle holds finished species only, so work in progress can neither get in nor hold it up.
if (bundle && !args.some((a) => !a.startsWith("--"))) for (let i = slugs.length - 1; i >= 0; i--) if (!existsSync(join(base, slugs[i], "seal.json"))) slugs.splice(i, 1);
let errors = 0; const out = [], works = new Map(); // source id -> DOI, across species
for (const slug of slugs) {
  const dir = join(base, slug), sp = load(join(dir, "species.json")), review = load(join(dir, "review.json")) ?? { rejected: {} };
  const err = (m) => { errors++; console.log(`ERROR ${slug}: ${m}`); };
  if (!sp) { err("no species.json"); continue; }
  const pub = { ...sp, sources: [], sets: [], facts: [], images: load(join(dir, "images.json")) ?? [], scans: load(join(dir, "scans.json")) ?? [], shape: load(join(dir, "shape.json")) };
  const sealed = load(join(dir, "seal.json")) ?? {}, stamp = {};
  const tally = { verified: 0, draft: 0, rejected: 0, mismatch: 0 }, why = [], ids = new Set();
  for (const f of files(join(dir, "sources"))) {
    const d = load(join(dir, "sources", f)), s = d.source, id = s?.id;
    if (id !== f.replace(".json", "")) err(`${f}: source.id is "${id}"`);
    const work = s.doi ? s.doi.toLowerCase() : s.url;
    if (works.has(id) && works.get(id) !== work) err(`source id ${id} means a different work in another species; rename one`); works.set(id, work);
    const cite = load(join(dir, "citations", f)), ver = load(join(dir, "verify", f));
    const sourceOk = cite?.resolved && !["retracted", "concern"].includes(cite.retraction) && s.access === "full_text";
    const sourceWhy = !cite ? "citation not checked" : !cite.resolved ? "source did not resolve" : ["retracted", "concern"].includes(cite.retraction) ? cite.retraction : s.access !== "full_text" ? "only the abstract was read" : "";
    const journal = ["journal", "review"].includes(s.kind);
    if (journal && cite && !cite.peer_reviewed) why.push(`${id}: filed as ${s.kind} but not peer-reviewed`);
    let used = false;
    const put = (key, ok, reason, item, reading) => {
      // Changed since it was verified, with no new reading: the old reading no longer vouches for it.
      const now = { item: hash(item), reading: hash(reading) }, was = sealed[key], edited = was && was.item !== now.item && was.reading === now.reading;
      if (ids.has(key)) err(`duplicate id ${key}`); ids.add(key);
      const st = review.rejected?.[key] ?? review.rejected?.[key.split("#")[0]] ? "rejected" : !sourceOk || (journal && !cite.peer_reviewed) || !ver || edited ? "draft" : ok ? "verified" : "mismatch";
      tally[st]++; if (st !== "verified") why.push(`${key}: ${st}${st === "rejected" ? ` (${review.rejected[key] ?? review.rejected[key.split("#")[0]]})` : st === "draft" ? ` (${sourceWhy || (!ver ? "not verified" : edited ? "edited since it was verified" : "not peer-reviewed")})` : ` (${reason})`}`);
      if (st === "verified") { used = true; stamp[key] = now; } else if (was) stamp[key] = was; return st === "verified";
    };
    for (const x of d.sets ?? []) {
      const k = DICT.set_kinds[x.kind];
      if (!k) { err(`${x.id}: unknown kind ${x.kind}`); continue; }
      if (!journal && s.kind !== "regulatory") err(`${x.id}: measurements need a journal or regulatory source`);
      if (!DICT.materials.includes(x.material)) err(`${x.id}: unknown material ${x.material}`);
      if (!DICT.bases.includes(x.basis)) err(`${x.id}: unknown basis ${x.basis}`);
      for (const r of k.record) if (!["material", "basis"].includes(r) && x.record?.[r] == null) err(`${x.id}: record.${r} is missing (write "not stated" if the source does not say)`);
      const v = ver?.sets?.[x.id], lead = (t) => String(t ?? "").match(/^\d+(\.\d+)?/)?.[0], fa = lead(x.record?.nitrogen_factor), fb = lead(v?.record?.nitrogen_factor), factor = !v || fa === fb || v.record?.nitrogen_factor == null, frame = v && v.material === x.material && v.basis === x.basis;
      const rows = (x.rows ?? []).filter((r) => {
        if (Array.isArray(k.keys) && !k.keys.includes(r.key)) err(`${x.id}: unknown key ${r.key}`);
        for (const n of [r.value, r.min, r.max]) if (n != null && !quoted(n, r.quote)) err(`${x.id}#${r.key}: ${n} is not in its quote`);
        if (r.value == null && r.min == null && !r.text) err(`${x.id}#${r.key}: no value`);
        const b = v?.rows?.[r.key];
        const agree = b && same(b.value, r.value) && same(b.min, r.min) && same(b.max, r.max) && (r.value != null || r.min != null || norm(b.text) === norm(r.text)) && unit(b.unit) === unit(r.unit) && (r.sd == null || b.sd == null || same(b.sd, r.sd));
        return put(`${x.id}#${r.key}`, frame && agree && (r.key !== "protein" || factor), !v ? "set not re-read" : !frame ? `second reader filed it as ${v.material}, ${v.basis}` : !b ? "second reader did not find it" : agree ? `second reader read nitrogen factor ${v.record?.nitrogen_factor}, first ${x.record?.nitrogen_factor}` : `second reader copied ${b.value ?? `${b.min}-${b.max}`} ${b.unit}, first ${r.value ?? `${r.min}-${r.max}`} ${r.unit}`, { r, material: x.material, basis: x.basis, record: x.record }, b);
      });
      if (rows.length) pub.sets.push({ ...x, source: id, rows });
    }
    for (const x of d.facts ?? []) {
      const k = DICT.facts[x.field];
      if (!k) { err(`${x.id}: unknown fact ${x.field}`); continue; }
      const kind = s.kind === "review" ? "journal" : s.kind;
      if (!k.sources.includes(kind)) err(`${x.id}: ${x.field} cannot come from a ${s.kind} source`);
      for (const r of k.record ?? []) if (x.record?.[r] == null) err(`${x.id}: record.${r} is missing`);
      if (!x.quote) err(`${x.id}: no quote`);
      const b = ver?.facts?.[x.id];
      if (put(x.id, b?.found === true && b.agrees === true, !b ? "not re-read" : !b.found ? "second reader did not find it" : "second reader read it differently", { value: x.value, quote: x.quote, record: x.record }, b)) pub.facts.push({ ...x, source: id });
    }
    if (used) pub.sources.push({ ...s, retraction: cite.retraction });
  }
  for (const st of pub.shape?.structures ?? []) for (const i of st.illustrative ?? []) if (!i.what || !i.why) err(`shape.json, ${st.name}: "illustrative" needs both what and why`);
  // Nothing is shown without a full credit: who made it, where it is, and what we may do with it.
  const OPEN = /^(CC0|CC BY(-SA)?( \d\.\d)?$|Public domain)/;
  for (const m of [...pub.images, ...pub.scans]) {
    for (const k of ["file", "creator", "licence", "licence_url", "source_page"]) if (!m[k]) err(`${m.file ?? "image"}: credit is missing ${k}`);
    if (m.licence && !OPEN.test(m.licence)) err(`${m.file}: licence "${m.licence}" is not open enough to publish`);
    if (m.file && !existsSync(join(ROOT, "public", m.file))) err(`${m.file}: file is missing`);
  }
  for (const m of pub.scans) for (const k of ["title", "published", "method", "taxon_as_named", "changes", "accessed", "up"]) if (!m[k]) err(`${m.file}: credit is missing ${k}`);
  // No evidence review means nobody judged what the values imply, so it can be neither sealed nor published.
  if (!existsSync(join(dir, "review.json")) && (seal || existsSync(join(dir, "seal.json")))) err(`${slug} has no review.json: the evidence review has not been done`);
  if (seal && !errors) writeFileSync(join(dir, "seal.json"), JSON.stringify(stamp, null, 1));
  // A reviewer's caution travels with the value. One marked "ladder": false is real but does not prove a protein food.
  const cautions = review.cautions ?? {}, all = [...pub.sets, ...pub.facts];
  for (const [k, c] of Object.entries(cautions)) { if (!ids.has(k) && ![...ids].some((i) => i.startsWith(`${k}#`))) err(`review.json caution for unknown id ${k}`); if (!c.note) err(`review.json caution for ${k} has no note`); }
  for (const x of all) if (cautions[x.id]) x.record = { ...x.record, caution: cautions[x.id].note, ...(cautions[x.id].ladder === false && { counts: "no" }) };
  const step = (t) => { const [a, b] = t.split(":"), hit = (a === "set" ? pub.sets.filter((x) => x.kind === b) : pub.facts.filter((x) => x.field === b)); return hit.some((x) => cautions[x.id]?.ladder !== false) ? true : hit.length ? "limited" : false; };
  pub.ladder = Object.fromEntries(Object.entries(DICT.ladder).map(([k, t]) => { const r = t.map(step); return [k, r.includes(true) ? true : r.includes("limited") ? "limited" : false]; }));
  // Only a finished, sealed species is ever published. Name it on the command line to preview it early.
  if (existsSync(join(dir, "seal.json")) || args.includes(slug)) out.push(pub); else if (bundle) console.log(`\n${sp.name}: not sealed, left out of the bundle`);
  console.log(`\n${sp.name}: ${tally.verified} verified, ${tally.draft} draft, ${tally.mismatch} mismatch, ${tally.rejected} rejected, from ${pub.sources.length} sources`);
  console.log(`  ladder: ${Object.entries(pub.ladder).map(([k, v]) => `${k} ${v === true ? "yes" : v || "no"}`).join(", ")}`);
  for (const w of why.slice(0, 40)) console.log(`  - ${w}`); if (why.length > 40) console.log(`  … ${why.length - 40} more`);
}
if (bundle && !errors) { writeFileSync(join(ROOT, "data/published.json"), JSON.stringify(out, null, 1)); console.log("\nwrote data/published.json"); }
if (bundle && errors) console.log("\nBUNDLE NOT WRITTEN: data/published.json is out of date.");
if (errors) { console.log(`\n${errors} format errors. Fix these first.`); process.exit(1); }
