"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShoppingBag,
  MessageCircle,
  Check,
  Plus,
  Minus,
  ChevronLeft,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import type { ProductRecord } from "@/lib/types";
import { buildWhatsAppUrl, formatMAD, roundMAD } from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";
import { useErp } from "@/lib/erp-store";

export function ProductDetailClient({ product }: { product: ProductRecord }) {
  const { addToCart, openCart, getStock } = useErp();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQty(1);
    setAdded(false);
  }, [product.id]);

  const liveStock = getStock(product.id);
  const lineTotal = roundMAD(product.priceTTC * qty);

  const handleAdd = () => {
    addToCart(product, qty);
    setAdded(true);
    openCart();
  };

  const whatsappOrderMessage = `Salam Ayoub / RK Work, je souhaite commander : ${qty}x ${product.name} [Réf: ${product.sku}] au montant de ${formatMAD(lineTotal)}. Merci de confirmer la disponibilité pour retrait ou expédition.`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-32 pt-4 sm:px-6 lg:px-8">
      {/* Navigation Breadcrumb */}
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 text-sm text-body">
        <Link
          href="/boutique"
          className="inline-flex min-h-[44px] items-center gap-1 font-medium hover:text-ink transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Tous les produits
        </Link>
        <span className="text-line">/</span>
        <span className="text-body truncate max-w-[200px] sm:max-w-none">
          {product.primaryCategory}
        </span>
      </nav>

      <div className="mt-4 grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Product Visual Container */}
        <div className="relative flex aspect-square items-center justify-center rounded-3xl border border-line bg-panel p-8 sm:p-14 shadow-sm">
          {product.onSale && product.discountPercent ? (
            <span className="absolute left-4 top-4 z-10 rounded-full bg-slate-900 px-3.5 py-1 text-xs font-bold text-white tracking-wide">
              PROMO -{product.discountPercent} %
            </span>
          ) : null}
          <Image
            src={product.image}
            alt={product.name}
            width={700}
            height={700}
            priority
            className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 hover:scale-105"
          />
        </div>

        {/* Product Details & Actions */}
        <div className="flex flex-col lg:pt-2">
          <p className="text-xs font-bold uppercase tracking-wider text-body">
            {product.brand}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold leading-tight tracking-[-0.02em] text-ink sm:text-3xl lg:text-4xl">
            {product.name}
          </h1>

          {/* Pricing Header: Single Price, No Duality */}
          <div className="mt-5 pb-5 border-b border-line">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink tabular-nums">
                {formatMAD(product.priceTTC)}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  liveStock > 0
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    liveStock > 0 ? "bg-emerald-600 animate-pulse" : "bg-amber-600"
                  }`}
                />
                {liveStock > 0 ? "En stock au magasin d'El Jadida" : "Disponible sur commande"}
              </span>
            </div>
          </div>

          {/* Quantity and Primary Action */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="inline-flex shrink-0 items-center justify-between rounded-2xl p-1 liquid-glass-regular sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setQty((q) => Math.max(1, q - 1));
                  setAdded(false);
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-body transition-colors hover:bg-slate-900/5 hover:text-ink cursor-pointer"
                aria-label="Diminuer la quantité"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[3ch] text-center font-bold text-ink tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => {
                  setQty((q) => q + 1);
                  setAdded(false);
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-body transition-colors hover:bg-slate-900/5 hover:text-ink cursor-pointer"
                aria-label="Augmenter la quantité"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2.5 rounded-full px-6 text-sm font-semibold text-white liquid-glass-tinted cursor-pointer sm:text-base"
            >
              {added ? <Check className="h-5 w-5" /> : <ShoppingBag className="h-5 w-5" />}
              <span>{added ? "Ajouté au panier" : "Ajouter au panier"}</span>
            </button>
          </div>

          {/* Direct 1-Click WhatsApp Order */}
          <a
            href={buildWhatsAppUrl(whatsappOrderMessage, RK_WORK_INFO.whatsappDigits)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-emerald-950 shadow-sm transition-colors hover:border-brand/40 hover:bg-emerald-50/60"
          >
            <MessageCircle className="h-4 w-4 text-brand" />
            <span>Commander directement sur WhatsApp</span>
          </a>

          {/* Technical and Logistics Specifications Table */}
          <dl className="mt-7 divide-y divide-line rounded-2xl border border-line bg-white px-4 text-sm">
            {[
              ["Référence constructeur", product.sku],
              ["Catégorie", product.primaryCategory],
              ["Disponibilité", liveStock > 0 ? "En stock physique" : "Sur commande"],
              ["Retrait comptoir", "Gratuit au magasin d'El Jadida"],
              ["Expédition Maroc", "Livraison rapide (24h/48h)"],
              ["Garantie matériel", "12 mois constructeur"],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-4 py-3">
                <dt className="text-body font-medium">{term}</dt>
                <dd className="text-right font-semibold text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Trust Value Propositions */}
          <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-panel p-3 text-center text-xs">
            <div className="flex flex-col items-center gap-1 p-1">
              <ShieldCheck className="h-4 w-4 text-brand" />
              <span className="font-semibold text-ink">Garantie 1 an</span>
            </div>
            <div className="flex flex-col items-center gap-1 p-1 border-x border-line">
              <Store className="h-4 w-4 text-brand" />
              <span className="font-semibold text-ink">Magasin physique</span>
            </div>
            <div className="flex flex-col items-center gap-1 p-1">
              <Truck className="h-4 w-4 text-brand" />
              <span className="font-semibold text-ink">Livraison rapide</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description Section */}
      {product.descriptionHtml ? (
        <section className="mt-14 max-w-4xl border-t border-line pt-10" aria-labelledby="description">
          <h2 id="description" className="mb-4 text-xl sm:text-2xl font-bold tracking-[-0.02em] text-ink">
            Description & Caractéristiques
          </h2>
          <div className="rk-prose" dangerouslySetInnerHTML={{ __html: product.descriptionHtml }} />
        </section>
      ) : null}

      {/* Floating Sticky Summary Bar (.liquid-glass-regular, no nested glass-on-glass) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 px-3 sm:px-6">
        <div className="pointer-events-auto mx-auto flex max-w-4xl items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2 liquid-glass-regular sm:gap-3 sm:px-4 sm:py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-body">{product.name}</p>
            <p className="text-sm font-extrabold text-ink tabular-nums sm:text-base">
              {formatMAD(lineTotal)}
              <span className="ml-1.5 text-xs font-medium text-body">({qty} u.)</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-hover cursor-pointer sm:px-5"
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
            <span>{added ? "Ajouté" : "Ajouter"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
