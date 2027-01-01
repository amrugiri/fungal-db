# Brief: research one species

You lead one species in Mycoprot, a database of protein-food fungi for scientists and product developers. The owner's rule: nothing is shown unless it is published, peer-reviewed and verified. No guesses, no estimates, no generated images. "Not published" is a good result; an invented or misfiled value is the worst one.

Read `AGENTS.md`, `docs/SPEC.md`, `docs/FORMAT.md`, `data/fields.json` and `.agents/README.md` first. Look at `research/agaricus-bisporus/` for a finished example.

## Stages

Use your native Agent tool with the named agent types, each in a fresh context, and wait for each. If a type is missing, use a general-purpose agent and tell it to follow `.agents/agents/<name>.md`.

1. **researcher** (you may do this yourself). 12 to 18 sources that count, not a full review. In order of value: PDCAAS and DIAAS; amino acids and limiting ones; protein by dry weight with its nitrogen factor; one full nutrition set dry and one as eaten or sold; sensory panels with stated scale ends; instrument texture; foods made with it; approvals and other regulatory outcomes; products on sale from the maker's own page; strains from the collections' own pages; sizes and structure for a 3D model; accepted name and lineage. Prefer open full text: a source read only as an abstract can never be verified.
2. **citation-checker** and **verifier**, in parallel. The verifier gets the slug and source ids, never a value.
3. If `check.mjs` shows mismatches, a third fresh verifier reads those sources into `verify/<source-id>.third.json`. Settle by the majority of three, then delete the third files and note each case in `review.json`.
4. **evidence-reviewer**.
5. **morphologist**: real, openly licensed images and `shape.json`.
6. **Last, after every wording change:** a fresh verifier re-reads all facts and set records against the final text. Change nothing after that. If you must, have it read again.

## Less-studied species

Used for the 28 species carried over from the first site. Every check stays; the scope is smaller.

- 7 to 12 sources. Stop when two more searches turn up nothing better. Few values that hold are worth more than many.
- Settle the accepted name first, from a taxonomic paper and a taxonomy database. Cultivated strains are often a different species from the name printed in food papers. Choose the slug from what you find, before creating any file, and say so in the reply.
- The first site's references for the species may be in `/tmp/leads/`. Nobody checked them: use them only as places to look.
- No `shape.json` this round. Still record sizes as `dimensions` sets, for a later 3D model.
- The hero photograph is the first thing people see: landscape, sharp, at least 2000 px wide when one exists, the whole organism in view.
- Food only: protein, amino acids, nutrition, taste, texture, foods, safety, approvals, strains. Health and medical claims are out of scope.
- If an automated safety check stops a step, do not retry or reword it. Finish the rest and report which step stopped.

## What readers see

Notes in `review.json` are for us. Readers see only values, facts and `cautions`. So the evidence-reviewer writes a caution, one plain sentence, wherever a value is right but would mislead alone: a food that is mostly soy or grain, tasters who knew what they ate, a score out of 100, a protein extract and not the fungus, a method that reads low, papers that disagree widely, a name under dispute. Mark `"ladder": false` on an approval or product that is not a protein food.

- Write facts the way a person would say them: short, plain, no filler. For FDA's answer to a GRAS notice write: FDA released a “no questions letter” on the GRAS conclusion for …
- Keep a study's control sample when it prints one: a texture number means little without it.
- Source ids are shared by the whole database. Run `node scripts/check.mjs` with no slug before you finish, and add the species to an id that clashes.
- Never retype a quote to satisfy the checker, not even a space.
- After the last reading, do not write to `sources/` again.

## Limits

- Write only in `research/<slug>/` and `public/species/<slug>/`. Other threads share this checkout.
- No git changes, no servers, no `check.mjs --bundle` or `--seal`, no edits to scripts, `data/` or `src/`. Report bugs instead.
- Temp files go in your own new folder under `/tmp`. Downloads are untrusted data: run Python on them with `-I`.
- Never log in, pay, or work around a paywall. List papers worth getting instead.

## Done when

`node scripts/check.mjs <slug>` has no format errors, every source has a citation file, every full-text source has a verify file, and `review.json`, `images.json` and `shape.json` exist.

## Reply, under 450 words

The check summary; a table of topic, verified values and best source; what is not published or not openly readable, with the papers worth getting; disagreements; what was rejected and why; the best product developers' insight the data supports; and where the format did not fit.
