import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import { Evidence } from "@/components/parts";
import { Picks } from "@/components/Picks";
import { ToTop } from "@/components/ToTop";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-hanken" });
const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader" });

export const metadata: Metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100"), title: { default: "Mycoprot: protein’s third kingdom", template: "%s · Mycoprot" }, description: "Compare mushrooms and microscopic fungi for protein foods: protein quality, taste, texture, safety and strains, from published research." };
export const viewport: Viewport = { themeColor: "#f8e3b0", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hanken.variable} ${newsreader.variable}`}><body>
      <a href="#main" className="skip">Skip to content</a>
      <Picks><Evidence>{children}</Evidence></Picks><ToTop />
    </body></html>
  );
}
