import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./theme.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-katern-display",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-katern-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Katern | Tekst naar EPUB",
  description:
    "Plak tekst, geef een titel, en download een EPUB voor je e-reader.",
};

export default function EpubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${fraunces.variable} ${sourceSans.variable}`}>
      {children}
    </div>
  );
}
