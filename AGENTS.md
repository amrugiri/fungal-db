# Fungal DB (v2)

An open field guide and database for learning about fungi; every claim shows its source and how well it has been checked.

Read `docs/SPEC.md` before changing content, the content format, or the curation process.

- Curated content: `content/species/*.json`, typed by `src/content/types.ts`. Never invent a value, source, DOI or quote; leave the field out instead.
- Design: `design-system/` is the source of truth for tokens and components (`tokens.css`, `components.css`, kit page `index.html`). The app imports it from `src/app/globals.css`. After editing the kit page, run `npm run design:previews` to regenerate the per-component previews.
- Fonts: Apercu lives in `design-system/fonts/` and is gitignored (licence pending). The app needs those files locally to build.
- Prototype code is named with `prototype`/`_prototype` and never ships to production.
