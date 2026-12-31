# Species page: one layout

Asked for by the owner on 2026-12-30: clear structure, less text, smaller taxonomy, visible references.

- **Order:** photograph and name, six key facts, contents bar, then the same sections in the same order for every species. Every worded section is one table (`src/components/table.tsx`).
- **References:** one numbered list per species (`refs` in `src/data/cite.ts`). Each value carries its number and each section lists its sources. A number opens the quote.
- **Taxonomy:** one row. Other species under a rank show on hover, tap or Enter.
- **Notes:** a note that holds for several rows is a lettered footnote; a note for one row stays in it.
- **Replaced:** the 3D model that stayed beside the text and turned with it. It left half the window empty. The model now has its own section.
- **Removed from the home page:** the example record and the list of missing data. The species table shows gaps as "No data".
- **Rewording a fact:** `check.mjs` drops it to draft. A second reader must read it again and record `reworded` in `verify/` before it is sealed.

**Open:** which design. Four are on `src/looks/` behind a switcher that never ships to production: Night (the current one), Daylight, Market, Gill. When one is chosen, move its values into `globals.css` and delete `src/looks/`, its two imports in `layout.tsx` and the unused fonts.
