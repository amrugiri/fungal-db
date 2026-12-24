import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { Evidence } from "@/components/parts";
import { Picks } from "@/components/Picks";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-hanken" });
export const metadata: Metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100"), title: { default: "Mycoprot: fungi for protein foods", template: "%s · Mycoprot" }, description: "Protein quality, amino acids, taste, texture and suppliers for the fungi behind protein foods. Every number opens the sentence it came from." };
export const viewport: Viewport = { themeColor: "#0c0e0c", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={hanken.variable}><body>
      <a href="#main" className="skip">Skip to content</a>
      <Picks><Evidence>{children}</Evidence></Picks>
    </body></html>
  );
}
