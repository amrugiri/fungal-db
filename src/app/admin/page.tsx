import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Frame";
import { contributions, isAdmin } from "@/data/admin";
import { allSpecies } from "@/data/db";
import { best, common, facts, studies } from "@/data/select";
import { hasModel } from "@/specimen/basis";
import { leave, save } from "./actions";
import { SignIn } from "./SignIn";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
const TABS = [["new", "New"], ["accepted", "Accepted"], ["declined", "Declined"]] as const;
const when = (t: string) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
/* Links only to web addresses and DOIs, never to whatever else someone typed. */
const Said = ({ v }: { v: string }) => /^https?:\/\/\S+$/.test(v) ? <a className="lk" href={v} target="_blank" rel="noreferrer nofollow">{v}</a> : /^10\.\d{4,}\/\S+$/.test(v) ? <a className="lk" href={`https://doi.org/${v}`} target="_blank" rel="noreferrer">{v}</a> : v;

export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  if (!(await isAdmin())) return <><Header /><main id="main" className="form"><header><h1>Admin</h1></header><SignIn /></main></>;
  const show = (await searchParams).show ?? "new", [sent, species] = await Promise.all([contributions(), allSpecies()]), list = sent.filter((c) => c.status === show);
  const Yes = ({ on }: { on: boolean }) => on ? <>Yes</> : <span className="none">No</span>;
  return <><Header /><main id="main" className="secs !pt-4">
    <div className="flex flex-wrap items-end justify-between gap-4 px-2 pb-4"><h1 className="text-5xl leading-none">Admin</h1><form action={leave}><button className="lk hit">Sign out</button></form></div>
    <section className="sec sec-wide"><div className="sec-h"><h2>Contributions</h2></div><div className="sec-b">
      <nav aria-label="Contributions by status" className="flex flex-wrap gap-2">{TABS.map(([k, t]) => <Link key={k} href={`/admin?show=${k}`} className="need inline-flex items-center" aria-current={show === k ? "page" : undefined}>{t} {sent.filter((c) => c.status === k).length}</Link>)}</nav>
      {list.length ? <ul className="subs">{list.map((c) => <li key={c.id}><details><summary><span><b className="serif text-xl">{c.species}</b><span className="mut block">{[...c.entries.map((e) => e.t), ...(c.files.length ? [`${c.files.length} ${c.files.length > 1 ? "files" : "file"}`] : [])].join(", ") || "Note"}</span></span><span className="mut text-right">{c.name}<br />{when(c.sent_at)}</span></summary>
        <div className="sub-b"><dl><dt>From</dt><dd>{c.name}, <a className="lk" href={`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(`Your Mycoprot contribution on ${c.species}`)}`}>{c.email}</a></dd>{c.source.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd><Said v={v} /></dd></div>)}{c.files.length ? <><dt>Files</dt><dd>{c.files.map((f) => <a key={f.id} className="lk block" href={`/admin/file/${f.id}`}>{f.name} ({Math.ceil(f.bytes / 1000)} KB)</a>)}</dd></> : null}</dl>
          {c.entries.map((e) => <div key={e.t}><h3 className="h3">{e.t}</h3><dl>{e.rows.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd><Said v={v} /></dd></div>)}</dl></div>)}{c.note ? <div><h3 className="h3">Note</h3><p className="whitespace-pre-wrap">{c.note}</p></div> : null}
          <form action={save} className="flex flex-col gap-3"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="show" value={show} /><label className="f"><span>Your note, only seen here</span><textarea name="say" maxLength={5000} defaultValue={c.admin_note} /></label>
            <div className="flex flex-wrap gap-2">{TABS.filter(([k]) => k !== c.status).map(([k]) => <button key={k} name="to" value={k} className="btn">{k === "new" ? "Move back to new" : k === "accepted" ? "Accept" : "Decline"}</button>)}<button name="to" value={c.status} className="btn">Save note</button><details className="ml-auto"><summary className="hit cursor-pointer list-none lk">Delete</summary><button name="to" value="delete" className="btn bad">Delete for good</button></details></div></form></div></details></li>)}</ul> : <p className="mut">Nothing here.</p>}
      <p className="mut text-sm">Accepting does not publish. An accepted value still has to be read from its source twice before it goes on the site.</p></div></section>
    <section className="sec sec-wide"><div className="sec-h"><h2>Species on the site</h2></div><div className="sec-b"><div className="overflow-x-auto"><table className="tb"><thead><tr>{["Species", "Measurements", "Facts", "Sources", "PDCAAS or DIAAS", "Taste panel", "Strain", "Photo", "3D"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{species.map((s) => <tr key={s.slug}><th scope="row"><Link className="lk" href={`/species/${s.slug}`}><i>{s.name}</i></Link><span className="mut block font-normal">{common(s)}</span></th><td>{s.sets.reduce((n, x) => n + x.rows.length, 0)}</td><td>{s.facts.length}</td><td>{s.sources.length}</td><td><Yes on={!!best.pdcaas(s) || !!best.diaas(s)} /></td><td><Yes on={studies(s, "sensory_panel").length > 0} /></td><td><Yes on={facts(s, "strain").length > 0} /></td><td><Yes on={s.images.length > 0} /></td><td><Yes on={!!s.scans?.length || hasModel(s.slug)} /></td></tr>)}</tbody></table></div></div></section>
  </main></>;
}
