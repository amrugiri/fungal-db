import type { Metadata, Viewport } from "next";
import { Archivo, Hanken_Grotesk, Newsreader, Schibsted_Grotesk } from "next/font/google";
import { LookPicker } from "@/looks/LookPicker";
import { Evidence } from "@/components/parts";
import { Picks } from "@/components/Picks";
import { ToTop } from "@/components/ToTop";
import "./globals.css";
import "@/looks/looks.css";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-hanken" });
/* looks: the three fonts below go when a design is chosen */
const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-schibsted", preload: false });
const archivo = Archivo({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], axes: ["wdth"], variable: "--font-archivo", preload: false });
const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader", preload: false });
const LOOKS = process.env.VERCEL_ENV !== "production";

export const metadata: Metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100"), title: { default: "Mycoprot: find your fungus", template: "%s · Mycoprot" }, description: "Protein, amino acids, taste, texture, safety and strains for fungi used in protein foods, from published research." };
export const viewport: Viewport = { themeColor: "#0c0e0c", colorScheme: "dark light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hanken.variable} ${schibsted.variable} ${archivo.variable} ${newsreader.variable}`} suppressHydrationWarning><body>
      {LOOKS ? <script dangerouslySetInnerHTML={{ __html: `try{var v=new URLSearchParams(location.search).get("v")||sessionStorage.getItem("look")||"1";document.documentElement.dataset.look=["night","daylight","market","gill"][v-1]||"night"}catch(e){}` }} /> : null}
      <a href="#main" className="skip">Skip to content</a>
      <Picks><Evidence>{children}</Evidence></Picks><ToTop />{LOOKS ? <LookPicker /> : null}
    </body></html>
  );
}
