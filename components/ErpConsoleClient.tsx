"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  FileText,
  Package,
  FileSpreadsheet,
  Plus,
  ArrowRight,
  Lock,
  RotateCcw,
  Download,
  Printer,
  CheckCircle2,
  AlertCircle,
  Search,
  X,
  ShoppingBag,
  MessageCircle,
  Phone,
  Truck,
  Check,
  Eye,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import type { DocStage, ErpDocument, PaymentMethod, WebOrderRecord, WebOrderStatus } from "@/lib/types";
import { DEMO_B2B_CLIENTS, useErp } from "@/lib/erp-store";
import {
  buildSage100Csv,
  formatMAD,
  roundMAD,
  validateMoroccanICE,
  buildClientWhatsAppUrl,
} from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";

type ErpTab = "orders" | "pipeline" | "stock" | "sage";

const ORDER_STATUS_LABELS: Record<WebOrderStatus, string> = {
  NOUVELLE: "En attente WhatsApp",
  CONFIRMEE_WHATSAPP: "Confirmée WhatsApp",
  EN_PREPARATION: "En préparation",
  EN_LIVRAISON: "En livraison",
  LIVREE: "Livrée",
  ANNULEE: "Annulée",
};

const ORDER_STATUS_BADGES: Record<WebOrderStatus, string> = {
  NOUVELLE: "border-amber-200 bg-amber-50 text-amber-900",
  CONFIRMEE_WHATSAPP: "border-emerald-200 bg-brand-soft text-brand-ink",
  EN_PREPARATION: "border-blue-200 bg-blue-50 text-blue-900",
  EN_LIVRAISON: "border-indigo-200 bg-indigo-50 text-indigo-900",
  LIVREE: "border-slate-200 bg-panel text-ink",
  ANNULEE: "border-red-200 bg-red-50 text-red-700",
};

const STAGE_LABELS: Record<DocStage, string> = {
  DEVIS: "Devis",
  BC: "Bon de Commande",
  BL: "Bon de Livraison",
  FACTURE: "Facture ICE",
  AVOIR: "Facture d'Avoir",
};

const STAGE_BADGES: Record<DocStage, string> = {
  DEVIS: "border-line bg-panel text-ink",
  BC: "border-sky-200 bg-sky-50 text-sky-800",
  BL: "border-amber-200 bg-amber-50 text-amber-800",
  FACTURE: "border-emerald-200 bg-brand-soft text-brand-ink",
  AVOIR: "border-red-200 bg-red-50 text-red-700",
};

export function ErpConsoleClient() {
  const {
    products,
    getStock,
    documents,
    webOrders,
    createDevis,
    createWebOrder,
    confirmWebOrderWhatsApp,
    updateWebOrderStatus,
    convertWebOrderToBL,
    cancelWebOrderAndRestock,
    advanceDocumentStage,
    createAvoirFromFacture,
    markDocumentPaid,
    resetDemoState,
  } = useErp();

  const [activeTab, setActiveTab] = useState<ErpTab>("orders");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<"ALL" | WebOrderStatus>("ALL");
  const [previewOrder, setPreviewOrder] = useState<WebOrderRecord | null>(null);

  const [stageFilter, setStageFilter] = useState<"ALL" | DocStage>("ALL");
  const [docSearch, setDocSearch] = useState("");
  const [stockSearch, setStockSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [newDevisOpen, setNewDevisOpen] = useState(false);
  const [clientId, setClientId] = useState(DEMO_B2B_CLIENTS[0].id);
  const [tenderRef, setTenderRef] = useState("");
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id ?? 0);
  const [selectedQty, setSelectedQty] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Virement / Bon Admin");

  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);

  const orderStats = useMemo(() => {
    let pendingWa = 0;
    let confirmedWa = 0;
    let inDelivery = 0;
    let delivered = 0;
    let totalVal = 0;
    for (const o of webOrders) {
      if (o.status === "NOUVELLE") pendingWa += 1;
      else if (o.status === "CONFIRMEE_WHATSAPP") confirmedWa += 1;
      else if (o.status === "EN_PREPARATION" || o.status === "EN_LIVRAISON") inDelivery += 1;
      else if (o.status === "LIVREE") delivered += 1;
      if (o.status !== "ANNULEE") totalVal += o.totalTTC;
    }
    return {
      totalCount: webOrders.length,
      pendingWa,
      confirmedWa,
      inDelivery,
      delivered,
      totalVal: roundMAD(totalVal),
    };
  }, [webOrders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return webOrders.filter((o) => {
      if (orderFilter !== "ALL" && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.clientName.toLowerCase().includes(q) ||
        o.clientPhone.includes(q) ||
        o.clientCity.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q))
      );
    });
  }, [webOrders, orderFilter, orderSearch]);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return documents.filter((d) => {
      if (stageFilter !== "ALL" && d.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        d.number.toLowerCase().includes(q) ||
        d.clientName.toLowerCase().includes(q) ||
        d.clientIce.includes(q) ||
        (d.tenderRef || "").toLowerCase().includes(q)
      );
    });
  }, [documents, stageFilter, docSearch]);

  const stockStats = useMemo(() => {
    let totalUnits = 0;
    let totalValTTC = 0;
    let lowCount = 0;
    for (const p of products) {
      const qty = getStock(p.id);
      totalUnits += qty;
      totalValTTC += qty * p.priceTTC;
      if (qty <= 4) lowCount += 1;
    }
    const totalValHT = roundMAD(totalValTTC / 1.2);
    return {
      totalUnits,
      totalValTTC: roundMAD(totalValTTC),
      totalValHT,
      lowCount,
    };
  }, [products, getStock]);

  const filteredStock = useMemo(() => {
    const terms = stockSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products
      .filter((p) => {
        const qty = getStock(p.id);
        if (lowStockOnly && qty > 4) return false;
        if (terms.length > 0 && !terms.every((t) => p.searchText.includes(t))) return false;
        return true;
      })
      .slice(0, 60);
  }, [products, stockSearch, lowStockOnly, getStock]);

  const sageJournalLines = useMemo(() => {
    const posted = documents.filter((d) => d.stage === "FACTURE" || d.stage === "AVOIR");
    let debitSum = 0;
    let creditSum = 0;
    const entries: {
      date: string;
      piece: string;
      compte: string;
      client: string;
      ice: string;
      libelle: string;
      debit: number;
      credit: number;
    }[] = [];

    for (const doc of posted) {
      const date = doc.createdAt.slice(0, 10);
      const isAvoir = doc.stage === "AVOIR";
      const d1 = isAvoir ? 0 : doc.totalTTC;
      const c1 = isAvoir ? doc.totalTTC : 0;
      const d2 = isAvoir ? doc.totalHT : 0;
      const c2 = isAvoir ? 0 : doc.totalHT;
      const d3 = isAvoir ? doc.totalTVA : 0;
      const c3 = isAvoir ? 0 : doc.totalTVA;

      debitSum += d1 + d2 + d3;
      creditSum += c1 + c2 + c3;

      entries.push(
        {
          date,
          piece: doc.number,
          compte: "411100",
          client: doc.clientName,
          ice: doc.clientIce,
          libelle: `${isAvoir ? "Avoir" : "Facture"} ${doc.number}`,
          debit: d1,
          credit: c1,
        },
        {
          date,
          piece: doc.number,
          compte: "711100",
          client: doc.clientName,
          ice: doc.clientIce,
          libelle: `Vente Matériel IT HT`,
          debit: d2,
          credit: c2,
        },
        {
          date,
          piece: doc.number,
          compte: "445500",
          client: doc.clientName,
          ice: doc.clientIce,
          libelle: `TVA Facturée 20%`,
          debit: d3,
          credit: c3,
        }
      );
    }

    return {
      entries,
      debitSum: roundMAD(debitSum),
      creditSum: roundMAD(creditSum),
      balanced: roundMAD(debitSum) === roundMAD(creditSum),
    };
  }, [documents]);

  const handleCreateDevis = (e: React.FormEvent) => {
    e.preventDefault();
    const client = DEMO_B2B_CLIENTS.find((c) => c.id === clientId) || DEMO_B2B_CLIENTS[0];
    const prod = products.find((p) => p.id === Number(selectedProdId)) || products[0];
    if (!prod || !validateMoroccanICE(client.ice)) {
      setFeedback({ type: "err", text: "Client ICE ou produit invalide." });
      return;
    }
    const created = createDevis({
      clientName: client.name,
      clientIce: client.ice,
      clientCity: client.city,
      tenderRef: tenderRef || undefined,
      paymentMethod,
      items: [{ product: prod, qty: Math.max(1, selectedQty) }],
      isDemoFixture: false,
    });
    setFeedback({
      type: "ok",
      text: `Devis ${created.number} créé (${formatMAD(created.totalTTC)} TTC).`,
    });
    setNewDevisOpen(false);
    setTenderRef("");
  };

  const handleAdvance = (doc: ErpDocument) => {
    const res = advanceDocumentStage(doc.id);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error });
      return;
    }
    setFeedback({
      type: "ok",
      text: `${doc.number} converti en ${STAGE_LABELS[res.doc.stage]} (${res.doc.number})${
        res.doc.stage === "BL" ? " — stock déduit automatiquement." : ""
      }`,
    });
  };

  const handleAvoir = (doc: ErpDocument) => {
    const res = createAvoirFromFacture(doc.id);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error });
      return;
    }
    setFeedback({
      type: "ok",
      text: `Avoir ${res.doc.number} émis pour ${doc.number} — stock réintégré et écriture inversée.`,
    });
  };

  const handleDownloadSageCsv = () => {
    const csv = buildSage100Csv(documents);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rk-work-sage100-journal-ventes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({
      type: "ok",
      text: "Export CSV Sage 100 Comptabilité généré (encodage UTF-8 BOM).",
    });
  };

  const totalBilledTTC = useMemo(
    () =>
      roundMAD(
        documents
          .filter((d) => d.stage === "FACTURE")
          .reduce((s, d) => s + d.totalTTC, 0) -
          documents
            .filter((d) => d.stage === "AVOIR")
            .reduce((s, d) => s + d.totalTTC, 0)
      ),
    [documents]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.02em]">Gestion commerciale</h1>
          <p className="mt-1 text-sm text-body tabular-nums">
            Commandes web : {orderStats.totalCount} ({formatMAD(orderStats.totalVal)} TTC) · Facturé B2B : {formatMAD(totalBilledTTC)} TTC · Stock : {formatMAD(stockStats.totalValHT)} HT.
          </p>
        </div>
        <button type="button" onClick={resetDemoState} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-body hover:text-ink cursor-pointer">
          <RotateCcw className="h-4 w-4" />
          Réinitialiser la démo
        </button>
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === "orders"
                ? "bg-ink text-white"
                : "border border-line bg-white text-body hover:bg-panel"
            }`}
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span>Commandes Web</span>
            {webOrders.length > 0 ? (
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  activeTab === "orders" ? "bg-white/20 text-white" : "bg-brand-soft text-brand-ink"
                }`}
              >
                {webOrders.length}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("pipeline")}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === "pipeline"
                ? "bg-ink text-white"
                : "border border-line bg-white text-body hover:bg-panel"
            }`}
          >
            <FileText className="w-4 h-4" strokeWidth={1.75} />
            <span>Documents B2B</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("stock")}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === "stock"
                ? "bg-ink text-white"
                : "border border-line bg-white text-body hover:bg-panel"
            }`}
          >
            <Package className="w-4 h-4" strokeWidth={1.75} />
            <span>Stock &amp; Inventaire</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("sage")}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === "sage"
                ? "bg-ink text-white"
                : "border border-line bg-white text-body hover:bg-panel"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" strokeWidth={1.75} />
            <span>Comptabilité Sage 100</span>
          </button>
        </div>

        <span className="rounded-md border border-line bg-panel px-2.5 py-1 text-[11px] font-medium text-body">
          Synchronisé temps réel
        </span>
      </div>

      {feedback ? (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 no-print ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-brand-soft text-brand-ink"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded cursor-pointer"
            aria-label="Fermer la notification"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      ) : null}

      {/* TAB 0: COMMANDES WEB & CLIENTS */}
      {activeTab === "orders" ? (
        <div className="space-y-6 no-print">
          {/* Top KPI Metrics Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-line bg-white p-4 space-y-1">
              <p className="text-xs font-semibold text-body">Total commandes</p>
              <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                {orderStats.totalCount}
              </p>
              <p className="text-[11px] text-body tabular-nums">
                Volume : {formatMAD(orderStats.totalVal)} TTC
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-amber-900">En attente WhatsApp</p>
              <p className="text-2xl font-bold tracking-tight text-amber-900 tabular-nums">
                {orderStats.pendingWa}
              </p>
              <p className="text-[11px] text-amber-800">
                À confirmer avec le client
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-brand-soft/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-brand-ink">Confirmées WhatsApp</p>
              <p className="text-2xl font-bold tracking-tight text-brand-ink tabular-nums">
                {orderStats.confirmedWa}
              </p>
              <p className="text-[11px] text-brand-ink">
                Stock déduit, prêtes à préparer
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-4 space-y-1">
              <p className="text-xs font-semibold text-body">En cours / Livrées</p>
              <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
                {orderStats.inDelivery} <span className="text-sm font-normal text-body">/ {orderStats.delivered}</span>
              </p>
              <p className="text-[11px] text-body">
                {orderStats.inDelivery} en route, {orderStats.delivered} clôturées
              </p>
            </div>
          </div>

          {/* Search + Filters Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  "ALL",
                  "NOUVELLE",
                  "CONFIRMEE_WHATSAPP",
                  "EN_PREPARATION",
                  "EN_LIVRAISON",
                  "LIVREE",
                  "ANNULEE",
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                    orderFilter === st
                      ? "bg-brand text-white"
                      : "border border-line bg-white text-body hover:bg-panel"
                  }`}
                >
                  {st === "ALL" ? "Toutes" : ORDER_STATUS_LABELS[st]}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search
                className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="N° commande, client, téléphone, ville..."
                aria-label="Rechercher une commande"
                className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body"
              />
            </div>
          </div>

          {/* Orders Desktop Table (hidden < md) */}
          <div className="hidden md:block rounded-2xl border border-line bg-white overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-panel text-[11px] font-semibold text-body uppercase tracking-wider">
                  <th className="py-3 px-4">Commande</th>
                  <th className="py-3 px-4">Client &amp; Contact</th>
                  <th className="py-3 px-4">Ville &amp; Destination</th>
                  <th className="py-3 px-4">Matériel commandé</th>
                  <th className="py-3 px-4 text-right">Total TTC</th>
                  <th className="py-3 px-4">Statut Stock</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-body">
                      Aucune commande trouvée pour ces critères.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const waClientMsg = `Salam ${order.clientName}, c'est l'équipe RK Work El Jadida concernant votre commande ${order.orderNumber}. Votre commande est bien enregistrée et le stock est réservé.`;
                    const waClientUrl = buildClientWhatsAppUrl(order.clientPhone, waClientMsg);

                    return (
                      <tr key={order.id} className="hover:bg-panel/50 transition-colors">
                        <td className="py-3.5 px-4 align-top">
                          <p className="font-mono font-bold text-ink">{order.orderNumber}</p>
                          <p className="text-[11px] text-body mt-0.5">
                            {order.createdAt.slice(0, 10)} · {order.createdAt.slice(11, 16)}
                          </p>
                          <span className="inline-block mt-1 rounded bg-panel px-1.5 py-0.5 text-[10px] font-medium text-body border border-line">
                            {order.orderType === "cod" ? "Paiement livraison" : "Devis B2B"}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <p className="font-semibold text-ink">{order.clientName}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[11px] text-body">{order.clientPhone}</span>
                            <a
                              href={waClientUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-600 hover:text-emerald-700"
                              title="Discuter sur WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" strokeWidth={2} />
                            </a>
                          </div>
                          {order.clientIce ? (
                            <p className="text-[10px] text-body font-mono mt-0.5">ICE : {order.clientIce}</p>
                          ) : null}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <p className="font-semibold text-ink">{order.clientCity}</p>
                          <p className="text-[11px] text-body max-w-xs truncate mt-0.5">
                            {order.clientAddress || "Retrait en magasin"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1 max-w-xs">
                            {order.items.map((it) => (
                              <div key={it.productId} className="text-[11px] flex items-center justify-between gap-2">
                                <span className="truncate text-ink">
                                  <strong className="text-body font-bold">{it.qty}x</strong> {it.name}
                                </span>
                                <span className="font-mono text-body shrink-0">{it.sku}</span>
                              </div>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 align-top text-right tabular-nums">
                          <p className="font-bold text-ink text-sm">{formatMAD(order.totalTTC)}</p>
                          <p className="text-[10px] text-body font-sans">Dont TVA {formatMAD(order.totalTVA)}</p>
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          {order.stockDeducted ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-ink">
                              <Check className="w-3 h-3" strokeWidth={2.5} />
                              <span>Déduit (-{order.items.reduce((a, b) => a + b.qty, 0)})</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-panel px-2.5 py-0.5 text-[11px] font-medium text-body">
                              <span>Non déduit</span>
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              ORDER_STATUS_BADGES[order.status]
                            }`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </span>
                          {order.linkedDocumentNumber ? (
                            <p className="text-[10px] font-mono text-body mt-1">
                              Doc : {order.linkedDocumentNumber}
                            </p>
                          ) : null}
                        </td>

                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <a
                              href={waClientUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                              title="Contacter le client sur WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                              <span>WhatsApp</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => {
                                const res = convertWebOrderToBL(order.id);
                                if (res.ok) {
                                  setFeedback({
                                    type: "ok",
                                    text: `Bon de Livraison ${res.doc.number} généré pour ${order.orderNumber}.`,
                                  });
                                } else {
                                  setFeedback({ type: "err", text: res.error });
                                }
                              }}
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-panel cursor-pointer"
                              title="Générer Bon de Livraison (BL)"
                            >
                              <Truck className="w-4 h-4" strokeWidth={1.75} />
                              <span>Créer BL</span>
                            </button>

                            <select
                              aria-label="Changer le statut"
                              value={order.status}
                              onChange={(e) => {
                                const next = e.target.value as WebOrderStatus;
                                if (next === "ANNULEE") {
                                  cancelWebOrderAndRestock(order.id);
                                  setFeedback({
                                    type: "ok",
                                    text: `Commande ${order.orderNumber} annulée et stock réintégré.`,
                                  });
                                } else {
                                  updateWebOrderStatus(order.id, next);
                                  setFeedback({
                                    type: "ok",
                                    text: `Commande ${order.orderNumber} passée en ${ORDER_STATUS_LABELS[next]}.`,
                                  });
                                }
                              }}
                              className="min-h-[44px] rounded-xl border border-line bg-white px-3 text-xs font-medium text-ink cursor-pointer"
                            >
                              <option value="NOUVELLE">En attente</option>
                              <option value="CONFIRMEE_WHATSAPP">Confirmée</option>
                              <option value="EN_PREPARATION">En préparation</option>
                              <option value="EN_LIVRAISON">En livraison</option>
                              <option value="LIVREE">Livrée</option>
                              <option value="ANNULEE">Annuler (Restock)</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => setPreviewOrder(order)}
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line text-body hover:bg-panel cursor-pointer"
                              title="Aperçu / Imprimer"
                              aria-label="Aperçu de la commande"
                            >
                              <Eye className="w-4 h-4" strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Orders Mobile Card Layout (< md) */}
          <div className="md:hidden space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white p-8 text-center text-xs text-body">
                Aucune commande trouvée.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const waClientMsg = `Salam ${order.clientName}, c'est l'équipe RK Work El Jadida concernant votre commande ${order.orderNumber}.`;
                const waClientUrl = buildClientWhatsAppUrl(order.clientPhone, waClientMsg);

                return (
                  <div key={order.id} className="rounded-2xl border border-line bg-white p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-bold text-ink">{order.orderNumber}</p>
                        <p className="text-[11px] text-body mt-0.5">
                          {order.createdAt.slice(0, 10)} à {order.createdAt.slice(11, 16)}
                        </p>
                      </div>
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          ORDER_STATUS_BADGES[order.status]
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>

                    <div className="rounded-xl border border-line bg-panel p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{order.clientName}</span>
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
                      <p className="text-[11px] text-body font-mono">{order.clientPhone}</p>
                      <p className="text-[11px] text-body">{order.clientCity}{order.clientAddress ? ` · ${order.clientAddress}` : ""}</p>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold text-body text-[11px]">
                        <span>Articles ({order.items.reduce((a, b) => a + b.qty, 0)})</span>
                        {order.stockDeducted ? (
                          <span className="text-brand-ink font-medium">Stock déduit</span>
                        ) : (
                          <span className="text-body font-normal">Non déduit</span>
                        )}
                      </div>
                      {order.items.map((it) => (
                        <div key={it.productId} className="flex justify-between text-[11px] py-0.5">
                          <span className="truncate pr-2 text-ink">
                            <strong>{it.qty}x</strong> {it.name}
                          </span>
                          <span className="tabular-nums font-mono text-body shrink-0">
                            {formatMAD(it.lineTTC)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-2 text-sm font-bold text-ink">
                      <span>Total TTC</span>
                      <span className="tabular-nums">{formatMAD(order.totalTTC)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-line">
                      <button
                        type="button"
                        onClick={() => {
                          const res = convertWebOrderToBL(order.id);
                          if (res.ok) {
                            setFeedback({
                              type: "ok",
                              text: `Bon de Livraison ${res.doc.number} généré pour ${order.orderNumber}.`,
                            });
                          } else {
                            setFeedback({ type: "err", text: res.error });
                          }
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-white text-xs font-semibold text-ink hover:bg-panel cursor-pointer"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Créer BL</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewOrder(order)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-ink text-xs font-semibold text-white hover:bg-black cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Aperçu</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 1: COMMERCIAL PIPELINE */}
      {activeTab === "pipeline" ? (
        <div className="space-y-4 no-print">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(["ALL", "DEVIS", "BC", "BL", "FACTURE", "AVOIR"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer ${
                    stageFilter === st
                      ? "bg-brand text-white"
                      : "border border-line bg-white text-body hover:bg-panel"
                  }`}
                >
                  {st === "ALL" ? "Tous" : STAGE_LABELS[st]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Numéro, client ou ICE"
                  aria-label="Rechercher un document ERP"
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body"
                />
              </div>

              <button
                type="button"
                onClick={() => setNewDevisOpen((v) => !v)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-black cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                <span>Nouveau devis</span>
              </button>
            </div>
          </div>

          {newDevisOpen ? (
            <form
              onSubmit={handleCreateDevis}
              className="rounded-2xl border border-line bg-panel p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label htmlFor="erp-new-client" className="block text-xs font-bold text-ink mb-1">
                  Client / Établissement
                </label>
                <select
                  id="erp-new-client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white px-2.5 text-xs text-ink"
                >
                  {DEMO_B2B_CLIENTS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="erp-new-prod" className="block text-xs font-bold text-ink mb-1">
                  Matériel catalogue
                </label>
                <select
                  id="erp-new-prod"
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white px-2.5 text-xs text-ink"
                >
                  {products.slice(0, 40).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} · {p.name.slice(0, 38)} ({formatMAD(p.priceTTC)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="erp-new-qty" className="block text-xs font-bold text-ink mb-1">
                  Quantité
                </label>
                <input
                  id="erp-new-qty"
                  type="number"
                  min={1}
                  max={50}
                  value={selectedQty}
                  onChange={(e) => setSelectedQty(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-xs text-ink tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="erp-new-tender" className="block text-xs font-bold text-ink mb-1">
                  Réf. Appel d&apos;Offres (opt.)
                </label>
                <input
                  id="erp-new-tender"
                  type="text"
                  value={tenderRef}
                  onChange={(e) => setTenderRef(e.target.value)}
                  placeholder="Ex: AO-UCD-2026/18"
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-xs text-ink placeholder:text-body"
                />
              </div>

              <div className="flex gap-2">
                <select
                  aria-label="Règlement"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="sr-only"
                >
                  <option value="Virement / Bon Admin">Virement / Bon Admin</option>
                </select>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-full bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer"
                >
                  Créer Devis
                </button>
              </div>
            </form>
          ) : null}

          {/* Mobile Card Layout (< md) */}
          <div className="md:hidden space-y-3">
            {filteredDocs.map((doc) => (
              <div key={doc.id} className="rounded-2xl border border-line bg-white p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">{doc.number}</p>
                    <p className="text-xs font-semibold text-ink mt-0.5">{doc.clientName}</p>
                    <p className="text-[11px] text-body">ICE : {doc.clientIce}</p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${STAGE_BADGES[doc.stage]}`}
                  >
                    {STAGE_LABELS[doc.stage]}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-line pt-2.5">
                  <div>
                    <p className="text-body">HT : {formatMAD(doc.totalHT)}</p>
                    <p className="font-bold text-ink text-sm tabular-nums">
                      TTC : {formatMAD(doc.totalTTC)}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-body">
                    <p>{doc.paymentStatus}</p>
                    {doc.stockDeducted ? (
                      <p className="text-brand-ink font-semibold">Stock déduit</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {doc.stage === "DEVIS" || doc.stage === "BC" || doc.stage === "BL" ? (
                    <button
                      type="button"
                      onClick={() => handleAdvance(doc)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-3 text-xs font-semibold text-white cursor-pointer"
                    >
                      <span>
                        {doc.stage === "DEVIS"
                          ? "Commander"
                          : doc.stage === "BC"
                          ? "Livrer"
                          : "Facturer"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  ) : null}
                  {doc.stage === "FACTURE" ? (
                    <button
                      type="button"
                      onClick={() => handleAvoir(doc)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center rounded-full border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 cursor-pointer"
                    >
                      Émettre Avoir
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink cursor-pointer"
                  >
                    <Printer className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block rounded-xl border border-line bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-panel text-body">
                  <th className="py-3 px-4 font-semibold">N° Pièce</th>
                  <th className="py-3 px-4 font-semibold">Stade</th>
                  <th className="py-3 px-4 font-semibold">Client &amp; ICE</th>
                  <th className="py-3 px-4 font-semibold">Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">Total HT</th>
                  <th className="py-3 px-4 font-semibold text-right">Total TTC</th>
                  <th className="py-3 px-4 font-semibold">Règlement</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-panel">
                    <td className="py-3 px-4">
                      <span className="font-bold text-ink">{doc.number}</span>
                      {doc.tenderRef ? (
                        <p className="text-[10px] text-body mt-0.5">{doc.tenderRef}</p>
                      ) : null}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${STAGE_BADGES[doc.stage]}`}
                      >
                        {doc.lockedFiscal ? <Lock className="w-3 h-3" strokeWidth={1.75} /> : null}
                        {STAGE_LABELS[doc.stage]}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-ink">{doc.clientName}</p>
                      <p className="text-[11px] text-body">
                        ICE : {doc.clientIce} · {doc.clientCity}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {doc.stockDeducted ? (
                        <span className="text-[11px] font-semibold text-brand-ink">Déduit</span>
                      ) : (
                        <span className="text-[11px] text-body">Réservé</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right text-body tabular-nums">
                      {formatMAD(doc.totalHT)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-ink tabular-nums">
                      {formatMAD(doc.totalTTC)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                          doc.paymentStatus === "Payée"
                            ? "bg-brand-soft text-brand-ink"
                            : "bg-panel text-body"
                        }`}
                      >
                        {doc.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {doc.stage === "DEVIS" || doc.stage === "BC" || doc.stage === "BL" ? (
                          <button
                            type="button"
                            onClick={() => handleAdvance(doc)}
                            className="min-h-[44px] inline-flex items-center gap-1 rounded-full bg-brand px-3 text-[11px] font-semibold text-white hover:bg-brand-hover cursor-pointer"
                          >
                            <span>
                              {doc.stage === "DEVIS"
                                ? "Commander"
                                : doc.stage === "BC"
                                ? "Livrer"
                                : "Facturer"}
                            </span>
                            <ArrowRight className="w-3 h-3" strokeWidth={1.75} />
                          </button>
                        ) : null}

                        {doc.stage === "FACTURE" && doc.paymentStatus !== "Payée" ? (
                          <button
                            type="button"
                            onClick={() => markDocumentPaid(doc.id)}
                            className="min-h-[44px] rounded-full border border-emerald-200 bg-brand-soft px-2.5 text-[11px] font-semibold text-brand-ink hover:bg-emerald-100 cursor-pointer"
                          >
                            Encaisser
                          </button>
                        ) : null}

                        {doc.stage === "FACTURE" ? (
                          <button
                            type="button"
                            onClick={() => handleAvoir(doc)}
                            className="min-h-[44px] rounded-full border border-red-200 bg-white px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Avoir
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-line bg-white text-body hover:border-ink cursor-pointer"
                          aria-label={`Aperçu et impression ${doc.number}`}
                        >
                          <Printer className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* TAB 2: INVENTORY & WARRANTIES */}
      {activeTab === "stock" ? (
        <div className="space-y-4 no-print">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs text-body">Références actives</p>
              <p className="text-2xl font-bold text-ink mt-1 tabular-nums">
                {products.length}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs text-body">Unités en magasin El Jadida</p>
              <p className="text-2xl font-bold text-ink mt-1 tabular-nums">
                {stockStats.totalUnits}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs text-body">Valorisation Stock TTC</p>
              <p className="text-2xl font-bold text-brand-ink mt-1 tabular-nums">
                {formatMAD(stockStats.totalValTTC)}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs text-body">Alertes seuil bas (≤ 4)</p>
              <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                {stockStats.lowCount}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Rechercher SKU, marque, article..."
                aria-label="Filtrer le stock"
                className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body"
              />
            </div>
            <label className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="h-4 w-4 rounded border-line accent-brand"
              />
              <span>Afficher uniquement alertes stock bas (≤ 4)</span>
            </label>
          </div>

          <div className="rounded-xl border border-line bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-panel text-body">
                  <th className="py-3 px-4 font-semibold">SKU</th>
                  <th className="py-3 px-4 font-semibold">Désignation</th>
                  <th className="py-3 px-4 font-semibold">Marque</th>
                  <th className="py-3 px-4 font-semibold">Garantie</th>
                  <th className="py-3 px-4 font-semibold text-right">PU HT</th>
                  <th className="py-3 px-4 font-semibold text-right">PU TTC</th>
                  <th className="py-3 px-4 font-semibold text-right">Stock Réel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredStock.map((p) => {
                  const qty = getStock(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-panel">
                      <td className="py-2.5 px-4 text-body tabular-nums">{p.sku}</td>
                      <td className="py-2.5 px-4 font-semibold text-ink max-w-md truncate">
                        {p.name}
                      </td>
                      <td className="py-2.5 px-4 text-body">{p.brand}</td>
                      <td className="py-2.5 px-4 text-body">{p.warrantyMonths} mois</td>
                      <td className="py-2.5 px-4 text-right text-body tabular-nums">
                        {formatMAD(p.priceHT)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold text-ink tabular-nums">
                        {formatMAD(p.priceTTC)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded font-bold tabular-nums ${
                            qty > 4
                              ? "bg-brand-soft text-brand-ink"
                              : qty > 0
                              ? "bg-amber-50 text-amber-800"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {qty}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* TAB 3: SAGE 100 ACCOUNTING EXPORT */}
      {activeTab === "sage" ? (
        <div className="space-y-4 no-print">
          <div className="rounded-2xl border border-line bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-ink">
                Journal des ventes pour Sage 100
              </h2>
              <p className="text-xs text-body">
                Écritures en partie double (Comptes 411100 Clients, 711100 Ventes HT, 445500 TVA 20%) générées automatiquement depuis vos Factures &amp; Avoirs.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSageCsv}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 text-xs font-bold text-white hover:bg-brand-hover cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" strokeWidth={1.75} />
              <span>Télécharger pour Sage 100</span>
            </button>
          </div>

          <div className="rounded-xl border border-line bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-panel text-body">
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">N° Pièce</th>
                  <th className="py-3 px-4 font-semibold">Compte</th>
                  <th className="py-3 px-4 font-semibold">Libellé &amp; ICE</th>
                  <th className="py-3 px-4 font-semibold text-right">Débit MAD</th>
                  <th className="py-3 px-4 font-semibold text-right">Crédit MAD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sageJournalLines.entries.map((row, idx) => (
                  <tr key={`${row.piece}-${row.compte}-${idx}`}>
                    <td className="py-2.5 px-4 text-body">{row.date}</td>
                    <td className="py-2.5 px-4 font-bold text-ink">{row.piece}</td>
                    <td className="py-2.5 px-4 text-body">{row.compte}</td>
                    <td className="py-2.5 px-4">
                      <p className="font-medium text-ink">{row.libelle}</p>
                      <p className="text-[11px] text-body">
                        {row.client} · ICE {row.ice}
                      </p>
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-ink">
                      {row.debit > 0 ? formatMAD(row.debit) : "—"}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-ink">
                      {row.credit > 0 ? formatMAD(row.credit) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-line bg-panel font-bold">
                  <td colSpan={4} className="py-3 px-4 text-ink">
                    {sageJournalLines.balanced ? "Journal équilibré" : "Journal déséquilibré"}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-ink">
                    {formatMAD(sageJournalLines.debitSum)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-brand-ink">
                    {formatMAD(sageJournalLines.creditSum)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : null}

      {/* DGI Invoice / Quote Print Preview Modal */}
      {previewDoc ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-label={`Aperçu ${previewDoc.number}`}
        >
          <div className="w-full max-w-2xl rounded-xl border border-line bg-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-line no-print">
              <span className="text-sm font-bold text-ink">
                {STAGE_LABELS[previewDoc.stage]} · {previewDoc.number}
              </span>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-body hover:bg-panel cursor-pointer"
                aria-label="Fermer l'aperçu"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto text-xs text-ink">
              <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-line pb-4">
                <div className="space-y-1">
                  <p className="text-base font-bold text-ink">{RK_WORK_INFO.legalName}</p>
                  <p>{RK_WORK_INFO.storeAddress}</p>
                  <p>Siège : {RK_WORK_INFO.legalAddress}</p>
                  <p className="font-mono">
                    GSM : {RK_WORK_INFO.phoneGsm} · Tél : {RK_WORK_INFO.phoneFixed}
                  </p>
                </div>
                <div className="sm:text-right space-y-1">
                  <p className="text-sm font-bold text-brand-ink">
                    {STAGE_LABELS[previewDoc.stage].toUpperCase()} N° {previewDoc.number}
                  </p>
                  <p className="font-mono">Date : {previewDoc.createdAt.slice(0, 10)}</p>
                  {previewDoc.tenderRef ? (
                    <p className="font-mono">Marché / AO : {previewDoc.tenderRef}</p>
                  ) : null}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-panel p-4 space-y-1">
                <p className="font-bold text-ink">Client : {previewDoc.clientName}</p>
                <p className="font-mono">ICE Client : {previewDoc.clientIce}</p>
                <p>Ville : {previewDoc.clientCity}</p>
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-body">
                    <th className="py-2 font-semibold">Réf. &amp; Désignation</th>
                    <th className="py-2 font-semibold text-right">Qté</th>
                    <th className="py-2 font-semibold text-right">PU HT</th>
                    <th className="py-2 font-semibold text-right">Total HT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {previewDoc.lines.map((l) => (
                    <tr key={l.productId}>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-ink">{l.name}</p>
                        <p className="text-[11px] text-body">
                          {l.sku} · Garantie {l.warrantyMonths} mois
                        </p>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{l.qty}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatMAD(l.unitPriceHT)}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums">
                        {formatMAD(l.lineHT)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-full sm:w-64 space-y-1.5 rounded-2xl border border-line bg-panel p-3.5">
                  <div className="flex justify-between">
                    <span>Total HT</span>
                    <span className="tabular-nums">{formatMAD(previewDoc.totalHT)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>TVA 20%</span>
                    <span className="tabular-nums">{formatMAD(previewDoc.totalTVA)}</span>
                  </div>
                  <div className="flex justify-between border-t border-line pt-1.5 text-sm font-bold text-ink">
                    <span>Total TTC</span>
                    <span className="tabular-nums">{formatMAD(previewDoc.totalTTC)}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-line pt-3 text-[11px] text-body text-center">
                {RK_WORK_INFO.legalName} · Capital {RK_WORK_INFO.capital} · RC {RK_WORK_INFO.rc} · IF {RK_WORK_INFO.ifFiscal} · TP {RK_WORK_INFO.patente} · CNSS {RK_WORK_INFO.cnss} · ICE {RK_WORK_INFO.ice}
              </div>
            </div>

            <div className="border-t border-line bg-panel px-5 py-3 flex items-center justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-black cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.75} />
                <span>Imprimer / PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="min-h-[44px] px-4 rounded-full border border-line bg-white text-xs font-semibold text-body cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* WEB ORDER PREVIEW MODAL */}
      {previewOrder ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Bon de commande ${previewOrder.orderNumber}`}
        >
          <div
            className="fixed inset-0"
            onClick={() => setPreviewOrder(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-line">
            <div className="flex items-center justify-between border-b border-line px-6 py-4 no-print">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-brand" strokeWidth={1.75} />
                <h3 className="text-base font-bold text-ink">
                  Bon de Commande {previewOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-body hover:bg-panel cursor-pointer"
                aria-label="Fermer l'aperçu"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs text-ink">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-line pb-4">
                <div>
                  <p className="text-lg font-bold text-ink">{RK_WORK_INFO.brandName}</p>
                  <p className="text-body max-w-xs">{RK_WORK_INFO.storeAddress}</p>
                  <p className="text-body">Tél : {RK_WORK_INFO.phoneGsm}</p>
                  <p className="font-mono text-body">ICE : {RK_WORK_INFO.ice}</p>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <p className="text-sm font-bold text-brand-ink">
                    COMMANDE N° {previewOrder.orderNumber}
                  </p>
                  <p className="font-mono">Date : {previewOrder.createdAt.slice(0, 10)} à {previewOrder.createdAt.slice(11, 16)}</p>
                  <p>Mode : {previewOrder.orderType === "cod" ? "Paiement à la livraison" : "Devis proforma B2B"}</p>
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      ORDER_STATUS_BADGES[previewOrder.status]
                    }`}
                  >
                    {ORDER_STATUS_LABELS[previewOrder.status]}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-panel p-4 space-y-1.5">
                <p className="font-bold text-ink">Client : {previewOrder.clientName}</p>
                <p className="font-mono">Téléphone : {previewOrder.clientPhone}</p>
                <p>Ville &amp; Adresse : {previewOrder.clientCity}{previewOrder.clientAddress ? ` — ${previewOrder.clientAddress}` : ""}</p>
                {previewOrder.clientIce ? (
                  <p className="font-mono">ICE Client : {previewOrder.clientIce}</p>
                ) : null}
                {previewOrder.notes ? (
                  <p className="italic text-body pt-1">Note : {previewOrder.notes}</p>
                ) : null}
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-body text-[11px]">
                    <th className="py-2 font-semibold">Désignation</th>
                    <th className="py-2 font-semibold text-right">Qté</th>
                    <th className="py-2 font-semibold text-right">Prix Unit. TTC</th>
                    <th className="py-2 font-semibold text-right">Total TTC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {previewOrder.items.map((it) => (
                    <tr key={it.productId}>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-ink">{it.name}</p>
                        <p className="text-[11px] text-body font-mono">{it.sku}</p>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{it.qty}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatMAD(it.unitPriceTTC)}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums">
                        {formatMAD(it.lineTTC)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-full sm:w-64 space-y-1.5 rounded-2xl border border-line bg-panel p-3.5">
                  <div className="flex justify-between">
                    <span>Total HT</span>
                    <span className="tabular-nums">{formatMAD(previewOrder.totalHT)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>TVA 20%</span>
                    <span className="tabular-nums">{formatMAD(previewOrder.totalTVA)}</span>
                  </div>
                  <div className="flex justify-between border-t border-line pt-1.5 text-sm font-bold text-ink">
                    <span>Total TTC</span>
                    <span className="tabular-nums">{formatMAD(previewOrder.totalTTC)}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-line pt-3 text-[11px] text-body text-center">
                {RK_WORK_INFO.legalName} · RC {RK_WORK_INFO.rc} · ICE {RK_WORK_INFO.ice} · Tél {RK_WORK_INFO.phoneGsm}
              </div>
            </div>

            <div className="border-t border-line bg-panel px-6 py-3.5 flex flex-wrap items-center justify-end gap-2 no-print">
              <a
                href={buildClientWhatsAppUrl(
                  previewOrder.clientPhone,
                  `Salam ${previewOrder.clientName}, c'est l'équipe RK Work El Jadida concernant votre commande ${previewOrder.orderNumber}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                <span>Ouvrir WhatsApp client</span>
              </a>

              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-black cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.75} />
                <span>Imprimer / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                className="min-h-[44px] px-4 rounded-full border border-line bg-white text-xs font-semibold text-body cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
