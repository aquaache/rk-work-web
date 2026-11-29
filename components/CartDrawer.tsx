"use client";

import React, { useEffect, useRef, useState } from "react";
import { useModalBehavior } from "@/lib/use-modal-behavior";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
  Printer,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
  Store,
  ChevronLeft,
} from "lucide-react";
import { useErp } from "@/lib/erp-store";
import type { WebOrderRecord } from "@/lib/types";
import { formatMAD } from "@/lib/fiscal";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    closeCart,
    updateCartQty,
    removeFromCart,
    cartTotalTTC,
    createWebOrder,
    confirmWebOrderWhatsApp,
  } = useErp();

  const [step, setStep] = useState<"cart" | "checkout" | "confirmed">("cart");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("El Jadida");
  const [address, setAddress] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<WebOrderRecord | null>(null);
  const [whatsAppUrl, setWhatsAppUrl] = useState("");
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const resetAndClose = () => {
    setStep("cart");
    setConfirmedOrder(null);
    setWhatsAppUrl("");
    setErrorMsg("");
    closeCart();
  };

  useEffect(() => {
    if (!cartOpen) {
      setStep("cart");
      setConfirmedOrder(null);
      setWhatsAppUrl("");
      setErrorMsg("");
    }
  }, [cartOpen]);

  useModalBehavior({
    isOpen: cartOpen,
    onClose: resetAndClose,
    initialFocusRef: closeBtnRef,
  });

  if (!cartOpen) return null;

  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      setErrorMsg("Veuillez renseigner votre nom complet et votre numéro de téléphone.");
      return;
    }
    if (!address.trim()) {
      setErrorMsg("Veuillez indiquer votre adresse pour la livraison ou le retrait.");
      return;
    }

    setErrorMsg("");

    const res = createWebOrder({
      clientName: fullName.trim(),
      clientPhone: phone.trim(),
      clientCity: city.trim() || "El Jadida",
      clientAddress: address.trim(),
      orderType: "cod",
    });

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setConfirmedOrder(res.order);
    setWhatsAppUrl(res.whatsAppUrl);
    setStep("confirmed");

    // Automatic redirection to WhatsApp
    try {
      if (typeof window !== "undefined") {
        window.open(res.whatsAppUrl, "_blank", "noopener,noreferrer");
        confirmWebOrderWhatsApp(res.order.id);
      }
    } catch {
      // Browser popup blocker fallback: user can tap the prominent WhatsApp button
    }
  };

  const handleWhatsAppClick = () => {
    if (confirmedOrder) {
      confirmWebOrderWhatsApp(confirmedOrder.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-sm transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Panier et commande"
    >
      <div className="fixed inset-0" onClick={resetAndClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col liquid-glass-regular border-l border-white/70 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/70 bg-white/40">
          <div className="flex items-center gap-2">
            {step === "checkout" ? (
              <button
                type="button"
                onClick={() => setStep("cart")}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-panel cursor-pointer text-body hover:text-ink -ml-2"
                aria-label="Retour au panier"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : null}
            <h2 className="text-base font-bold text-ink">
              {step === "cart"
                ? `Mon Panier (${totalItemsCount})`
                : step === "checkout"
                ? "Vos coordonnées"
                : "Confirmation de commande"}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={resetAndClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line text-body hover:bg-panel hover:text-ink cursor-pointer transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {cart.length === 0 && step !== "confirmed" ? (
            <div className="py-20 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-panel text-body mb-4">
                <ShoppingBag className="h-8 w-8 text-slate-400" />
              </div>
              <p className="text-base font-bold text-ink mb-1.5">
                Votre panier est vide
              </p>
              <p className="text-sm text-body mb-6 max-w-xs mx-auto">
                Explorez notre catalogue de matériel informatique et réseaux.
              </p>
              <Link
                href="/boutique"
                onClick={resetAndClose}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full liquid-glass-tinted px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                <span>Découvrir le catalogue</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : step === "cart" ? (
            <ul className="divide-y divide-line">
              {cart.map((item) => (
                <li key={item.productId} className="py-4 flex gap-3.5">
                  <div className="relative h-20 w-20 shrink-0 rounded-xl border border-line bg-panel p-1.5">
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/produit/${item.slug}`}
                      onClick={resetAndClose}
                      className="text-sm font-semibold text-ink line-clamp-2 hover:text-brand transition-colors"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-body mt-0.5">
                      {item.brand} · <span className="font-mono">{item.sku}</span>
                    </p>
                    <p className="text-base font-bold text-ink tabular-nums mt-1.5">
                      {formatMAD(item.priceTTC)}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-slate-200/90 bg-white/95 shadow-xs overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-body hover:bg-slate-100 hover:text-ink cursor-pointer transition-colors"
                          aria-label={`Diminuer la quantité de ${item.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-body hover:bg-slate-100 hover:text-ink cursor-pointer transition-colors"
                          aria-label={`Augmenter la quantité de ${item.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-body hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                        aria-label={`Supprimer ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : step === "checkout" ? (
            <form id="rk-checkout-form" onSubmit={handleConfirm} className="space-y-4">
              {errorMsg ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              ) : null}

              <div>
                <label htmlFor="rk-name" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                  Nom complet *
                </label>
                <input
                  id="rk-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Karim Benali"
                  className="w-full min-h-[48px] rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-body focus:border-slate-900 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="rk-phone" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                  Téléphone / WhatsApp *
                </label>
                <input
                  id="rk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 XX XX XX XX"
                  className="w-full min-h-[48px] rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-body focus:border-slate-900 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="rk-city" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                  Ville *
                </label>
                <input
                  id="rk-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="El Jadida, Casablanca, Rabat..."
                  className="w-full min-h-[48px] rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-body focus:border-slate-900 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="rk-address" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                  Adresse de livraison ou précision retrait *
                </label>
                <textarea
                  id="rk-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Quartier, avenue, bâtiment ou 'Retrait au magasin d'El Jadida'..."
                  className="w-full rounded-xl border border-line bg-white p-3 text-sm text-ink placeholder:text-body focus:border-slate-900 focus:outline-none transition-colors"
                />
              </div>

              {/* Order Conditions Box */}
              <div className="rounded-2xl border border-line bg-panel p-4 text-xs space-y-1">
                <p className="font-bold text-ink flex items-center gap-1.5">
                  <Store className="h-4 w-4 text-brand" />
                  Paiement à la livraison ou retrait magasin
                </p>
                <p className="text-body pl-5.5">
                  Retrait immédiat au magasin d&apos;El Jadida ou livraison express partout au Maroc.
                </p>
              </div>
            </form>
          ) : (
            /* Confirmation / Thank You View (Rendered on the SAME page inside drawer) */
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-950">
                    Commande enregistrée · <span className="font-mono">{confirmedOrder?.orderNumber}</span>
                  </p>
                  <p className="text-xs text-emerald-800 font-medium leading-relaxed">
                    Stock magasin actualisé (articles déduits). Commande transmise automatiquement au système de gestion RK Work.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-panel p-4 space-y-3">
                <div className="flex items-center justify-between text-xs border-b border-line pb-2 font-bold text-ink uppercase tracking-wider">
                  <span>Articles commandés</span>
                  <span>{confirmedOrder?.items.reduce((a, b) => a + b.qty, 0)} article(s)</span>
                </div>
                <ul className="divide-y divide-line text-xs">
                  {confirmedOrder?.items.map((it) => (
                    <li key={it.productId} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="line-clamp-1 flex-1 text-ink font-medium">
                        {it.qty}x {it.name}
                      </span>
                      <span className="font-bold text-ink tabular-nums shrink-0">
                        {formatMAD(it.lineTTC)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-line pt-2.5 text-xs flex justify-between font-bold text-ink">
                  <span className="text-sm">Total de la commande :</span>
                  <span className="tabular-nums text-base text-brand">
                    {formatMAD(confirmedOrder?.totalTTC ?? 0)}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-white p-3.5 text-xs text-body space-y-1">
                <p className="font-bold text-ink">Coordonnées client & livraison :</p>
                <p className="text-ink font-medium">{confirmedOrder?.clientName} · {confirmedOrder?.clientPhone}</p>
                <p>{confirmedOrder?.clientCity}{confirmedOrder?.clientAddress ? ` (${confirmedOrder.clientAddress})` : ""}</p>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="min-h-[50px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white hover:bg-brand-hover shadow-sm transition-all"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Ouvrir WhatsApp pour le suivi</span>
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-panel cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimer le bon de commande</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer: Single Price Total Only (No HT, No TVA) */}
        {cart.length > 0 && step !== "confirmed" ? (
          <div className="border-t border-slate-200/70 bg-white/75 p-5 space-y-3">
            <div className="flex items-center justify-between text-base">
              <span className="font-bold text-ink">Total :</span>
              <span className="text-xl font-extrabold text-ink tabular-nums">
                {formatMAD(cartTotalTTC)}
              </span>
            </div>

            {step === "cart" ? (
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-full liquid-glass-tinted px-4 py-3 text-sm font-bold text-white cursor-pointer"
              >
                <span>Commander ({formatMAD(cartTotalTTC)})</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep("cart")}
                  className="min-h-[48px] px-5 rounded-full border border-line bg-white/95 text-sm font-semibold text-body hover:bg-white hover:text-ink cursor-pointer transition-colors"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  form="rk-checkout-form"
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full liquid-glass-tinted px-4 py-3 text-sm font-bold text-white cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirmer la commande</span>
                </button>
              </div>
            )}
          </div>
        ) : step === "confirmed" ? (
          <div className="border-t border-slate-200/70 bg-white/75 p-5">
            <button
              type="button"
              onClick={resetAndClose}
              className="min-h-[48px] w-full rounded-full bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Continuer mes achats
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
