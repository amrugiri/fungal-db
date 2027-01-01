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
// Contributions: visitors can send and nothing else; the admin needs the key.
const sent = { name: "N", email: "n@x.org", species: "Test fungus", source: [["DOI", "10.1/x"]], entries: [{ t: "Nutrition", rows: [["Fat", "2"]] }], note: "" }, file = { name: "a.pdf", type: "application/pdf", data: Buffer.from("hello").toString("base64") };
const call = (role, f, ...a) => as(role, async () => Object.values((await db.query(`select public.${f}(${a.map((_, i) => `$${i + 1}`).join()})`, a)).rows[0])[0]), send = (p = sent, files = [file]) => call("anon", "contribute", JSON.stringify(p), JSON.stringify(files));
await db.query("insert into public.admin_key (hash) values (encode(sha256(convert_to('key', 'utf8')), 'hex'))");
const id = await send(); assert.ok(id);
for (const t of ["contributions", "contribution_files", "admin_key", "admin_tries"]) await assert.rejects(as("anon", () => db.query(`select * from public.${t}`)), /permission denied/);
await assert.rejects(as("anon", () => db.query("insert into public.contributions (name, email, species) values ('a', 'a@b', 'c')")), /permission denied/);
for (const a of [["admin_list", "wrong"], ["admin_delete", "wrong", id], ["admin_decide", "wrong", id, "accepted", ""], ["admin_try", "wrong", "x"]]) await assert.rejects(call("anon", ...a), /not allowed/);
await assert.rejects(call("anon", "admin_check", "key"), /permission denied/);
await assert.rejects(send({ ...sent, name: "" }), /contributions_name/); await assert.rejects(send(sent, [{ ...file, type: "text/html" }]), /contribution_files_type/); await assert.rejects(send(sent, Array(5).fill(file)), /too large/); await assert.rejects(send({ ...sent, note: "x".repeat(200001) }), /too large/);
const [got] = await call("anon", "admin_list", "key"); assert.equal(got.entries[0].rows[0][1], "2"); assert.equal(Buffer.from((await call("anon", "admin_file", "key", got.files[0].id)).data, "base64").toString(), "hello");
await call("anon", "admin_decide", "key", id, "accepted", "ok"); assert.equal((await call("anon", "admin_list", "key"))[0].status, "accepted");
for (let i = 0; i < 10; i++) assert.equal(await call("anon", "admin_try", "key", "ip"), true); assert.equal(await call("anon", "admin_try", "key", "ip"), false, "the eleventh try waits"); assert.equal(await call("anon", "admin_try", "key", "other"), true);
for (let i = 0; i < 39; i++) await send(sent, []); await assert.rejects(send(), /busy/, "floods are slowed");
await call("anon", "admin_delete", "key", id); assert.equal(await count("contribution_files"), 0, "a deleted contribution takes its files with it");
const real = new URL("../data/published.json", import.meta.url);
if (existsSync(real)) for (const s of JSON.parse(readFileSync(real, "utf8"))) await load(s);
console.log("database checks pass", existsSync(real) ? `(${await count("measurements")} real measurements loaded)` : "");
