"use client";

import { useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { useErp } from "@/lib/erp-store";

type CatalogProps = ComponentProps<typeof CatalogBrowser>;

export function BoutiqueClient({
  categories,
  brands,
}: Pick<CatalogProps, "categories" | "brands">) {
  const { products } = useErp();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") ?? "";
  const brand = params.get("brand") ?? "";
  const promo = params.get("promo") === "1";

  return (
    <CatalogBrowser
      key={`${q}|${cat}|${brand}|${promo ? 1 : 0}`}
      products={products}
      categories={categories}
      brands={brands}
      initialQuery={q}
      initialCategory={cat}
      initialBrand={brand}
      initialPromo={promo}
    />
  );
}
