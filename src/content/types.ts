// The content format for a species file in content/species/*.json.
// See docs/SPEC.md, "The claim is the unit".

export type Status = "draft" | "single_source" | "peer_reviewed" | "expert_verified" | "conflict";

export type Source = {
  id: string; // stable key used by claims, e.g. "odonnell-1998"
  type: "journal" | "review" | "book" | "patent" | "catalog" | "website";
  authors: string; // as printed, e.g. "O'Donnell K, Cigelnik E, Casper HH"
  year: number;
  title: string;
  venue?: string;
  doi?: string;
  url?: string;
};

export type SourceRef = {
  source: string; // Source.id
  locator?: string; // "Table 1", "p. 423"
  quote?: string; // exact text; leave out rather than paraphrase
};

export type Claim = {
  id: string;
  label: string; // "Protein", "Spore print", "Family"
  value: string; // as stated, with units
  basis?: string; // fresh/dry, part, method, sample
  sources: SourceRef[]; // empty = awaiting a source
  status: Status;
};

export type Section = {
  id: string;
  title: string; // "What it is"
  question: string; // the learner's question this section answers
  lead: string; // one plain sentence that restates claims below; adds nothing new
  claims: Claim[];
};

export type Plate = {
  src: string; // under /public
  alt: string;
  credit: string; // "James Sowerby, Coloured Figures of English Fungi, t. 189. Public domain, via Wikimedia Commons"
  sourceUrl: string;
};

export type Species = {
  slug: string;
  name: string; // binomial
  commonNames: string[];
  lineage: { rank: string; name: string }[];
  spore: { colour: "white" | "cream" | "pink" | "ochre" | "rust" | "green" | "purple" | "black"; label: string } | null;
  plate: Plate | null;
  sample?: string; // set while the file holds sample content that has not been through the pipeline
  sections: Section[];
  sources: Source[];
};
