import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://rk-work-demo.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "RK Work El Jadida : matériel informatique et vidéosurveillance",
    template: "%s | RK Work El Jadida",
  },
  description:
    "Ordinateurs, écrans, téléphonie IP, caméras, réseau et onduleurs en stock à El Jadida. Retrait en magasin sous 1h et devis B2B avec ICE.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "RK Work El Jadida : matériel informatique et vidéosurveillance",
    description:
      "Ordinateurs pro, téléphonie IP, caméras, réseau et onduleurs en stock réel à El Jadida.",
    url: "/",
    siteName: "RK Work El Jadida",
    locale: "fr_MA",
    type: "website",
    images: [
      {
        url: "/images/site/hero-rk-work.jpg",
        width: 1408,
        height: 768,
        alt: "Matériel informatique professionnel RK Work à El Jadida",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RK Work El Jadida : matériel informatique et vidéosurveillance",
    description:
      "Ordinateurs pro, téléphonie IP, caméras, réseau et onduleurs en stock réel à El Jadida.",
    images: ["/images/site/hero-rk-work.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={sans.variable}>
      <body className="font-sans antialiased bg-white text-ink">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
