#!/usr/bin/env node
// Makes every size of every published picture ahead of time, so no visitor waits for one to be resized.
// Reads data/published.json, writes public/img/ and src/data/pictures.json. Only new pictures are made.
// A picture never changes under the same name: give a changed one a new file name.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import sharp from "sharp";
process.chdir(new URL("..", import.meta.url).pathname);
const SMALL = [240, 800], HERO = [828, 1280, 1920, 2560, 3200], MAP = "src/data/pictures.json";
const old = existsSync(MAP) ? JSON.parse(readFileSync(MAP, "utf8")) : {}, map = {}, keep = new Set(); let made = 0;
for (const s of JSON.parse(readFileSync("data/published.json", "utf8"))) for (const i of s.images) {
  const from = `public${i.file}`, base = i.file.replace(/^\/species/, "/img").replace(/\.\w+$/, ""), hero = i.role === "hero";
  const { width, height } = await sharp(from).metadata(), all = [...SMALL, ...(hero ? HERO.filter((n) => width > height || n < 3200) : [])], sizes = all.filter((w) => w < width); if (sizes.length < all.length) sizes.push(Math.min(width, all.at(-1)));
  const w = [...new Set(sizes)].sort((a, b) => a - b);
  for (const n of w) { const out = `public${base}-${n}.webp`; keep.add(out); if (existsSync(out)) continue; mkdirSync(dirname(out), { recursive: true }); await sharp(from).resize({ width: n }).webp({ quality: n >= 1920 ? 68 : 76, effort: 6 }).toFile(out); made++; }
  map[i.file] = { w, ...(hero ? { blur: old[i.file]?.blur ?? `data:image/webp;base64,${(await sharp(from).resize({ width: 28 }).blur(0.6).webp({ quality: 45 }).toBuffer()).toString("base64")}` } : {}) };
}
for (const d of existsSync("public/img") ? readdirSync("public/img") : []) for (const f of readdirSync(`public/img/${d}`)) if (!keep.has(`public/img/${d}/${f}`)) rmSync(`public/img/${d}/${f}`);
writeFileSync(MAP, JSON.stringify(map, null, 1) + "\n"); console.log(`${Object.keys(map).length} pictures, ${made} new files`);
