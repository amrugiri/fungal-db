// PROTOTYPE — three species-page layouts on one route, switched with ?variant=A|B|C.
// Pick one, fold it in properly, and move the rest to a throwaway branch.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrototypeSwitcher } from "@/components/PrototypeSwitcher";
import { listSpecies } from "@/content/species";
import { VariantA, name as nameA } from "./_prototype/VariantA";
import { VariantB, name as nameB } from "./_prototype/VariantB";
import { VariantC, name as nameC } from "./_prototype/VariantC";
import { numberSources } from "./_prototype/numbering";
import "./_prototype/prototype.css";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ variant?: string }> };

const VARIANTS = [
  { key: "A", name: nameA },
  { key: "B", name: nameB },
  { key: "C", name: nameC },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = (await listSpecies()).find((x) => x.slug === slug);
  return { title: s?.name ?? "Species not found" };
}

export default async function SpeciesPage({ params, searchParams }: Props) {
  const [{ slug }, { variant = "A" }] = await Promise.all([params, searchParams]);
  const all = await listSpecies();
  const i = all.findIndex((x) => x.slug === slug);
  const species = all[i];
  if (!species) notFound();
  const neighbours = { previous: all[i - 1] ?? null, next: all[i + 1] ?? null };
  const props = { s: species, sources: numberSources(species), neighbours, variant };

  return (
    <>
      {variant === "B" ? <VariantB {...props} /> : variant === "C" ? <VariantC {...props} /> : <VariantA {...props} />}
      {process.env.NODE_ENV !== "production" ? <PrototypeSwitcher variants={VARIANTS} current={variant} /> : null}
    </>
  );
}
