"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Banknote,
  CreditCard,
  FileCheck,
  Landmark,
  RotateCcw,
  X,
  AlertCircle,
  ShoppingBag,
  MessageCircle,
  Check,
  PackageCheck,
} from "lucide-react";
import type { PaymentMethod, PosSaleRecord, ProductRecord, WebOrderStatus } from "@/lib/types";
import { DEMO_B2B_CLIENTS, useErp } from "@/lib/erp-store";
import {
  computeDocumentTotals,
  buildDocumentLine,
  formatMAD,
  roundMAD,
  validateMoroccanICE,
  buildWhatsAppUrl,
  buildClientWhatsAppUrl,
} from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";

interface PosCartItem {
  product: ProductRecord;
  qty: number;
}

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; icon: typeof Banknote }[] = [
  { id: "Espèces", label: "Espèces", icon: Banknote },
  { id: "Carte TPE", label: "Carte TPE", icon: CreditCard },
  { id: "Chèque", label: "Chèque", icon: FileCheck },
  { id: "Virement / Bon Admin", label: "Bon Admin", icon: Landmark },
];

export function PosTerminalClient() {
  const {
    products,
    getStock,
    posSales,
    webOrders,
    updateWebOrderStatus,
    completePosSale,
    resetDemoState,
  } = useErp();

  const [posTab, setPosTab] = useState<"register" | "web_pickup">("register");
  const [pickupSearch, setPickupSearch] = useState("");
  const [pickupFeedback, setPickupFeedback] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("ALL");
  const [posCart, setPosCart] = useState<PosCartItem[]>(() => {
    const p0 = products[0];
    const p1 = products[2] || products[1];
    return p0 && p1 ? [{ product: p0, qty: 1 }, { product: p1, qty: 1 }] : [];
  });

  const [clientMode, setClientMode] = useState<"walkin" | "b2b">("walkin");
  const [selectedDemoId, setSelectedDemoId] = useState(DEMO_B2B_CLIENTS[0].id);
  const [customClientName, setCustomClientName] = useState("");
  const [customClientIce, setCustomClientIce] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Espèces");
  const [cashTendered, setCashTendered] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [receiptModal, setReceiptModal] = useState<PosSaleRecord | null>(null);
  const [mobileView, setMobileView] = useState<"catalog" | "ticket">("catalog");

  const webPickups = useMemo(() => {
    const q = pickupSearch.trim().toLowerCase();
    return webOrders.filter((o) => {
      if (o.status === "ANNULEE") return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.clientName.toLowerCase().includes(q) ||
        o.clientPhone.includes(q) ||
        o.clientCity.toLowerCase().includes(q)
      );
    });
  }, [webOrders, pickupSearch]);

  const topBrands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.brand, (counts.get(p.brand) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name]) => name);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products
      .filter((p) => {
        if (selectedBrand !== "ALL" && p.brand !== selectedBrand) return false;
        if (terms.length > 0 && !terms.every((t) => p.searchText.includes(t))) {
          return false;
        }
        return true;
      })
      .slice(0, 36);
  }, [products, query, selectedBrand]);

  const lines = useMemo(
    () => posCart.map((c) => buildDocumentLine(c.product, c.qty)),
    [posCart]
  );
  const totals = useMemo(() => computeDocumentTotals(lines), [lines]);
  const numericTendered = cashTendered ? Number(cashTendered) : totals.totalTTC;
  const changeDue =
    paymentMethod === "Espèces"
      ? roundMAD(Math.max(0, numericTendered - totals.totalTTC))
      : 0;

  const dailyCA = useMemo(
    () => roundMAD(posSales.reduce((s, r) => s + r.totalTTC, 0)),
    [posSales]
  );

  const addItem = (product: ProductRecord) => {
    setErrorMsg("");
    const stock = getStock(product.id);
    const existing = posCart.find((i) => i.product.id === product.id);
    const nextQty = (existing?.qty || 0) + 1;
    if (stock < nextQty) {
      setErrorMsg(`Stock comptoir insuffisant pour ${product.sku} (${stock} restant).`);
      return;
    }
    setPosCart((prev) =>
      existing
        ? prev.map((i) =>
            i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i
          )
        : [...prev, { product, qty: 1 }]
    );
  };

  const updateQty = (productId: number, delta: number) => {
    setErrorMsg("");
    setPosCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          const avail = getStock(productId);
          if (nextQty > avail) {
            setErrorMsg(`Maximum disponible atteint (${avail} unités).`);
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter((x): x is PosCartItem => Boolean(x))
    );
  };

  const handleCheckout = () => {
    setErrorMsg("");
    if (posCart.length === 0) {
      setErrorMsg("Ajoutez au moins un article avant l'encaissement.");
      return;
    }

    let finalName = "Client Comptoir (AU COMPTANT)";
    let finalIce = "";

    if (clientMode === "b2b") {
      if (customClientName.trim()) {
        finalName = customClientName.trim();
        finalIce = customClientIce.trim();
        if (finalIce && !validateMoroccanICE(finalIce)) {
          setErrorMsg("ICE invalide : veuillez saisir 15 chiffres exacts.");
          return;
        }
      } else {
        const picked = DEMO_B2B_CLIENTS.find((c) => c.id === selectedDemoId);
        if (picked) {
          finalName = picked.name;
          finalIce = picked.ice;
        }
      }
    }

    if (paymentMethod === "Espèces" && numericTendered < totals.totalTTC) {
      setErrorMsg("Le montant reçu en espèces est inférieur au total TTC.");
      return;
    }

    const res = completePosSale({
      clientName: finalName,
      clientIce: finalIce,
      paymentMethod,
      amountTendered: numericTendered,
      items: posCart,
    });

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setReceiptModal(res.sale);
    setPosCart([]);
    setCashTendered("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.02em]">Caisse</h1>
          <p className="mt-1 text-sm text-body tabular-nums">
            Aujourd’hui : {formatMAD(dailyCA)}, {posSales.length} ticket{posSales.length > 1 ? "s" : ""}. Stock synchronisé en direct.
          </p>
        </div>
        <button type="button" onClick={resetDemoState} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-body hover:text-ink cursor-pointer">
          <RotateCcw className="h-4 w-4" />
          Réinitialiser la démo
        </button>
      </div>

      {/* POS Top Tabs: Register vs Web Order Pickup */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPosTab("register")}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-sm font-semibold cursor-pointer transition-colors ${
              posTab === "register"
                ? "bg-ink text-white"
                : "border border-line bg-white text-body hover:bg-panel"
            }`}
          >
            <CreditCard className="w-4 h-4" strokeWidth={1.75} />
            <span>Encaissement Comptoir</span>
          </button>

          <button
            type="button"
            onClick={() => setPosTab("web_pickup")}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-sm font-semibold cursor-pointer transition-colors ${
              posTab === "web_pickup"
                ? "bg-ink text-white"
                : "border border-line bg-white text-body hover:bg-panel"
            }`}
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span>Retrait Commandes Web</span>
            {webOrders.filter((o) => o.status !== "LIVREE" && o.status !== "ANNULEE").length > 0 ? (
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  posTab === "web_pickup"
                    ? "bg-white/20 text-white"
                    : "bg-brand-soft text-brand-ink"
                }`}
              >
                {webOrders.filter((o) => o.status !== "LIVREE" && o.status !== "ANNULEE").length}
              </span>
            ) : null}
          </button>
        </div>

        <span className="rounded-md border border-line bg-panel px-2.5 py-1 text-[11px] font-medium text-body">
          Caisse El Jadida
        </span>
      </div>

      {pickupFeedback ? (
        <div className="rounded-2xl border border-emerald-200 bg-brand-soft px-4 py-3 text-xs font-medium text-brand-ink flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>{pickupFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setPickupFeedback(null)}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* VIEW 2: WEB ORDERS PICKUP COUNTER */}
      {posTab === "web_pickup" ? (
        <div className="space-y-4 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink">
              Commandes web passées en ligne (Click &amp; Collect ou livraison)
            </p>
            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={pickupSearch}
                onChange={(e) => setPickupSearch(e.target.value)}
                placeholder="N° commande, client, téléphone..."
                aria-label="Rechercher une commande web pour retrait"
                className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {webPickups.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-line bg-white p-12 text-center text-xs text-body">
                Aucune commande web trouvée pour ce retrait.
              </div>
            ) : (
              webPickups.map((order) => {
                const isDelivered = order.status === "LIVREE";
                const waClientMsg = `Salam ${order.clientName}, votre commande ${order.orderNumber} est prête pour retrait au magasin RK Work El Jadida.`;
                const waClientUrl = buildClientWhatsAppUrl(order.clientPhone, waClientMsg);

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-line bg-white p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono font-bold text-ink">{order.orderNumber}</p>
                          <p className="text-[11px] text-body mt-0.5">
                            {order.createdAt.slice(0, 10)} à {order.createdAt.slice(11, 16)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                            isDelivered
                              ? "border-slate-200 bg-panel text-body"
                              : "border-brand bg-brand-soft text-brand-ink"
                          }`}
                        >
                          {order.status === "NOUVELLE"
                            ? "En attente"
                            : order.status === "CONFIRMEE_WHATSAPP"
                            ? "Confirmée WhatsApp"
                            : order.status === "EN_PREPARATION"
                            ? "En préparation"
                            : order.status === "EN_LIVRAISON"
                            ? "En livraison"
                            : "Livrée / Remise"}
                        </span>
                      </div>

                      <div className="rounded-xl border border-line bg-panel p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-ink">{order.clientName}</p>
                          <a
                            href={waClientUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                        <p className="font-mono text-body text-[11px]">{order.clientPhone}</p>
                        <p className="text-body text-[11px]">
                          {order.clientCity}{order.clientAddress ? ` (${order.clientAddress})` : ""}
                        </p>
                      </div>

                      <div className="text-xs space-y-1 pt-1">
                        <p className="font-semibold text-[11px] text-body">
                          Articles commandés ({order.items.reduce((a, b) => a + b.qty, 0)}) :
                        </p>
                        {order.items.map((it) => (
                          <div key={it.productId} className="flex justify-between text-[11px] py-0.5">
                            <span className="truncate pr-2 text-ink">
                              <strong>{it.qty}x</strong> {it.name}
                            </span>
                            <span className="font-mono text-body shrink-0 tabular-nums">
                              {formatMAD(it.lineTTC)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-line">
                      <div className="flex items-center justify-between font-bold text-sm text-ink">
                        <span>Total à encaisser :</span>
                        <span className="tabular-nums text-brand-ink">{formatMAD(order.totalTTC)}</span>
                      </div>

                      <div className="flex gap-2">
                        {!isDelivered ? (
                          <button
                            type="button"
                            onClick={() => {
                              updateWebOrderStatus(order.id, "LIVREE");
                              setPickupFeedback(
                                `Commande ${order.orderNumber} remise au client ${order.clientName} avec succès.`
                              );
                            }}
                            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer"
                          >
                            <PackageCheck className="w-4 h-4" />
                            <span>Remettre au client</span>
                          </button>
                        ) : (
                          <span className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-panel text-xs font-semibold text-body">
                            <Check className="w-4 h-4" />
                            <span>Commande déjà remise</span>
                          </span>
                        )}

                        <a
                          href={waClientUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-3.5 inline-flex items-center justify-center rounded-full border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          title="WhatsApp client"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      {/* VIEW 1: COUNTER CASH REGISTER */}
      {posTab === "register" ? (
        <>
          {/* Mobile Catalogue / Ticket Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-panel p-1 lg:hidden no-print">
            <button
              type="button"
              onClick={() => setMobileView("catalog")}
              className={`min-h-[44px] rounded-full text-xs font-bold cursor-pointer transition-colors ${
                mobileView === "catalog"
                  ? "bg-ink text-white"
                  : "text-body hover:bg-white"
              }`}
            >
              Articles ({filteredProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setMobileView("ticket")}
              className={`min-h-[44px] rounded-full text-xs font-bold cursor-pointer transition-colors ${
                mobileView === "ticket"
                  ? "bg-brand text-white"
                  : "text-body hover:bg-white"
              }`}
            >
              Ticket ({posCart.reduce((a, b) => a + b.qty, 0)} · {formatMAD(totals.totalTTC)})
            </button>
          </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start no-print">
        {/* Left: Search + Brand Filter + Hardware Grid */}
        <div
          className={`lg:col-span-7 xl:col-span-8 space-y-4 ${
            mobileView === "catalog" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un article ou scanner une référence"
                aria-label="Rechercher un article pour la caisse"
                className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-body"
              />
            </div>
          </div>

          {/* Horizontal Brand Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedBrand("ALL")}
              className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                selectedBrand === "ALL"
                  ? "bg-ink text-white"
                  : "border border-line bg-white text-body hover:bg-panel"
              }`}
            >
              Tout
            </button>
            {topBrands.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setSelectedBrand(b)}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                  selectedBrand === b
                    ? "bg-ink text-white"
                    : "border border-line bg-white text-body hover:bg-panel"
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((p) => {
              const liveStock = getStock(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={liveStock <= 0}
                  onClick={() => addItem(p)}
                  aria-label={`Ajouter ${p.name} au ticket`}
                  className="flex flex-col rounded-2xl border border-line bg-white p-3 text-left transition-colors hover:border-brand active:bg-brand-soft cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="block aspect-[4/3] w-full">
                    <Image src={p.image} alt="" width={220} height={165} className="h-full w-full object-contain" />
                  </span>
                  <span className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug">{p.name}</span>
                  <span className="mt-2 text-base font-semibold tabular-nums">{formatMAD(p.priceTTC)}</span>
                  <span className={`text-xs tabular-nums ${liveStock > 3 ? "text-body" : "text-amber-800"}`}>
                    {liveStock > 0 ? `${liveStock} en stock` : "Rupture"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: POS Checkout Dock */}
        <aside
          className={`lg:col-span-5 xl:col-span-4 rounded-2xl border border-line bg-white overflow-hidden lg:sticky lg:top-28 ${
            mobileView === "ticket" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="border-b border-line px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
                            <span className="text-base font-bold">Ticket</span>
            </div>
            <span className="text-sm text-body tabular-nums">
              {posCart.reduce((a, b) => a + b.qty, 0)} article(s)
            </span>
          </div>

          <div className="p-4 space-y-4">
            {/* Client Selector: Walk-in vs B2B ICE */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-panel p-1">
                <button
                  type="button"
                  onClick={() => setClientMode("walkin")}
                  className={`min-h-[44px] rounded-full text-xs font-semibold cursor-pointer ${
                    clientMode === "walkin"
                      ? "bg-ink text-white"
                      : "text-body hover:bg-white"
                  }`}
                >
                  Particulier
                </button>
                <button
                  type="button"
                  onClick={() => setClientMode("b2b")}
                  className={`min-h-[44px] rounded-full text-xs font-semibold cursor-pointer ${
                    clientMode === "b2b"
                      ? "bg-ink text-white"
                      : "text-body hover:bg-white"
                  }`}
                >
                  Entreprise
                </button>
              </div>

              {clientMode === "b2b" ? (
                <div className="space-y-2 rounded-2xl border border-line bg-panel p-3">
                  <label htmlFor="pos-demo-client" className="block text-[11px] font-bold text-body">
                    Compte B2B pré-enregistré (Jeu de démo)
                  </label>
                  <select
                    id="pos-demo-client"
                    value={selectedDemoId}
                    onChange={(e) => {
                      setSelectedDemoId(e.target.value);
                      setCustomClientName("");
                      setCustomClientIce("");
                    }}
                    className="w-full min-h-[44px] rounded-xl border border-line bg-white px-2.5 text-xs text-ink"
                  >
                    {DEMO_B2B_CLIENTS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.ice})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <input
                      type="text"
                      value={customClientName}
                      onChange={(e) => setCustomClientName(e.target.value)}
                      placeholder="Ou saisir société..."
                      aria-label="Raison sociale personnalisée"
                      className="w-full min-h-[44px] rounded-xl border border-line bg-white px-2.5 text-xs text-ink placeholder:text-body"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={15}
                      value={customClientIce}
                      onChange={(e) => setCustomClientIce(e.target.value.replace(/\D/g, ""))}
                      placeholder="ICE (15 chiffres)"
                      aria-label="ICE client personnalisé"
                      className="w-full min-h-[44px] rounded-xl border border-line bg-white px-2.5 text-xs text-ink placeholder:text-body tabular-nums"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {errorMsg ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            {/* Cart Lines */}
            {posCart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-panel py-8 px-4 text-center">
                <p className="text-xs font-semibold text-body">
                  Panier caisse vide
                </p>
                <p className="text-[11px] text-body mt-1">
                  Sélectionnez un article dans la grille pour démarrer un encaissement.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line max-h-60 overflow-y-auto pr-1">
                {posCart.map((item) => (
                  <li key={item.product.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[11px] text-body tabular-nums">
                        {formatMAD(item.product.priceTTC)} × {item.qty} ={" "}
                        <strong className="text-ink whitespace-nowrap">
                          {formatMAD(roundMAD(item.product.priceTTC * item.qty))}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.product.id, -1)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line text-body hover:bg-panel cursor-pointer"
                        aria-label={`Diminuer ${item.product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <span className="text-xs font-bold w-6 text-center tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.product.id, 1)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line text-body hover:bg-panel cursor-pointer"
                        aria-label={`Augmenter ${item.product.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPosCart((prev) =>
                            prev.filter((i) => i.product.id !== item.product.id)
                          )
                        }
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-body hover:text-red-600 cursor-pointer"
                        aria-label={`Retirer ${item.product.name}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Payment Mode & Tendered */}
            <div className="space-y-2.5 pt-2 border-t border-line">
              <p className="text-xs font-bold text-ink">Mode de règlement</p>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? "border-slate-900 bg-ink text-white"
                          : "border-line bg-white text-body hover:bg-panel"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === "Espèces" ? (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="pos-tendered" className="block text-[11px] font-semibold text-body mb-1">
                        Montant reçu (DH)
                      </label>
                      <input
                        id="pos-tendered"
                        type="number"
                        min={0}
                        step="10"
                        value={cashTendered}
                        onChange={(e) => setCashTendered(e.target.value)}
                        placeholder={String(Math.ceil(totals.totalTTC))}
                        className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-body tabular-nums"
                      />
                    </div>
                    <div className="rounded-xl border border-line bg-panel px-3 py-2 flex flex-col justify-center">
                      <span className="text-[11px] text-body">Monnaie à rendre</span>
                      <span className="text-sm font-bold text-brand-ink tabular-nums">
                        {formatMAD(changeDue)}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCashTendered(String(Math.ceil(totals.totalTTC)))}
                      className="min-h-[44px] rounded-full border border-line bg-white px-3 text-[11px] font-semibold text-ink hover:bg-panel cursor-pointer"
                    >
                      Exact ({Math.ceil(totals.totalTTC)} DH)
                    </button>
                    {[100, 200, 500, 1000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          const roundedTarget = Math.ceil(totals.totalTTC / v) * v;
                          setCashTendered(String(roundedTarget || v));
                        }}
                        className="min-h-[44px] rounded-full border border-line bg-white px-2.5 text-[11px] font-semibold text-body hover:bg-panel cursor-pointer"
                      >
                        {v} DH
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Fiscal Totals & Checkout Button */}
            <div className="rounded-2xl border border-line bg-panel p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-body">
                <span>Total HT</span>
                <span className="tabular-nums">{formatMAD(totals.totalHT)}</span>
              </div>
              <div className="flex justify-between text-body">
                <span>TVA 20%</span>
                <span className="tabular-nums">{formatMAD(totals.totalTVA)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-line text-base font-bold text-ink">
                <span>Net à payer TTC</span>
                <span className="tabular-nums">{formatMAD(totals.totalTTC)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
              <span>Encaisser &amp; Déduire du stock</span>
            </button>
          </div>

          {/* Recent POS Tickets */}
          <div className="border-t border-line bg-panel p-4 space-y-2">
            <p className="text-xs font-bold text-ink">
              Derniers tickets comptoir ({posSales.length})
            </p>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {posSales.slice(0, 5).map((sale) => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => setReceiptModal(sale)}
                  className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-full border border-line bg-white px-3 py-2 text-left text-xs hover:border-ink cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-ink">{sale.ticketNumber}</p>
                    <p className="text-[11px] text-body truncate">{sale.clientName}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-ink tabular-nums">
                      {formatMAD(sale.totalTTC)}
                    </p>
                    <p className="text-[10px] text-body">{sale.paymentMethod}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  ) : null}

      {/* 80mm Thermal Receipt / Facture Comptoir Modal */}
      {receiptModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket de caisse 80mm"
        >
          <div className="w-full max-w-md rounded-xl border border-line bg-white overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line no-print">
              <span className="text-sm font-bold text-ink">
                Ticket 80mm · {receiptModal.ticketNumber}
              </span>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-body hover:bg-panel cursor-pointer"
                aria-label="Fermer le ticket"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 text-xs text-ink space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="text-center border-b border-dashed border-line pb-3 space-y-1">
                <p className="text-sm font-bold">{RK_WORK_INFO.legalName}</p>
                <p>{RK_WORK_INFO.storeAddress}</p>
                <p>Tél : {RK_WORK_INFO.phoneGsm} / {RK_WORK_INFO.phoneFixed}</p>
                <p className="text-[11px] text-body">
                  RC: {RK_WORK_INFO.rc} · ICE: {RK_WORK_INFO.ice}
                </p>
                <p className="text-[11px] text-body">
                  IF: {RK_WORK_INFO.ifFiscal} · TP: {RK_WORK_INFO.patente} · CNSS: {RK_WORK_INFO.cnss}
                </p>
              </div>

              <div className="space-y-0.5 text-[11px]">
                <p>Ticket : <strong>{receiptModal.ticketNumber}</strong></p>
                <p>Date : {new Date(receiptModal.createdAt).toLocaleString("fr-MA")}</p>
                <p>Client : {receiptModal.clientName}</p>
                {receiptModal.clientIce ? <p>ICE Client : {receiptModal.clientIce}</p> : null}
                <p>Règlement : {receiptModal.paymentMethod}</p>
              </div>

              <div className="border-y border-dashed border-line py-2.5 space-y-2">
                {receiptModal.lines.map((line) => (
                  <div key={line.productId} className="flex justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-sans font-semibold text-ink">{line.name}</p>
                      <p className="text-[11px] text-body">
                        {line.qty} × {formatMAD(line.unitPriceTTC)} (Gar. {line.warrantyMonths}m)
                      </p>
                    </div>
                    <span className="font-bold shrink-0 tabular-nums">
                      {formatMAD(line.lineTTC)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Total HT</span>
                  <span className="tabular-nums">{formatMAD(receiptModal.totalHT)}</span>
                </div>
                <div className="flex justify-between">
                  <span>TVA 20%</span>
                  <span className="tabular-nums">{formatMAD(receiptModal.totalTVA)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-line">
                  <span>TOTAL TTC</span>
                  <span className="tabular-nums">{formatMAD(receiptModal.totalTTC)}</span>
                </div>
                <div className="flex justify-between text-body pt-1">
                  <span>Reçu</span>
                  <span className="tabular-nums">{formatMAD(receiptModal.amountTendered)}</span>
                </div>
                <div className="flex justify-between text-body">
                  <span>Rendu</span>
                  <span className="tabular-nums">{formatMAD(receiptModal.changeDue)}</span>
                </div>
              </div>

              <p className="text-center text-[11px] text-body pt-2 border-t border-dashed border-line">
                Retour accepté sous {RK_WORK_INFO.returnPolicyDays} jours dans l&apos;emballage d&apos;origine. Merci de votre confiance.
              </p>
            </div>

            <div className="border-t border-line bg-panel px-4 py-3 flex flex-wrap items-center gap-2.5 no-print">
              <a
                href={buildWhatsAppUrl(
                  `*Ticket de Caisse — RK Work El Jadida*\n` +
                    `Ticket N° : ${receiptModal.ticketNumber}\n` +
                    `Date : ${new Date(receiptModal.createdAt).toLocaleString("fr-MA")}\n` +
                    `Client : ${receiptModal.clientName}\n` +
                    `Règlement : ${receiptModal.paymentMethod}\n` +
                    `Total TTC : ${formatMAD(receiptModal.totalTTC)}\n` +
                    `Merci de votre visite chez RK Work.`,
                  RK_WORK_INFO.whatsappDigits
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                <span>Ticket WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-black cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.75} />
                <span>Imprimer 80mm</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="min-h-[44px] px-4 rounded-full border border-line bg-white text-xs font-semibold text-body hover:bg-panel cursor-pointer"
              >
                Nouvelle Vente
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
