#!/usr/bin/env node
// Sends the verified values in data/published.json to Supabase. `npm run load` rebuilds that file first and stops if it cannot.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local"); process.exit(1); }
for (const p of JSON.parse(readFileSync(new URL("../data/published.json", import.meta.url), "utf8"))) {
  const r = await fetch(`${url}/rest/v1/rpc/replace_species`, { method: "POST", headers: { apikey: key, ...(key.startsWith("eyJ") && { authorization: `Bearer ${key}` }), "content-type": "application/json" }, body: JSON.stringify({ p }) });
  if (!r.ok) { console.error(`${p.slug}: ${r.status} ${await r.text()}`); process.exit(1); }
  console.log(`${p.slug}: ${p.sets.reduce((n, s) => n + s.rows.length, 0)} measurements, ${p.facts.length} facts, ${p.sources.length} sources`);
}

// A new version makes the next build read Supabase again instead of trusting what an earlier build kept.
const file = new URL("../data/published.json", import.meta.url), version = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 12);
writeFileSync(new URL("../src/data/version.json", import.meta.url), JSON.stringify({ version }) + "\n");

// Tell the site, so changed or withdrawn values are gone at once and not after the hourly refresh.
const site = process.env.SITE_URL ?? "http://localhost:3100", secret = process.env.REFRESH_SECRET;
const r = secret && (await fetch(`${site}/api/refresh`, { method: "POST", headers: { "x-refresh-secret": secret } }).catch(() => null));
console.log(r?.ok ? `site refreshed: ${site}` : `SITE NOT REFRESHED (${site}): it may show old values for up to an hour`);
