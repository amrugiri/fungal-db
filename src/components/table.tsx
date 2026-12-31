"use client";
// The one table every worded section uses: what it is, what was found, where it came from.
import { useState } from "react";

export type Row = { id: string; c: React.ReactNode[]; group?: string };
export function Table({ cols, rows, max = 6, className = "" }: { cols: string[]; rows: Row[]; max?: number; className?: string }) {
  const [all, setAll] = useState(false), long = rows.length > max + 1;
  if (!rows.length) return null;
  return <div className={className}><table className="t"><thead><tr>{cols.map((c, i) => <th key={c} scope="col" className={i === cols.length - 1 ? "t-s" : undefined}>{c}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => { const again = !!r.group && rows[i - 1]?.group === r.group; return <tr key={r.id} hidden={long && !all && i >= max} data-again={again ? "" : undefined}>
      {r.c.map((x, j) => j === 0 ? <th key={j} scope="row">{again ? <span className="sr-only">{x}</span> : x}</th> : <td key={j} data-l={cols[j]} className={j === r.c.length - 1 ? "t-s" : undefined}>{x}</td>)}</tr>; })}</tbody></table>
    {long ? <button type="button" className="more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</button> : null}</div>;
}
