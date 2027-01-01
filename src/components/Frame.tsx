import Link from "next/link";
import { Mark } from "./Mark";

export const Header = () => (
  <header className="side flex min-h-16 items-center justify-between gap-4">
    <Link href="/" className="hit gap-2.5 text-xl font-semibold tracking-[-0.02em]"><Mark className="size-7" />Mycoprot</Link>
    <nav aria-label="Main" className="flex gap-5 md:gap-7"><Link className="hit nav" href="/#all">Species</Link><Link className="hit nav hidden sm:inline-flex" href="/#methods">Methods</Link><Link className="hit nav" href="/contribute">Contribute</Link></nav>
  </header>
);
export const Footer = () => (
  <footer className="side flex flex-col gap-4 pb-28 pt-4 text-sm leading-6 md:flex-row md:justify-between md:gap-12">
    <p className="mut max-w-prose">For research and product development, not advice on eating or foraging fungi. Every number, photograph and scan is credited on its species page.</p>
    <div className="flex-none md:text-right"><p>Built by <a className="lk" href="https://www.linkedin.com/in/amrutha-girivasan-b84901194/" target="_blank" rel="noreferrer">Amrutha Girivasan</a></p><p><Link className="lk" href="/contribute">Contribute data</Link></p></div>
  </footer>
);
