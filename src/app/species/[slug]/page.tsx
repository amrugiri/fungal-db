import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Frame";
import { SpeciesPage } from "@/components/SpeciesPage";
import { allSpecies, oneSpecies } from "@/data/db";

type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await allSpecies()).map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = await oneSpecies((await params).slug); if (!s) return {};
  const img = s.images.find((i) => i.role === "hero");
  return { title: s.name, description: `Protein, amino acids, taste, texture and strains of ${s.name}, each traced to its source.`, openGraph: img ? { images: [img.file] } : undefined };
}
export default async function Page({ params }: P) { const s = await oneSpecies((await params).slug); if (!s) notFound(); return <><SpeciesPage s={s} /><Footer /></>; }
