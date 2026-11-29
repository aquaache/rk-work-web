"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Check } from "lucide-react";
import type { ProductRecord } from "@/lib/types";
import { formatMAD } from "@/lib/fiscal";
import { useErp } from "@/lib/erp-store";

export function ProductCard({
  product,
  index = 0,
}: {
  product: ProductRecord;
  index?: number;
}) {
  const { addToCart, cart, getStock } = useErp();
  const [imgLoaded, setImgLoaded] = useState(false);
  const inCartQty = cart.find((i) => i.productId === product.id)?.quantity ?? 0;
  const liveStock = getStock(product.id);
  const href = `/produit/${product.slug}`;
  const isPriority = index < 4;

  return (
    <article
      className="animate-card-in group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow duration-200"
      style={{ animationDelay: `${Math.min(index, 7) * 40}ms` }}
    >
      <Link
        href={href}
        className="relative block aspect-square overflow-hidden rounded-2xl bg-panel/70 p-4 sm:p-6"
      >
        {!imgLoaded ? (
          <div className="skeleton-shimmer absolute inset-0 rounded-2xl" aria-hidden="true" />
        ) : null}
        {product.onSale && product.discountPercent ? (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white tracking-wide shadow-sm">
            -{product.discountPercent} %
          </span>
        ) : null}
        <Image
          src={product.image}
          alt={product.name}
          width={400}
          height={400}
          priority={isPriority}
          loading={isPriority ? "eager" : "lazy"}
          decoding={isPriority ? "sync" : "async"}
          fetchPriority={isPriority ? "high" : "low"}
          onLoad={() => setImgLoaded(true)}
          className={`h-full w-full object-contain mix-blend-multiply transition-all duration-300 ease-out group-hover:scale-105 ${
            imgLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </Link>

      <div className="flex flex-1 flex-col pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-body">
            {product.brand}
          </p>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
              liveStock > 0 ? "text-brand" : "text-amber-800"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                liveStock > 0 ? "bg-brand" : "bg-amber-600"
              }`}
            />
            {liveStock > 0 ? "En stock" : "Sur commande"}
          </span>
        </div>

        <Link href={href} className="mt-1">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold text-ink leading-snug group-hover:text-brand transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-3">
          <p className="text-lg font-bold text-ink tabular-nums">
            {formatMAD(product.priceTTC)}
          </p>

          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className={`mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              inCartQty > 0
                ? "liquid-glass-tinted text-white"
                : "liquid-glass-pill text-ink"
            }`}
            aria-label={`Ajouter ${product.name} au panier`}
          >
            {inCartQty > 0 ? (
              <>
                <Check className="h-4 w-4" />
                <span>Ajouté ({inCartQty})</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Ajouter</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
