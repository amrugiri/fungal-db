import Link from "next/link";
import { Mark } from "./Mark";

export const Header = ({ over = false }: { over?: boolean }) => (
  <header className={`${over ? "absolute inset-x-0 top-0 z-10" : ""} flex min-h-16 items-center justify-between gap-4 px-5 md:px-8`}>
    <Link href="/" className="hit gap-2.5 text-xl font-semibold tracking-[-0.02em]"><Mark className="size-7" />Mycoprot</Link>
    <nav aria-label="Main" className="flex gap-5 md:gap-7"><Link className="hit nav" href="/#species">Species</Link><Link className="hit nav hidden sm:inline-flex" href="/#checked">How it’s checked</Link></nav>
  </header>
);
export const Footer = () => (
  <footer className="flex flex-col gap-4 border-t border-[var(--line)] px-5 pb-32 pt-8 text-sm leading-6 md:flex-row md:justify-between md:px-8">
    <p className="mut max-w-prose">For research and product development. Nothing here is advice on eating or foraging fungi. Numbers belong to the papers they were copied from; pictures and scans keep their makers’ licences, listed on each species page.</p>
    <p className="flex items-center gap-2 font-medium"><Mark className="size-5" />Mycoprot</p>
  </footer>
);
