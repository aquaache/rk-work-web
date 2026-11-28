import type { Metadata } from "next";
import { Suspense } from "react";
import { getCatalogData } from "@/lib/data";
import { BoutiqueClient } from "@/components/BoutiqueClient";

export const metadata: Metadata = {
  title: "Nos produits",
  description:
    "Ordinateurs, écrans, téléphonie, caméras, réseau et onduleurs disponibles chez RK Work à El Jadida.",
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
