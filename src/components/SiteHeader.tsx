import Link from "next/link";

export function SiteHeader({ current }: { current?: "species" | "compare" | "learn" }) {
  return (
    <header className="site-head">
      <div className="site-head__left">
        <Link className="wordmark" href="/"><span className="wordmark__dot" aria-hidden="true" />fungal db</Link>
        <nav className="site-nav" aria-label="Main">
          <Link href="/" aria-current={current === "species" ? "page" : undefined}>Species</Link>
          <Link href="/" aria-current={current === "compare" ? "page" : undefined}>Compare</Link>
          <Link href="/" aria-current={current === "learn" ? "page" : undefined}>Learn</Link>
        </nav>
      </div>
      <div className="site-head__search" />
      <div className="site-head__action"><Link className="btn" href="/">Contribute a source</Link></div>
    </header>
  );
}
