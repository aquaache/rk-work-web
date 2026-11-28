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

export const metadata: Metadata = {
  title: {
    default: "RK Work El Jadida : matériel informatique et vidéosurveillance",
    template: "%s | RK Work El Jadida",
  },
  description:
    "Ordinateurs, écrans, téléphonie, caméras, réseau et onduleurs à El Jadida. Retrait en magasin, devis pour entreprises et administrations.",
  openGraph: {
    title: "RK Work El Jadida",
    description: "Matériel informatique, réseau et vidéosurveillance à El Jadida.",
    locale: "fr_MA",
    type: "website",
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
