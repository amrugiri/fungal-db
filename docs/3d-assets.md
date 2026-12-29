# 3D assets: what to use on species pages

Researched and tested 2026-12-23. Test files are in `public/proto-3d/`, kept on the development machine and not in git; credits are in `public/proto-3d/credits.json`.

## Recommendation

**Show a real scan of the outside, and keep our SDF model for the cut view. Do not publish AI-generated models.**

1. **Outside (side, top, underneath):** a photogrammetry scan of a real specimen. Use an openly licensed one where it exists; otherwise capture one with a phone.
2. **Inside (cut open):** our SDF model, corrected against CT where a CT exists. Show it as a separate view, not merged into the scan, or readers will think the inside belongs to that specimen.
3. **Moulds:** SDF only. No open 3D scan of *Fusarium venenatum* hyphae was found.
4. **No scan yet:** SDF only, labelled as an illustration.

Why not generated models: the photographed side looks excellent and the rest is made up. In our test the tool turned oyster caps and stems blue, left most of their undersides without gills, and was hollow when cut. That breaks SPEC rule 8 in the views the owner asked for.

## What we tested

| | Side | Top | Underneath | Cut open |
|---|---|---|---|---|
| **Our SDF** | Clean, clearly an illustration | Same | Real, separate gills | Works, solid tissue |
| **TripoSplat** (one photo) | Close to a photograph | Invented | *Agaricus*: gills are dark streaks. *Pleurotus*: mostly smooth, no gills | Hollow, dark smears |
| **Real scan** (*Agaricus*, CC BY) | Real | Real | Real gills | Nothing: surface only |

- `public/proto-3d/compare/agaricus-bisporus.jpg`: all three from the same angles
- `public/proto-3d/compare/pleurotus-ostreatus.jpg`: SDF and TripoSplat
- `public/proto-3d/compare/invented-vs-real.jpg`: TripoSplat next to other photographs of the same specimen
- `/proto-3d/viewer.html?m=pleurotus-ostreatus&v=under`: the splats, live (`v` = front, top, under, back, cut)

**Only one generator was tested.** The fal account has no balance, so nothing ran there. On Hugging Face's free demos, TRELLIS.2 and Direct3D-V3 needed more GPU time than free use allows, and Idol and TRELLIS 1 hit the daily limit. A better generator would still have to invent the sides the photo does not show.

## Real scans that already exist

| Species | Scan | Licence | Notes |
|---|---|---|---|
| *A. bisporus* | [UTCT X-ray CT](https://doi.org/10.18738/T8/ZJFSII), 656 slices, 0.058 × 0.058 × 0.063 mm | CC0 in the DOI record | A true inside. **Not downloaded:** the repository returned 403 to this Mac. [DigiMorph](http://digimorph.org/specimens/Agaricus_bisporus/) and [MorphoSource](https://www.morphosource.org/concern/media/000613443) list the same scan with non-commercial terms, so confirm CC0 with UTCT first |
| *A. bisporus* | [Portobello, extracrispi](https://sketchfab.com/3d-models/b5206d479baa4981802e71ca506c1489), 2019 | CC BY | 13,108 faces, open cap, real gills. **Best first choice** |
| *A. bisporus* | [Portobello, KSQMS](https://sketchfab.com/3d-models/eae862afbdd54c00866d741c54d8f286), 2026 | CC BY | 108,048 faces, closed cap, grown in Kennett Square |
| *A. bisporus* | [White mushroom, Jeyhun1985](https://sketchfab.com/3d-models/0a439e73ca1249178bd24f841a3cb656), 2025 | CC BY | 5.2M faces. The page does not say how it was made; ask |
| *P. ostreatus* | [Micro-CT images, Mrak et al.](https://zenodo.org/records/20699889), 2026 | CC BY 4.0 | Rendered pictures and single slices of a young fruiting body, not a volume. Good reference for the SDF |
| *Lentinula edodes* | [ffishAsia-and-floraZia](https://sketchfab.com/3d-models/ac47979963f34785bd250f31f209ac1e), 2024 | CC0 | 722,456 faces |
| *P. eryngii*, *L. edodes*, others | [Atsushi Nakajima](https://sketchfab.com/3d-models/e38dbaad09b94c569a2867d1d861976e), 2018 | CC BY | Photogrammetry from about 190 photos each |

Not usable: 3D_UTPL's oyster, portobello and enoki scans (CC BY-NC-SA) and the Vienna museum's "Agaricus ostreatus" (CC BY-NC, tagged wax). Some Sketchfab "Pleurotus" and "Agaricus" models are tagged `createdwithai`, so check every one. Smithsonian 3D returned nothing for "mushroom". The NIH 3D search could not be read.

Sketchfab downloads need a signed-in account, so these scans were viewed, not downloaded.

## Generators

None of these offers a real inside. Prices are per model on fal, read 2026-12-23.

| Tool | Output | Licence | Price | Verdict |
|---|---|---|---|---|
| [TripoSplat](https://github.com/VAST-AI-Research/TripoSplat) (2026-05-31) | Splats, up to 262,144 | MIT. Bundles FLUX.2 VAE and DINOv3 files whose parent projects have their own licences | Free demo; not on fal | Tested: rejected |
| [Idol](https://huggingface.co/speridlabs/idol) (2026-10) | Splats, up to 1,048,576 | Apache-2.0, same two encoders | Max version $0.20 | Not run |
| [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) (2025-12) | Textured mesh | MIT | $0.25 to $0.35 | Not run |
| [Tripo H3.5](https://fal.ai/models/tripo3d/h3.5/image-to-3d) (2026-12-04) | Textured mesh | Closed. Paid plans allow commercial use, per third-party guides | $0.30 to $0.75 | Not run |
| [SAM 3D Objects](https://github.com/facebookresearch/sam-3d-objects) | Splats and mesh | SAM License: commercial use not barred | $0.02 | Not run |
| [Hy 3D 3.6](https://fal.ai/models/hunyuan-3d/v3.6/image-to-3d) (2026-11-27) | Textured mesh | Closed. The open 2.1 weights and their **outputs** are unlicensed in the EU, UK and South Korea | $1.30 | Open version ruled out |
| [Rodin 2.5](https://fal.ai/models/fal-ai/hyper3d/rodin/v2.5) (2026-05-31) | Textured mesh | Closed; terms not checked | $0.40 | Not run |
| [Meshy 7.5](https://fal.ai/models/meshy/v7.5/image-to-3d) (2026-12-08) | Textured mesh | Closed. Free-plan output is CC BY, per third-party guides | $1.20 | Not run |
| [Apple FLiTo](https://huggingface.co/apple/FLiTo) (2026-12-14) and [SHARP](https://huggingface.co/apple/Sharp) (2025-12) | Splats; FLiTo also meshes | Weights are for non-commercial research only | n/a | Ruled out |

fal's [terms](https://fal.ai/legal/terms-of-service) (updated 2026-09-08) do not say who owns outputs, and defer to each model's terms.

A model made from a CC BY-SA photograph should carry CC BY-SA too.

## Showing them on the page

- **Scan (mesh):** GLB in plain three.js, which we already ship. No extra library.
- **Splat:** [Spark](https://github.com/sparkjsdev/spark) 2.4.0 (MIT) works with our three 0.188. It adds about 1 MB gzipped, and each test splat is 3.5 MB as SPZ. Cutting only hides splats; there is nothing behind them.
- **CT volume:** load a reduced copy as a 3D texture in our existing ray-marcher and it can be cut anywhere. At 256³ and 8 bits that is 17 MB before compression. Not built or tested.

## Cost for about 30 species

| Item | Cost |
|---|---|
| Existing CC0 or CC BY scan | $0 |
| Phone capture | Price of one fresh specimen. KIRI Engine's free tier exports meshes from up to 150 photos; RealityScan is free below $1M revenue (both per 2026 reviews, not vendor pages) |
| SDF interior or mould | $0 in tools |
| CT, optional | Published rates: UTCT $126 per scan hour plus $98 per processing hour (academic, 2024); UChicago $120 to $150 per hour for outsiders. Get a quote; hours per mushroom are not known |

For comparison, generating all 30 would cost at most $39, at one try each and the dearest price above ($1.30). Price is not the reason to say no.

**Capturing one:** use a fresh specimen, soft even light and a plain background. Take rings of photos at several heights, then turn it over and repeat so the gills are covered. Photograph a ruler beside it, and one cut half for the SDF interior. Record the strain or shop, date and photographer, and publish as CC BY. For *P. ostreatus*, this is the only route to a real scan we found.

## Labels

| View | Label |
|---|---|
| Scan | **Scan of a real specimen.** [Strain or source], [creator], [date], [licence]. One specimen; others vary. |
| SDF | **Illustration.** Proportions from [sources]. Not measured: [part and reason]. |
| CT | **X-ray CT of a real specimen.** Colours added by us. [facility], [date], [licence]. |

Put the label on the model and change it as the view changes. If a generated surface is ever used, tint the invented sides and write "Invented by [tool] from [photograph]" on the canvas.

## Making the SDF look more real

These come from comparing `src/specimen/shaders.ts` with the photographs. None has been run. Starting values are for looks only; any count or proportion shown as fact needs a source.

**Agaricus**
1. **Cut face:** `gills()` rotates the long gills by half a step (`.0561`) and leaves the short ones at zero, so the cut runs through a short gill and shows a floating brown patch. Rotate the short tier instead.
2. **Ring:** it sits 44% of the way down the stem and flares like a skirt. In the photographs it is just under the gills and hugs the stem. Try `uD.w*.18`, and `1.22` in place of `1.42`.
3. **Gills:** 112 is visibly too few. Count them on the scan or CT, add a third, shorter tier, and thin the blades.
4. **Cap skin:** the tan patches (`noise(p*34.)`) read as stains. Replace them with fine radial fibres, using noise stretched along the radius.
5. **Cap edge:** roll it inward and add a ragged strip of veil.

**Pleurotus**
1. **Caps:** they are dished like flowers; the photographed cluster is convex and overlapping. In `sheet()`, strengthen the `-.42*r*r` term and drop the `.16*r` rise.
2. **Rim:** reduce the waves (`.035` and `.02`) by about half and thicken the edge (`mix(.022, …)`).
3. **Cluster:** use more caps of mixed sizes. Each one costs render time, so check phones.

**Both**
1. **Surface detail:** after the hit, nudge the normal with high-frequency noise. This adds texture without slowing the march.
2. **Light:** add a weak, broad highlight for damp skin.
3. **Colour:** sample it from a named CC0 or CC BY photograph, and credit that photograph on the page.

## Not verified

- **last30days** ran on lothlorien, but Reddit, X and YouTube all failed there, so it added nothing.
- **CT contents:** nobody here has opened the volume.
- **Terms** for Tripo, Meshy and the capture apps come from third-party guides. Rodin's were not checked.
- **Encoders:** whether the FLUX.2 and DINOv3 terms affect TripoSplat or Idol output is unresolved.

## Other sources

[TripoSplat weights](https://huggingface.co/VAST-AI/TripoSplat) · [FLiTo licence](https://github.com/apple-aiml-research/ml-flito/blob/main/LICENSE_MODEL) · [Hunyuan3D 2.1 licence](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1/blob/main/LICENSE) · [CT licence record](https://api.datacite.org/dois/10.18738/T8/ZJFSII) · [UTCT rates](https://www.hou.usra.edu/meetings/lpsc2024/pdf/1199.pdf) · [UChicago rates](https://luolab.uchicago.edu/paleoct) · [Tripo and Meshy terms guide](https://oryn.dev/blog/meshy-vs-tripo) · [KIRI review](https://metacreations.com/3d/kiri-engine-review/) · [RealityScan pricing](https://www.aeolists.com/blog/realityscan-alternatives/)

## Stills

`public/models/<slug>.webp` (1,300 px high) and `<slug>-s.webp` (700 px high) hold each specimen's place until its 3D view is ready. They are the only thing the home page shows until someone reaches for a specimen. They are pictures of our own 3D view from the side, on a clear background, so **retake them whenever a model or scan changes**, and update the sizes in `STILLS` in `src/specimen/basis.ts`.

To retake one: size the window so the canvas has the third number in `STILLS` as its width divided by its height, wait until the picture is sharp, and save the canvas (create it with `preserveDrawingBuffer: true`). *Neurospora crassa* runs past the edges at that shape, so its still is taken wider, at 1.6.
