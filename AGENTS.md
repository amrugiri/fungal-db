# Mycoprot

A database of protein-food fungi for scientists and product developers. Every value is published, copied exactly and checked twice.

- Read `docs/SPEC.md` before anything. `docs/FORMAT.md` is the research file format; `data/fields.json` is what we record.
- Never invent, estimate, convert or average a value. If nothing passed checking, the page says "No verified value".
- `node scripts/check.mjs` decides what is verified. Never set a status by hand, and never edit a `verify/` file to make it agree.
- Research runs through the agents in `.agents/README.md`.
- Supabase holds the published copy only. Keys stay in `.env.local`, never in the repo.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
- Design is Market with Gill's serif: see `docs/decisions/2027-01-01-market.md`. The site reads Supabase through `src/data/db.ts`; until the first load, development falls back to `data/published.json` (`npm run bundle`).
- Visitors can send data at `/contribute`; the owner reviews it at `/admin`. Accepting does not publish: an accepted value goes through research and verification like any other.
