// How the data is made. Rendered on the server; sends no code.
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
