"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, Menu, X, Phone } from "lucide-react";
import { useErp } from "@/lib/erp-store";
import { RK_WORK_INFO } from "@/lib/store-info";

const NAV_ITEMS = [
  { href: "/boutique", label: "Produits" },
  { href: "/a-propos", label: "Le magasin" },
  { href: "/contact", label: "Contact" },
] as const;

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center min-h-[44px]" aria-label="RK Work, accueil">
      <Image
        src={RK_WORK_INFO.logoLocal}
        alt="RK Work"
        width={148}
        height={31}
        priority
        className="h-7 sm:h-8 w-auto object-contain"
      />
    </Link>
  );
}

const iconButton =
  "min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-ink bg-slate-900/[0.04] hover:bg-slate-900/[0.08] border border-slate-900/[0.06] transition-colors cursor-pointer";

export function Header({ onOpenSearch }: { onOpenSearch: () => void }) {
  const pathname = usePathname();
  const { cartCount, openCart } = useErp();
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-2.5 sm:px-6 lg:px-8 no-print pointer-events-none">
      <div className="pointer-events-auto mx-auto flex h-16 max-w-7xl items-center gap-3 rounded-full px-4 sm:px-5 lg:h-[68px] liquid-glass-regular">
        <Logo />

        <nav className="ml-6 hidden items-center gap-1.5 lg:flex" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[15px] font-medium transition-all ${
                isActive(item.href)
                  ? "bg-ink/90 text-white shadow-sm"
                  : "text-body hover:bg-slate-900/[0.05] hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden min-h-[44px] w-64 items-center justify-between gap-2.5 rounded-full bg-slate-900/[0.04] hover:bg-slate-900/[0.08] border border-slate-900/[0.06] px-4 text-left text-sm text-body transition-colors cursor-pointer md:inline-flex"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4 text-ink/70" strokeWidth={1.75} />
              <span>Rechercher un produit</span>
            </span>
            <kbd className="rounded-md border border-slate-300/70 bg-white/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
              ⌘K
            </kbd>
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            className={`${iconButton} md:hidden`}
            aria-label="Rechercher un produit"
          >
            <Search className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={openCart}
            className={`${iconButton} relative`}
            aria-label={`Ouvrir le panier (${cartCount} articles)`}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white shadow-sm tabular-nums">
                {cartCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`${iconButton} lg:hidden`}
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          className="pointer-events-auto mx-auto mt-2 max-w-7xl rounded-3xl px-4 py-2 liquid-glass-regular lg:hidden"
          aria-label="Navigation mobile"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[48px] items-center border-b border-slate-200/60 text-base font-medium text-ink"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={`tel:${RK_WORK_INFO.phoneGsmTel}`}
            className="flex min-h-[48px] items-center gap-2 text-base font-medium text-brand"
          >
            <Phone className="h-4 w-4" />
            {RK_WORK_INFO.phoneGsm}
          </a>
        </nav>
      ) : null}
    </header>
  );
}

/** Header of the staff area (counter and back office): no shop navigation, no cart. */
export function StaffHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-white no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-6 sm:px-6 lg:px-8">
        <div className="w-[104px] shrink-0 sm:w-auto [&_img]:w-full sm:[&_img]:w-auto">
          <Logo />
        </div>
        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          <Link
            href="/admin"
            className="inline-flex min-h-[44px] items-center rounded-full bg-slate-900 px-4 text-xs font-semibold tracking-wide text-white hover:bg-slate-800"
          >
            Admin · Management
          </Link>
        </div>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-body hover:text-ink sm:ml-auto"
        >
          <span className="hidden sm:inline">Retour au site</span>
          <span className="sm:hidden">Site</span>
        </Link>
      </div>
    </header>
  );
}
