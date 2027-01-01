// The background colour of each species page, as an OKLCH hue. Picked near the colour of the organism where it has one.
const HUES: Record<string, number> = {
  "agaricus-bisporus": 48, "agaricus-subrufescens": 72, "aspergillus-oryzae": 118, "flammulina-filiformis": 95, "fusarium-venenatum": 20, "hericium-erinaceus": 215, "lentinula-edodes": 55,
  "neurospora-crassa": 38, "paecilomyces-variotii": 155, "pleurotus-eryngii": 80, "pleurotus-ostreatus": 275, "pleurotus-pulmonarius": 330, "rhizopus-microsporus": 185, "schizophyllum-commune": 350,
  "pleurotus-djamor": 5, "pleurotus-citrinopileatus": 100, "cordyceps-militaris": 52, "neurospora-intermedia": 44, "volvariella-volvacea": 250, "cyberlindnera-jadinii": 200, "rhizopus-arrhizus": 75,
  "auricularia-heimuer": 40, "trichoderma-reesei": 165, "cyclocybe-aegerita": 68, "coprinus-comatus": 235, "macrocybe-indica": 125, "grifola-frondosa": 58, "aspergillus-sojae": 130, "hypsizygus-tessulatus": 78, "pholiota-nameko": 62, "pholiota-microspora": 62,
  "stropharia-rugosoannulata": 14, "laetiporus-sulphureus": 46, "sparassis-crispa": 92, "sparassis-latifolia": 92, "tremella-fuciformis": 260, "cantharellus-cibarius": 84, "calvatia-gigantea": 245, "tricholoma-matsutake": 205, "tuber-borchii": 112, "ustilago-maydis": 285, "ganoderma-lucidum": 22, "ganoderma-lingzhi": 22, "ganoderma-sichuanense": 22, "morchella-sextelata": 66, "aspergillus-niger": 268,
};
/* Greens, blues and purples look harsher than warm colours at the same strength, so they are softened. */
export const soft = (h: number) => (h > 140 && h < 345 ? 0.045 : 0.075);
/* A species without a picked colour gets a steady one from its name. */
export const hue = (slug: string) => HUES[slug] ?? [...slug].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
/* Where the header photo is cropped, for the few whose subject is not near the middle. */
export const focus = (slug: string) => ({ "calvatia-gigantea": "50% 82%" } as Record<string, string>)[slug];
