"use client";
import { useEffect, useRef, useState } from "react";

/* Stays in view and marks the section being read. */
export function Contents({ list }: { list: [string, string][] }) {
  const [at, setAt] = useState(""), nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(e.target.id); }, { rootMargin: "-25% 0px -70% 0px" });
    for (const [id] of list) { const n = document.getElementById(id); if (n) io.observe(n); } return () => io.disconnect();
  }, [list]);
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>("[aria-current]"); if (n && a && n.scrollWidth > n.clientWidth) n.scrollTo({ left: a.offsetLeft - 20 }); }, [at]);
  return <nav ref={nav} className="toc" aria-label="On this page"><ul>{list.map(([id, t]) => <li key={id}><a href={`#${id}`} aria-current={at === id ? "true" : undefined}>{t}</a></li>)}</ul></nav>;
}
