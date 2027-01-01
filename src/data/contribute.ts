// The contribute form: one list of sections, used by the form, the server and the admin page alike.
export type Field = { id: string; label: string; options?: string[]; hint?: string; long?: boolean; url?: boolean };
export type Part = { id: string; t: string; say: string; note?: string; fields: Field[]; many?: string };

export const PARTS: Part[] = [
  { id: "protein", t: "Protein quality", say: "Protein, PDCAAS, DIAAS, amino acids", note: "Copy numbers as printed. Keep wet weight and dry weight apart.", fields: [
    { id: "protein", label: "Protein", hint: "e.g. 24.8 g/100 g" }, { id: "basis", label: "Measured on", options: ["Dry weight", "Fresh weight", "As sold", "Not stated"] },
    { id: "nitrogen", label: "Nitrogen factor", hint: "e.g. 6.25 or 4.38" }, { id: "pdcaas", label: "PDCAAS" }, { id: "diaas", label: "DIAAS" }, { id: "limiting", label: "Limiting amino acids" },
    { id: "amino", label: "Amino acid values", long: true, hint: "Name, number and unit, one per line" }, { id: "sample", label: "Sample", hint: "e.g. freeze-dried caps, strain, table number" } ] },
  { id: "nutrition", t: "Nutrition", say: "Fat, fibre, carbohydrate, minerals", fields: [
    { id: "fat", label: "Fat" }, { id: "carbohydrate", label: "Carbohydrate" }, { id: "fibre", label: "Fibre" }, { id: "moisture", label: "Moisture" }, { id: "ash", label: "Ash" }, { id: "basis", label: "Measured on", options: ["Dry weight", "Fresh weight", "As sold", "Not stated"] }, { id: "other", label: "Vitamins, minerals and anything else", long: true }, { id: "sample", label: "Sample" } ] },
  { id: "taste", t: "Taste and texture", say: "Panel scores, aroma, instrument readings", note: "One published measurement in each block.", many: "Measurement", fields: [
    { id: "what", label: "Characteristic", options: ["Umami", "Sweet", "Bitter", "Salty", "Sour", "Earthy", "Nutty", "Meaty", "Mild", "Aroma", "Fibrous", "Chewy", "Crunchy", "Gelatinous", "Tender", "Hardness", "Other"] }, { id: "kind", label: "Evidence", options: ["Trained panel", "Consumer panel", "Instrument texture", "Taste compound", "Volatile compound", "Other"] },
    { id: "value", label: "Value and unit", hint: "e.g. 4.2 on a 0 to 9 scale" }, { id: "method", label: "Method", hint: "e.g. HPLC, GC-MS, texture analyser" }, { id: "sample", label: "Sample" }, { id: "notes", label: "Notes", hint: "Table number, strain, how it was cooked" } ] },
  { id: "foods", t: "Food use and products", say: "Products on sale, foods tested, process", fields: [
    { id: "product", label: "Company or product" }, { id: "status", label: "Status", options: ["On sale as a meat alternative", "On sale as a food or ingredient", "Traditional food", "Research only"] }, { id: "form", label: "Form eaten", options: ["Whole mushroom", "Mycoprotein or biomass", "Blended with meat or plants", "Fermented food, such as koji or tempeh", "Other"] }, { id: "link", label: "Product page", url: true },
    { id: "use", label: "How it is used in food", long: true }, { id: "process", label: "How it is produced", long: true, hint: "Submerged or solid-state fermentation, or grown as a crop" } ] },
  { id: "rules", t: "Regulation and safety", say: "Approvals, allergens, toxins", fields: [
    { id: "us", label: "United States (FDA)" }, { id: "eu", label: "European Union (EFSA)" }, { id: "else", label: "Other countries" }, { id: "safety", label: "Safety finding", long: true } ] },
  { id: "strains", t: "Strains", say: "Culture collections and suppliers", fields: [
    { id: "collection", label: "Collection or supplier", hint: "e.g. ATCC, CBS, NRRL" }, { id: "strain", label: "Strain number", hint: "e.g. ATCC 20334" }, { id: "link", label: "Catalogue page", url: true, hint: "The strain's own page" }, { id: "notes", label: "Availability" } ] },
  { id: "form", t: "Structure and range", say: "Hyphae, fruiting body, habitat", fields: [
    { id: "hyphae", label: "Hyphae", options: ["With cross-walls (septate)", "Without cross-walls (coenocytic)", "Not known"] }, { id: "wall", label: "Cell wall" }, { id: "body", label: "Fruiting body", long: true }, { id: "microscopy", label: "Microscopy", long: true }, { id: "range", label: "Native range" }, { id: "grown", label: "Where it is grown" }, { id: "habitat", label: "Habitat" }, { id: "gbif", label: "GBIF page", url: true } ] },
  { id: "photo", t: "Photograph", say: "An openly licensed picture", note: "Only pictures under CC0, CC BY, CC BY-SA or public domain can be shown, or your own if you agree to one of these.", fields: [
    { id: "link", label: "Link to the picture", url: true }, { id: "shows", label: "What it shows" }, { id: "by", label: "Photographer" }, { id: "licence", label: "Licence", options: ["CC0 or public domain", "CC BY", "CC BY-SA", "My own photograph", "Not sure"] } ] },
  { id: "fix", t: "Correction", say: "Something on the site is wrong", fields: [{ id: "where", label: "What is wrong, and where", long: true }, { id: "should", label: "What it should say", long: true }] },
];
export const SOURCE: Field[] = [
  { id: "doi", label: "DOI", hint: "e.g. 10.1016/j.foodchem.2015.07.113" }, { id: "link", label: "Link", url: true }, { id: "kind", label: "Type of source", options: ["Peer-reviewed paper", "Preprint", "Thesis or lab data", "Patent", "Regulator document", "Product specification", "Other"] }, { id: "citation", label: "Citation", long: true, hint: "Author, year, title, journal" } ];
export const FILES = { most: 4, bytes: 3_000_000, types: ["image/jpeg", "image/png", "image/webp", "application/pdf"] };
export const MANY = 12; // most repeated blocks in one submission
export const OTHER = "other";

export type Entry = { t: string; rows: [string, string][] };
export type Sent = { name: string; email: string; species: string; source: [string, string][]; entries: Entry[]; note: string };
/* Reads a submitted form into plain words, or says what is missing. */
export function readForm(f: FormData, species: Map<string, string>): Sent | string {
  const get = (k: string, max = 5000) => { const v = f.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };
  const rows = (pre: string, fs: Field[]) => fs.flatMap((x): [string, string][] => { const v = get(`${pre}.${x.id}`); return v ? [[x.label, v]] : []; });
  const name = get("name", 200), email = get("email", 200), slug = get("species", 100), named = get("species_name", 200);
  if (!name) return "Add your name."; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Add a valid email address.";
  const which = slug === OTHER ? named : species.get(slug); if (!which) return slug === OTHER ? "Name the species." : "Choose a species.";
  const entries = PARTS.flatMap((p): Entry[] => { const sets = p.many ? Array.from({ length: MANY }, (_, i) => rows(`${p.id}.${i}`, p.fields)) : [rows(p.id, p.fields)]; return sets.filter((r) => r.length).map((r, i) => ({ t: p.many ? `${p.t} ${i + 1}` : p.t, rows: r })); }), note = get("note");
  if (!entries.length && !note) return "Fill in at least one section, or write a note.";
  const source = rows("source", SOURCE), files = f.getAll("files").filter((x) => x instanceof File && x.size > 0) as File[];
  if (!source.some(([k]) => k !== "Type of source") && !files.length) return "Add a source: a DOI, a citation, a link or a file.";
  if (files.length > FILES.most) return `Attach at most ${FILES.most} files.`; if (files.some((x) => !FILES.types.includes(x.type))) return "Files must be PDF, JPG, PNG or WebP."; if (files.reduce((n, x) => n + x.size, 0) > FILES.bytes) return "Files can be 3 MB together at most. Send a link instead.";
  return { name, email, species: which, source, entries, note };
}
