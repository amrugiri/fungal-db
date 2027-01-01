// The background colour of each species page, as an OKLCH hue. Picked near the colour of the organism where it has one.
const HUES: Record<string, number> = {
  "agaricus-bisporus": 48, "agaricus-subrufescens": 72, "aspergillus-oryzae": 118, "flammulina-filiformis": 95, "fusarium-venenatum": 20, "hericium-erinaceus": 215, "lentinula-edodes": 55,
  "neurospora-crassa": 38, "paecilomyces-variotii": 155, "pleurotus-eryngii": 80, "pleurotus-ostreatus": 275, "pleurotus-pulmonarius": 330, "rhizopus-microsporus": 185, "schizophyllum-commune": 350,
  "pleurotus-djamor": 5, "pleurotus-citrinopileatus": 100, "cordyceps-militaris": 52, "neurospora-intermedia": 44, "volvariella-volvacea": 250, "cyberlindnera-jadinii": 200, "rhizopus-arrhizus": 75,
};
/* Greens and blues look harsher than warm colours at the same strength, so they are softened. */
export const soft = (h: number) => (h > 140 && h < 300 ? 0.045 : 0.075);
/* A species without a picked colour gets a steady one from its name. */
export const hue = (slug: string) => HUES[slug] ?? [...slug].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
