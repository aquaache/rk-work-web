"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, X, ArrowRight } from "lucide-react";
import { formatMAD } from "@/lib/fiscal";
import { useModalBehavior } from "@/lib/use-modal-behavior";

export interface SearchIndexItem {
  id: number;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  priceTTC: number;
  priceHT: number;
  image: string;
  category: string;
  searchText: string;
}

export function SearchModal({
  isOpen,
  onClose,
  items,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: SearchIndexItem[];
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) setQuery("");
  }, [isOpen]);

  useModalBehavior({
    isOpen,
    onClose,
    initialFocusRef: inputRef,
  });

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 8);
    const terms = q.split(/\s+/).filter(Boolean);
    return items
      .filter((item) => terms.every((t) => item.searchText.includes(t)))
      .slice(0, 12);
  }, [query, items]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-24 px-4 bg-slate-950/35 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche de produits"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl rounded-3xl liquid-glass-regular overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-slate-200/70 bg-white/50">
          <Search className="w-5 h-5 text-body shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="search"
            aria-label="Rechercher un produit"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nom, marque ou référence"
            className="w-full min-h-[44px] bg-transparent text-sm text-ink placeholder:text-body focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center rounded-full border border-line bg-white/90 px-2.5 py-1 text-[11px] font-mono font-semibold text-body shrink-0">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line bg-white/90 text-body hover:bg-white hover:text-ink cursor-pointer transition-colors shrink-0"
            aria-label="Fermer la recherche"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-200/60">
          {matches.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-ink">
                Aucun produit pour « {query} »
              </p>
              <p className="text-xs text-body mt-1">
                Essayez une marque ou un autre mot.
              </p>
            </div>
          ) : (
            matches.map((item) => (
              <Link
                key={item.id}
                href={`/produit/${item.slug}`}
                onClick={onClose}
                className="flex items-center gap-3.5 px-4 py-3 hover:bg-white/75 focus-visible:bg-white/80 transition-colors"
              >
                <div className="h-12 w-12 shrink-0 rounded-xl border border-slate-200/70 bg-white/90 p-1">
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={48}
                    height={48}
                    className="h-full w-full object-contain mix-blend-multiply"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink line-clamp-2">{item.name}</p>
                  <p className="text-xs text-body truncate">
                    {item.brand}, {item.category}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-ink tabular-nums block">
                    {formatMAD(item.priceTTC)}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="border-t border-slate-200/70 bg-white/70 px-4 py-3 flex items-center justify-between gap-3">
          <span className="text-xs text-body tabular-nums">
            {query.trim() ? "" : `${items.length} produits`}
          </span>
          <Link
            href={query.trim() ? `/boutique?q=${encodeURIComponent(query.trim())}` : "/boutique"}
            onClick={onClose}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-brand-ink hover:underline"
          >
            <span>Voir tous les résultats</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </div>
  );
}
