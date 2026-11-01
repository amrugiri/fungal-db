# Fungal DB — spec

An open, explorable field guide and database for learning about fungi, in which every statement shows its source and how well it has been checked.

v2 starts from scratch. It keeps the spirit of v1, the citation-backed mycoprotein database on `main`, and none of its code or data.

## Who it is for

Two readers on one page:

- **Curious learners** (the public and students) arrive through stories, pictures and plain answers.
- **Researchers and R&D teams** arrive for numbers, comparisons and sources.

Every page leads with the story. The full evidence is one action away and is never hidden.

## Principles carried over from v1

1. **Every factual claim has a source.** A DOI, a PMID, a patent or a culture-collection catalogue page. Wikipedia and other encyclopaedias are leads, never sources.
2. **Copy numbers; never estimate them.** A value enters only when it appears in a table or a sentence of the source, with its table or page, its units and its basis (fresh or dry weight, fruiting body or mycelium, method). If there is no number, the field stays empty.
3. **One source, one basis.** Wet-weight and dry-weight figures are never mixed in one row.
4. **Mark uncertainty in the open.** Missing data is shown as missing, never as zero. Conflicting sources are both shown.
5. **Scores need a protocol.** Taste or texture scales appear only when a named panel protocol reported that scale.
6. **Images are licensed.** Only public domain or CC-licensed images, each recorded with its licence, author and source page.
7. **Not safety advice.** Edibility and regulatory status vary by species, strain and processing. The site is for learning and research.

## What is new in v2

### The claim is the unit

v1 attached citations to whole sections. v2 records each **claim** on its own:

| Field | Meaning |
|---|---|
| subject | the species (or concept) the claim is about |
| field | what it states (protein, spore-print colour, approval in the EU, …) |
| value + unit | the statement or number as copied |
| basis | fresh/dry, part, method, sample |
| sources | one or more source IDs |
| locator | table, figure or page in each source |
| quote | the exact sentence or table row it came from |
| status | `draft` → `single_source` → `peer_reviewed` → `expert_verified`; or `conflict` |
| history | who extracted it, who verified it, when |

### Content lives in files

Curated content is plain files in `content/`, one per species, reviewed through pull requests. The pull request is the verification record. The site reads these files at build time, and a database comes only if the files stop scaling.

### The curation pipeline

Each stage runs by hand first, and becomes a skill or automation once it is understood.

1. **Source.** Search OpenAlex, Crossref, PubMed, MycoBank, Index Fungorum and GBIF for a species or topic, and rank the results by how far they can be trusted.
2. **Extract.** Copy single claims, each with quote, locator, units and basis.
3. **Cite.** Resolve DOIs, check for retractions, normalise authors, remove duplicates.
4. **Verify.** A second reader who has not seen the extractor's notes finds the same claim in the source. Agreement across sources raises the status; disagreement becomes `conflict`.
5. **Review.** A mycologist signs off before `expert_verified`.

A small hand-checked set of claims (an answer key) measures each stage before it is automated.

### Product surface

- **Species pages** with a story-led opening and the claim-level evidence beside it.
- **Compare** any field across species. Each value shows its basis and status, and a missing value stays visibly empty.
- **Learn**: explainers (hyphae, life cycles, spore prints, fermentation) built only from verified claims.
- **Explore**: browse by taxonomy, by spore-print colour, by use.
- **Contribute**: experts send sources, not opinions. Nothing is published until it has been checked.

## Design

"Field journal": see `design-system/` (tokens, components, kit page) and the Claude Design project "Fungal DB — Field journal".

- Paper, ink and one moss accent. A species page's colour field is its real spore print.
- Apercu, one family. Five sizes.
- A fixed column line at 42%. Headings and text start on it, and the margin to its left holds the sources.
- Verification is a dot whose fill shows the evidence.
- Public-domain natural-history plates (Sowerby, Bulliard, Gramberg) as the image language.

## Licences

Code under MIT. Curated content under CC BY 4.0, credited to Amrutha Girivasan.

## Open questions

- Scope: all fungi, or edible and industrial fungi with a teaching layer?
- Apercu's licence covers Sapiex; confirm it covers this public project before launch.
- Where do expert reviewers come from, and how is their sign-off recorded?
