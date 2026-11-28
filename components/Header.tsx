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
  { href: "/erp", label: "Caisse & Gestion" },
] as const;

const STAFF_ITEMS = [
  { href: "/pos", label: "Caisse POS" },
  { href: "/erp", label: "Gestion ERP" },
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
  "min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-ink hover:bg-panel transition-colors cursor-pointer";

export function Header({ onOpenSearch }: { onOpenSearch: () => void }) {
  const pathname = usePathname();
  const { cartCount, openCart } = useErp();
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-white no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <Logo />

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-[15px] font-medium transition-colors ${
                isActive(item.href) ? "bg-panel text-ink" : "text-body hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden min-h-[44px] w-64 items-center gap-2.5 rounded-full bg-panel px-4 text-left text-sm text-body hover:bg-[#eaecea] cursor-pointer md:inline-flex"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
            <span>Rechercher un produit</span>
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
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand px-1 text-xs font-semibold text-white tabular-nums">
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
        <nav className="border-t border-line bg-white px-4 py-2 lg:hidden" aria-label="Navigation mobile">
          {[...NAV_ITEMS, ...STAFF_ITEMS].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[48px] items-center border-b border-line text-base font-medium"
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
        <nav className="ml-auto flex items-center rounded-full bg-panel p-1 sm:ml-0" aria-label="Espace équipe">
          {STAFF_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-full px-3 text-sm font-semibold sm:px-4 ${
                pathname === item.href ? "bg-white text-ink shadow-sm" : "text-body"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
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
