"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { BrandSummary, CategorySummary, ProductRecord } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { useModalBehavior } from "@/lib/use-modal-behavior";

const PAGE_SIZE = 16;

const MAIN_CATEGORIES = [
  ["", "Tout"],
  ["ordinateurs-serveurs", "Ordinateurs"],
  ["ecran-multimedia", "Écrans"],
  ["telephone-fix", "Téléphonie"],
  ["camera-de-securite", "Caméras"],
  ["reseaux-connectivite", "Réseau"],
  ["onduleurs", "Onduleurs"],
  ["impression-consommables", "Impression"],
  ["accessoires-informatiques", "Accessoires"],
] as const;

export function CatalogBrowser({
  products,
  categories,
  brands,
  initialCategory = "",
  initialBrand = "",
  initialQuery = "",
  initialPromo = false,
}: {
  products: ProductRecord[];
  categories: CategorySummary[];
  brands: BrandSummary[];
  initialCategory?: string;
  initialBrand?: string;
  initialQuery?: string;
  initialPromo?: boolean;
}) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [query, setQuery] = useState(initialQuery);
  const [onlyPromo, setOnlyPromo] = useState(initialPromo);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc" | "discount">("default");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const closeFiltersBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
    setSelectedBrand(initialBrand);
    setQuery(initialQuery);
    setOnlyPromo(initialPromo);
    setPage(1);
  }, [initialCategory, initialBrand, initialQuery, initialPromo]);

  useModalBehavior({
    isOpen: mobileFiltersOpen,
    onClose: () => setMobileFiltersOpen(false),
    initialFocusRef: closeFiltersBtnRef,
  });

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const maxP = maxPrice ? Number(maxPrice) : null;

    let list = products.filter((p) => {
      if (onlyPromo && !p.onSale) return false;
      if (onlyInStock && p.stockQty <= 0) return false;
      if (selectedCategory && !p.categories.some((c) => c.slug === selectedCategory)) {
        return false;
      }
      if (selectedBrand && p.brand.toLowerCase() !== selectedBrand.toLowerCase()) {
        return false;
      }
      const effectivePrice = p.priceTTC;
      if (maxP !== null && Number.isFinite(maxP) && effectivePrice > maxP) return false;
      if (terms.length > 0 && !terms.every((t) => p.searchText.includes(t))) return false;
      return true;
    });

    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.priceTTC - b.priceTTC);
    } else if (sortBy === "price-desc") {
      list = [...list].sort((a, b) => b.priceTTC - a.priceTTC);
    } else if (sortBy === "discount") {
      list = [...list].sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    }

    return list;
  }, [products, selectedCategory, selectedBrand, query, onlyPromo, onlyInStock, maxPrice, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetAll = () => {
    setSelectedCategory("");
    setSelectedBrand("");
    setQuery("");
    setOnlyPromo(false);
    setOnlyInStock(false);
    setMaxPrice("");
    setSortBy("default");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    selectedCategory || selectedBrand || query || maxPrice || onlyPromo || onlyInStock
  );

  const field = "w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-body";
  const choose = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };
  const goToPage = (next: number) => {
    setPage(next);
    window.scrollTo({ top: 0 });
  };

  const filterSidebar = (
    <div className="space-y-5">
      <label className="block text-sm font-semibold text-ink">
        Catégorie
        <select value={selectedCategory} onChange={(e) => choose(setSelectedCategory, e.target.value)} className={`${field} mt-2 font-normal`}>
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold text-ink">
        Marque
        <select value={selectedBrand} onChange={(e) => choose(setSelectedBrand, e.target.value)} className={`${field} mt-2 font-normal`}>
          <option value="">Toutes les marques</option>
          {brands.map((b) => (
            <option key={b.name} value={b.name}>{b.name}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold text-ink">
        Prix maximum (DH)
        <input type="number" min={0} step={100} value={maxPrice} onChange={(e) => choose(setMaxPrice, e.target.value)} placeholder="5000" className={`${field} mt-2 font-normal`} />
      </label>
      <div className="pt-1">
        {([
          ["En stock", onlyInStock, setOnlyInStock],
          ["En promotion", onlyPromo, setOnlyPromo],
        ] as const).map(([label, checked, setter]) => (
          <label key={label} className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-ink cursor-pointer">
            <input type="checkbox" checked={checked} onChange={(e) => { setter(e.target.checked); setPage(1); }} className="h-5 w-5 rounded accent-brand" />
            {label}
          </label>
        ))}
      </div>
      {hasActiveFilters ? (
        <button type="button" onClick={resetAll} className="min-h-[44px] text-sm font-semibold text-brand underline cursor-pointer">
          Effacer les filtres
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-ink sm:text-4xl">Nos produits</h1>
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-body" />
          <input
            type="search"
            aria-label="Rechercher dans les produits"
            value={query}
            onChange={(e) => choose(setQuery, e.target.value)}
            placeholder="Nom, marque ou référence"
            className="min-h-[48px] w-full rounded-full liquid-glass-pill pl-11 pr-4 text-base text-ink placeholder:text-body focus:outline-none"
          />
        </div>
      </div>

      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {MAIN_CATEGORIES.map(([slug, label]) => (
          <button
            key={label}
            type="button"
            onClick={() => choose(setSelectedCategory, slug)}
            aria-pressed={selectedCategory === slug}
            className={`min-h-[44px] shrink-0 rounded-full px-5 text-sm font-semibold transition-all cursor-pointer ${
              selectedCategory === slug
                ? "liquid-glass-tinted text-white"
                : "liquid-glass-pill text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="sticky top-24 hidden rounded-3xl p-5 liquid-glass-regular lg:block" aria-label="Filtres">{filterSidebar}</aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-body tabular-nums">
              {filtered.length} produit{filtered.length > 1 ? "s" : ""}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                aria-expanded={mobileFiltersOpen}
                aria-label="Ouvrir les filtres du catalogue"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full liquid-glass-pill px-4 text-sm font-semibold text-ink cursor-pointer lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filtres
              </button>
              <select
                aria-label="Trier les produits"
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value as typeof sortBy); setPage(1); }}
                className="min-h-[44px] rounded-full liquid-glass-pill px-4 text-sm font-medium text-ink cursor-pointer"
              >
                <option value="default">Nouveautés</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="discount">Remises</option>
              </select>
            </div>
          </div>

          {pageItems.length === 0 ? (
            <div className="rounded-3xl bg-panel px-6 py-16 text-center border border-line">
              <p className="text-lg font-semibold text-ink">Aucun produit ne correspond</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-body">
                Effacez les filtres ou contactez le magasin au +212 6 62 33 04 08 pour vérifier la disponibilité d&apos;une référence.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-6 min-h-[48px] rounded-full liquid-glass-tinted px-6 font-semibold text-white cursor-pointer"
              >
                Voir tous les produits
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {pageItems.map((product, idx) => (
                <ProductCard key={product.id} product={product} index={idx} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-14 flex items-center justify-center gap-4" aria-label="Pagination du catalogue">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full liquid-glass-pill text-ink cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Page précédente"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="rounded-full liquid-glass-pill px-4 py-2 text-sm font-semibold text-ink tabular-nums">
                Page {safePage} sur {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full liquid-glass-pill text-ink cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Page suivante"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </nav>
          ) : null}
        </div>
      </div>

      {mobileFiltersOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-slate-950/35 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filtres du catalogue"
        >
          <div className="fixed inset-0" onClick={() => setMobileFiltersOpen(false)} aria-hidden="true" />
          <div className="relative z-10 h-full w-full max-w-xs liquid-glass-regular border-r border-white/70 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/70 bg-white/60">
              <span className="text-sm font-bold text-ink">Filtres</span>
              <button
                ref={closeFiltersBtnRef}
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line bg-white/90 text-body hover:bg-white hover:text-ink cursor-pointer transition-colors"
                aria-label="Fermer les filtres"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{filterSidebar}</div>
            <div className="border-t border-slate-200/70 bg-white/75 p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full min-h-[44px] rounded-full liquid-glass-tinted text-sm font-semibold text-white cursor-pointer"
              >
                Voir {filtered.length} produit{filtered.length > 1 ? "s" : ""}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
