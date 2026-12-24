#!/usr/bin/env node
// Runs the migration on a throwaway Postgres and checks loading, replacing and access rules.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const dir = new URL("../supabase/migrations/", import.meta.url), db = new PGlite();
await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));
const src = { id: "a-2020", kind: "journal", authors: "A", year: 2020, title: "T", retraction: "none" };
const row = (key, value) => ({ key, value, unit: "g/100 g", quote: `${key} ${value}` });
const p = { slug: "t", name: "Test fungus", kind: "macroscopic", ladder: {}, shape: null, images: [], sources: [src], facts: [{ id: "a-2020/s", source: "a-2020", field: "strain", value: "v", quote: "q", record: {} }], sets: [{ id: "a-2020/t1", source: "a-2020", kind: "composition", material: "cap", basis: "dry_weight", locator: "T1", record: {}, rows: [row("protein", 28.4), row("fat", 2.1)] }] };
const as = async (role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
const load = (x) => as("service_role", () => db.query("select public.replace_species($1)", [JSON.stringify(x)]));
const count = async (t) => (await db.query(`select count(*)::int n from public.${t}`)).rows[0].n;
await load(p); await load(p);
assert.equal(await count("measurements"), 2, "loading twice must not duplicate");
assert.equal((await as("anon", () => db.query("select value from public.measurements where key = 'protein'"))).rows[0].value, "28.4");
for (const role of ["anon", "authenticated"]) {
  await assert.rejects(as(role, () => db.query("delete from public.species")), /permission denied/);
  await assert.rejects(as(role, () => db.query("insert into public.species (slug, name, kind) values ('x', 'x', 'macroscopic')")), /permission denied/);
  await assert.rejects(as(role, () => db.query("select public.replace_species('{}')")), /permission denied/);
}
await assert.rejects(load({ ...p, sets: [{ ...p.sets[0], kind: "nonsense" }] }));
assert.equal(await count("measurements"), 2, "a failed load must change nothing");
const scan = { file: "/s.glb", title: "S", creator: "C", published: "2019-06-16", site: "Sketchfab", source_page: "https://x", licence: "CC BY 4.0", licence_url: "https://y", method: "m", taxon_as_named: "n", changes: "c", accessed: "2026-12-23", up: [0, 1, 0] };
await load({ ...p, scans: [scan] }); assert.equal(await count("scans"), 1);
await assert.rejects(load({ ...p, scans: [{ ...scan, licence: "CC BY-NC 4.0" }] }), /scans_licence/);
await assert.rejects(load({ ...p, scans: [{ ...scan, creator: "" }] }), /scans_creator/);
await assert.rejects(as("anon", () => db.query("delete from public.scans")), /permission denied/);
await load({ ...p, facts: [], sets: [] });
assert.equal(await count("sources"), 0, "sources nobody cites are removed");
const real = new URL("../data/published.json", import.meta.url);
if (existsSync(real)) for (const s of JSON.parse(readFileSync(real, "utf8"))) await load(s);
console.log("database checks pass", existsSync(real) ? `(${await count("measurements")} real measurements loaded)` : "");
