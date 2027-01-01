// The parts of the home page that never change. Rendered on the server; they send no code.
import Link from "next/link";

/* What a species page holds, in six lines. */
const IN = (models: number): [string, string, number][] => [
  ["Protein quality", "PDCAAS, DIAAS, amino acids and the limiting ones.", 48],
  ["Taste and texture", "Panel scores, flavours and instrument readings.", 350],
  ["Products and process", "What is on sale, how it is grown, and the foods it was tested in.", 100],
  ["Safety and sourcing", "Known risks, regulator decisions, and which collections supply the strain.", 155],
  ["3D models", `Turn ${models} of the species around and cut them open.`, 215],
  ["References", "Every number opens the sentence it came from, with a link to the paper.", 285],
];
export const Inside = ({ models }: { models: number }) => <section aria-label="What you will find" className="side"><ul className="in">{IN(models).map(([t, d, h]) => <li key={t} style={{ "--i": h } as React.CSSProperties}><h2>{t}</h2><p>{d}</p></li>)}</ul></section>;
export const Ask = () => (
  <section id="contribute" className="sec">
    <div className="sec-h"><h2>Contribute</h2></div>
    <div className="sec-b"><div><p className="max-w-[60ch] text-lg">Know a paper, product, strain or measurement that is missing here? Send it with its source. Amrutha Girivasan reviews every submission before anything is added.</p><p className="mt-5"><Link className="go-on" href="/contribute">Contribute data</Link></p></div></div>
  </section>
);

export function Methods({ values, sources }: { values: number; sources: number }) {
  return (
    <section id="methods" className="sec">
      <div className="sec-h"><h2>Methods</h2></div>
      <div className="sec-b"><dl className="how">
        <div><dt>{values.toLocaleString("en")} values</dt><dd>Copied from papers, regulator documents, culture collections and product pages, each with its unit, sample and source sentence.</dd></div>
        <div><dt>{sources} sources</dt><dd>Each checked for retraction. Protein, amino acid and other measurements come only from papers and regulator documents.</dd></div>
        <div><dt>2 readings</dt><dd>A second reader copies every value again without seeing the first. A script compares the two.</dd></div>
        <div><dt>0 estimates</dt><dd>No value is estimated, averaged or converted. If nothing passed, the page says “No data”.</dd></div>
      </dl></div>
    </section>
  );
}
