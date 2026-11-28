"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { ProductRecord } from "@/lib/types";
import { ErpProvider } from "@/lib/erp-store";
import { usePathname } from "next/navigation";
import { Header, StaffHeader } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { SearchModal, type SearchIndexItem } from "@/components/SearchModal";
import shellCatalog from "@/data/catalog-shell.json";

const products = shellCatalog as unknown as ProductRecord[];

export function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const staffArea =
    pathname === "/pos" ||
    pathname === "/erp" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin") ||
    pathname === "/management" ||
    pathname.startsWith("/management");
  const searchItems = useMemo<SearchIndexItem[]>(
    () =>
      products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        sku: p.sku,
        brand: p.brand,
        priceTTC: p.priceTTC,
        priceHT: p.priceHT,
        image: p.image,
        category: p.primaryCategory,
        searchText: p.searchText,
      })),
    []
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ErpProvider products={products}>
      <div className="min-h-screen flex flex-col bg-white text-ink">
        {staffArea ? <StaffHeader /> : <Header onOpenSearch={() => setSearchOpen(true)} />}
        <main className="flex-1">{children}</main>
        {staffArea ? null : <Footer />}
        <CartDrawer />
        <SearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          items={searchItems}
        />
      </div>
    </ErpProvider>
  );
}
