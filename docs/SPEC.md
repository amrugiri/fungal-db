# Mycoprot

A database of fungi that matter for protein foods, for scientists, product developers and researchers who want to build a mycoprotein or a meat analogue and need numbers they can trust.

It covers macroscopic species (mushrooms) and microscopic ones (moulds and yeasts), and puts nutrition, protein quality, taste and texture first.

## What a species page answers

In this order:

1. **What is it?** A real photograph or micrograph, the name, and one line on why it matters for protein food.
2. **How good is the protein?** Protein by dry weight, PDCAAS, DIAAS, the full amino acid profile, and the limiting amino acids.
3. **What does it taste and feel like?** Panel scores and instrument measurements, drawn on axes.
4. **What is in it?** A nutrition label.
5. **Can it be a product?** The evidence ladder, products on sale, product types it has been tested in, approvals.
6. **Where do I get it?** Strains, collection numbers and catalogue links (ATCC, NRRL, CBS, DSMZ).
7. **What does it look like inside?** A 3D model to turn, zoom, cut open, and view from the top, side and underneath.
8. **Taxonomy** sits at the side, complete but quiet.

Two or three species can be selected and compared side by side.

## Rules

1. **Published or absent.** Every value was copied from a source, with the exact quote and its table or page. Where nothing has passed checking, the page says "No verified value". Nothing is estimated, averaged or converted. If an inferred value is ever unavoidable, it is not a measurement: it needs the owner's agreement, its own label, and its reasoning printed beside it.
2. **Peer-reviewed by default.** Three kinds of fact never appear in journals, so they come from the official record and are labelled so: strain listings (the collection's own page), approvals (the regulator's own document) and products on sale (the maker's own page, with the date it was read).
3. **One set, one basis.** Numbers are stored as sets: one table, from one source, on one material and one basis. Fresh and dry values never share a set. Fruiting body, mycelium and finished ingredient are different materials.
4. **Protein carries its factor.** Crude protein is nitrogen times a factor (6.25, 4.38 and others). The factor is stored and shown, and a value without one says "factor not stated". Two protein values with different factors are not directly comparable, and Compare says so.
5. **PDCAAS and DIAAS carry their reference pattern, digestibility method and strain or product.** A score measured on an ingredient belongs to the ingredient, not to every strain of the species.
6. **Sensory scores keep their own scale.** A chart shows one study. Scores from different panels never share an axis.
7. **Suitability is a ladder, not a score.** The step is the highest one with proof:
   1. Composition: nutrition data exists.
   2. Tested: a paper made and measured a food product with it.
   3. Approved: a regulator has cleared it for food.
   4. On sale: a product can be bought.
   Each step shows its source. Steps can be skipped; the page shows which ones have proof. A step proved only by something that is not a protein food, such as a vitamin powder or an extract, is described in words as limited, with the reason.
8. **3D models are illustrations.** Their proportions come from published dimensions where they exist. Every model says it is an illustration, lists the measurements behind it, and gives a reason for each part no source measures. A part with no support is left out. If a tool generates a surface from a photograph, the page names the photograph and says which sides the tool invented. Generated images never stand in for a photograph.
9. **Images are licensed.** CC0, CC BY, CC BY-SA or public domain, with creator, licence and source page.
10. **Only verified values are public.** Drafts never reach the site.
11. **Not advice** on eating or foraging.

## How a value gets in

1. **Research.** Find the source, read the full text, copy the set.
2. **Citation check.** The source exists, matches its record, and is not retracted.
3. **Blind verification.** A second reader gets the question and the table number, not the answer, and copies the values again.
4. **Status, by script.** `scripts/check.mjs` compares the two readings. A value is `verified` only if the source resolved, is not retracted, and both readings agree. No person or agent sets this by hand.
5. **Evidence review.** A reviewer rejects values that are copied correctly but filed wrongly: wrong material, wrong strain, wrong species name, wrong basis.
6. **Load.** `scripts/load.mjs` writes the verified values to Supabase.

## Storage

Research is kept as files in `research/`, so every change can be reviewed. Supabase holds the published copy that the site reads. Anyone can read published rows. Visitors can send a contribution, which only the owner can read; nothing on the site changes until it has passed the same checks as any other value.
