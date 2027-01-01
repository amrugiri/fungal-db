import type { Metadata } from "next";
import { ContributeForm } from "@/components/ContributeForm";
import { Footer, Header } from "@/components/Frame";
import { allSpecies } from "@/data/db";

export const metadata: Metadata = { title: "Contribute data", description: "Send a paper, product, strain or measurement that is missing from Mycoprot. Every submission is reviewed." };
export default async function Page() {
  const names = (await allSpecies()).map((s) => ({ slug: s.slug, name: s.name }));
  return <><Header /><main id="main" className="form"><header><h1>Contribute data</h1><p>Send a paper, product, strain or measurement we missed. Fill in only what your source covers. Amrutha Girivasan reviews every submission, and values are checked against the source before they appear.</p></header><ContributeForm species={names} /></main><Footer /></>;
}
