"use client";
import { useEffect, useRef, useState } from "react";
import { type Field, FILES, MANY, OTHER, type Part, PARTS, SOURCE } from "@/data/contribute";

const Input = ({ f, pre }: { f: Field; pre: string }) => {
  const name = `${pre}.${f.id}`;
  return <label className={`f ${f.long ? "wide" : ""}`}><span>{f.label}</span>{f.options ? <select name={name} defaultValue=""><option value="">Choose</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select> : f.long ? <textarea name={name} maxLength={5000} placeholder={f.hint} /> : <input name={name} type={f.url ? "url" : "text"} maxLength={1000} placeholder={f.hint ?? (f.url ? "https://" : undefined)} />}</label>;
};
function Section({ p }: { p: Part }) {
  const [n, setN] = useState(1);
  return <details className="card"><summary>{p.t}<small>{p.say}</small><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg></summary>
    <div className="card-b">{p.note ? <p>{p.note}</p> : null}
      {p.many ? <>{Array.from({ length: n }, (_, i) => <fieldset key={i}><legend>{p.many} {i + 1}</legend>{p.fields.map((f) => <Input key={f.id} f={f} pre={`${p.id}.${i}`} />)}</fieldset>)}{n < MANY ? <button type="button" className="more justify-self-start" onClick={() => setN(n + 1)}>Add another measurement</button> : null}</> : p.fields.map((f) => <Input key={f.id} f={f} pre={p.id} />)}</div></details>;
}

export function ContributeForm({ species }: { species: { slug: string; name: string }[] }) {
  const [slug, setSlug] = useState(""), [state, set] = useState<"" | "busy" | "done">(""), [bad, setBad] = useState(""), say = useRef<HTMLParagraphElement>(null), done = useRef<HTMLHeadingElement>(null);
  // A species page links here with its own name filled in.
  useEffect(() => { const s = new URLSearchParams(location.search).get("species"); if (s && species.some((x) => x.slug === s)) setSlug(s); }, [species]);
  useEffect(() => { if (bad) say.current?.focus(); }, [bad]); useEffect(() => { if (state === "done") { scrollTo(0, 0); done.current?.focus(); } }, [state]);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget), size = (f.getAll("files") as File[]).reduce((n, x) => n + x.size, 0);
    setBad(""); if (size > FILES.bytes) return setBad("Files can be 3 MB together at most. Send a link instead.");
    set("busy");
    try { const r = await fetch("/api/contribute", { method: "POST", body: f }), x = (await r.json()) as { error?: string }; if (!r.ok) throw new Error(x.error); set("done"); }
    catch (x) { set(""); setBad(x instanceof Error && x.message && !/fetch|JSON|load/i.test(x.message) ? x.message : "It did not send. Check your connection and try again."); }
  }
  if (state === "done") return <section className="card"><h2 ref={done} tabIndex={-1} className="!outline-none">Thank you, it is in</h2><div className="card-b"><p>Your contribution is waiting for review. Nothing is published until it has been checked against the source. We will write to you if anything is unclear.</p><button type="button" className="more justify-self-start" onClick={() => set("")}>Send another</button></div></section>;
  return <form onSubmit={send} className="flex flex-col gap-3">
    <section className="card"><h2>About you</h2><div className="card-b">
      <label className="f"><span>Name</span><input name="name" required maxLength={200} autoComplete="name" /></label>
      <label className="f"><span>Email</span><input name="email" type="email" required maxLength={200} autoComplete="email" /><small>Only used to ask about this submission. Never shown on the site.</small></label>
      <label className="f"><span>Species</span><select name="species" required value={slug} onChange={(e) => setSlug(e.target.value)}><option value="">Choose</option>{species.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}<option value={OTHER}>A species not listed</option></select></label>
      {slug === OTHER ? <label className="f"><span>Species name</span><input name="species_name" required maxLength={200} placeholder="e.g. Pleurotus tuber-regium" /></label> : null}
      <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div></section>
    {PARTS.map((p) => <Section key={p.id} p={p} />)}
    <section className="card"><h2>Source</h2><div className="card-b"><p>At least one is needed: a DOI, a link, a citation, or a picture or PDF of the page.</p>{SOURCE.map((f) => <Input key={f.id} f={f} pre="source" />)}
      <label className="f wide"><span>Files</span><input name="files" type="file" multiple accept={FILES.types.join()} /><small>Up to {FILES.most} files, 3 MB together. PDF, JPG, PNG or WebP.</small></label>
      <label className="f wide"><span>Anything else</span><textarea name="note" maxLength={5000} /></label></div></section>
    {bad ? <p ref={say} tabIndex={-1} role="alert" className="bad px-2 !outline-none">{bad}</p> : null}
    <p className="pt-2"><button type="submit" className="go-on" disabled={state === "busy"}>{state === "busy" ? "Sending" : "Send for review"}</button></p>
  </form>;
}
