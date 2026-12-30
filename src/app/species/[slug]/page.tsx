import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Frame";
import { SpeciesPage } from "@/components/SpeciesPage";
import { allSpecies, oneSpecies } from "@/data/db";
import { type Kin, lineage, RANKS } from "@/data/notes";
import { common, hero } from "@/data/select";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await allSpecies()).map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = await oneSpecies((await params).slug); if (!s) return {};
  const img = s.images.find((i) => i.role === "hero");
  return { title: s.name, description: `Published protein, amino acid, sensory, texture and strain data for ${s.name}.`, openGraph: img ? { images: [img.file] } : undefined };
}
export default async function Page({ params }: P) { const s = await oneSpecies((await params).slug); if (!s) notFound();
  const kin: Kin[] = (await allSpecies()).map((x) => { const l = lineage(x), i = hero(x); return { photo: i && { file: i.file, width: i.width, pic: i.pic && { w: i.pic.w } }, slug: x.slug, name: x.name, common: common(x), line: Object.fromEntries(RANKS.flatMap((r) => (l[r] ? [[r, l[r].name]] : []))) }; });
  return <><SpeciesPage s={s} kin={kin} /><Footer /></>; }
