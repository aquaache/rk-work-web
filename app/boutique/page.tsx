import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalogData } from "@/lib/data";
import { BoutiqueClient } from "@/components/BoutiqueClient";

export const metadata: Metadata = {
  title: "Nos produits",
  description:
    "Parcourez 356 références d'ordinateurs, écrans, téléphonie IP, caméras, réseau et onduleurs en stock chez RK Work à El Jadida.",
  alternates: {
    canonical: "/boutique",
  },
};

export default function BoutiquePage() {
  const catalog = getCatalogData();

  return (
    <Suspense fallback={null}>
      <BoutiqueClient
        categories={catalog.categories}
        brands={catalog.brands}
      />
    </Suspense>
  );
}
