import type { Metadata } from "next";
import Link from "next/link";
import { ComparePage } from "@/components/ComparePage";
import { Footer, Header } from "@/components/Frame";
import { Pick } from "@/components/Picks";
import { allSpecies } from "@/data/db";

export const metadata: Metadata = { title: "Compare" };
export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const want = [...new Set(((await searchParams).s ?? "").split(","))], all = await allSpecies(), ss = want.map((w) => all.find((x) => x.slug === w)).filter((x) => x !== undefined).slice(0, 3);
  return <><Header /><main id="main">{ss.length > 1 ? <><h1 className="sr-only">Compare {ss.map((s) => s.name).join(", ")}</h1><ComparePage ss={ss} /></> : (
    <div className="flex min-h-[70svh] flex-col justify-center gap-6 px-5 md:px-8"><h1 className="text-4xl font-semibold tracking-[-0.03em]">Pick two or three species</h1><ul className="flex flex-col">{all.map((s) => <li key={s.slug} className="flex max-w-xl items-center justify-between gap-6 border-t border-[var(--line)] py-3 text-xl"><Link href={`/species/${s.slug}`} className="italic underline-offset-4 hover:underline">{s.name}</Link><Pick s={{ slug: s.slug, name: s.name }} /></li>)}</ul></div>)}</main><Footer /></>;
}
