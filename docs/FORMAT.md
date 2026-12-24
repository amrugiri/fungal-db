# Research file format

Everything about one species lives in `research/<slug>/`. Field names come from `data/fields.json`.

## `species.json`
```json
{ "slug": "agaricus-bisporus", "name": "Agaricus bisporus", "kind": "macroscopic" }
```
`kind` is `macroscopic` or `microscopic`. Everything else about the species is a fact with a source.

## `sources/<source-id>.json`, one per source, written by the researcher
`source-id` is `firstauthor-year` in lowercase, plus a short word if two would clash.
```json
{
  "source": { "id": "…", "kind": "journal | review | regulatory | catalogue | product_page | taxonomy_db", "authors": "…", "year": 2020, "title": "…", "venue": "…", "doi": "…", "url": "…", "access": "full_text | abstract", "read_at": "the URL actually read", "funding": "as declared, or null" },
  "sets": [ { "id": "<source-id>/<short-name>", "kind": "composition", "material": "fruiting_body", "basis": "dry_weight", "locator": "Table 2, column 3", "record": { "strain_or_product": "…", "nitrogen_factor": "4.38" }, "rows": [ { "key": "protein", "value": 28.4, "unit": "g/100 g", "sd": 0.3, "quote": "the table row or sentence, verbatim" } ] } ],
  "facts": [ { "id": "<source-id>/<short-name>", "field": "strain", "value": "…", "record": { }, "quote": "verbatim", "locator": "p. 4" } ],
  "rejected": [ { "what": "…", "why": "…" } ]
}
```
- A row holds `value`, or `min` and `max` for a range, or `"value": null, "text": "not detected"` when the source says so. `sd` only if printed.
- Every item in the kind's `record` list is present. If the source does not say, write `"not stated"`.
- Copy numbers and units as printed. Never convert, average or fill in.

## `citations/<source-id>.json`, written by the citation-checker
```json
{ "id": "…", "resolved": true, "matches": { "title": true, "first_author": true, "year": true }, "retraction": "none | retracted | corrected | concern", "peer_reviewed": true, "checked_at": "2026-12-23", "findings": [] }
```

## `verify/<source-id>.json`, written by the verifier
```json
{ "reader": "…", "read_at": "URL", "sets": { "<set-id>": { "material": "…", "basis": "…", "record": { }, "rows": { "protein": { "value": 28.4, "unit": "g/100 g", "quote": "…" } } } }, "facts": { "<fact-id>": { "found": true, "value": "…", "quote": "…", "agrees": true } } }
```

Numbers are compared by the script. Facts are words, so after saving the blind reading the verifier opens the draft and adds `agrees` to each fact, and changes nothing else.

## `review.json`, written by the evidence-reviewer
```json
{ "rejected": { "<set-id, set-id#key or fact-id>": "why" }, "cautions": { "<set-id or fact-id>": { "note": "one plain sentence the reader must see", "ladder": false } }, "notes": [] }
```

A caution is shown beside the value. Add `"ladder": false` when an approval, product or study is real but does not show a protein food (a supplement, an enzyme, an extract).

## `images.json` and `shape.json`, written by the morphologist
`images.json`: a list of `{ "file", "role": "hero | cross_section | detail", "what", "taxon_as_named", "creator", "licence", "licence_url", "source_page", "width", "height" }`.
`scans.json`: 3D scans of real specimens, a list of `{ "file", "title", "creator", "creator_url", "published", "site", "source_page", "licence", "licence_url", "method", "taxon_as_named", "taxon_basis", "changes", "accessed", "original_sha256", "up" }`. `changes` says what we altered, because CC BY requires it. `up` points from the stem to the cap.
`shape.json`: `{ "structures": [ { "name", "description", "from": ["<set-id#key or fact-id>"], "illustrative": [ { "what": "what is not measured", "why": "what supports drawing it this way" } ] } ] }`.
