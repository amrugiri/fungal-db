import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Fungal DB", template: "%s · Fungal DB" },
  description: "An open field guide to fungi in which every claim shows its source and how well it has been checked.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="fj">{children}</body>
    </html>
  );
}
