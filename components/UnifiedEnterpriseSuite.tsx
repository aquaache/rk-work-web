"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CreditCard,
  ShoppingBag,
  FileText,
  Package,
  Users,
  FileSpreadsheet,
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  AlertCircle,
  Banknote,
  FileCheck,
  Landmark,
  RotateCcw,
  X,
  MessageCircle,
  ArrowRight,
  Store,
  Building2,
  ChevronRight,
  TrendingUp,
  Download,
  Check,
  Sparkles,
} from "lucide-react";
import type {
  DocStage,
  ErpDocument,
  PaymentMethod,
  PosSaleRecord,
  ProductRecord,
  RegisterShift,
  SplitPaymentDetail,
  StockAdjustmentRecord,
  WebOrderRecord,
  WebOrderStatus,
} from "@/lib/types";
import { DEMO_B2B_CLIENTS, useErp } from "@/lib/erp-store";
import {
  buildSage100Csv,
  formatMAD,
  formatFactureAmount,
  numberToFrenchWords,
  roundMAD,
  validateMoroccanICE,
  buildClientWhatsAppUrl,
} from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";
import { ShiftZModal } from "@/components/management/ShiftZModal";
import { MultiLineQuoteModal } from "@/components/management/MultiLineQuoteModal";
import { StockAdjustmentModal } from "@/components/management/StockAdjustmentModal";

const RANDOM_FACTURE_CLIENTS = [
  { name: "ATLAS INFORMATIQUE & RÉSEAUX SARL", ice: "002914872000039" },
  { name: "MAROC ÉQUIPEMENTS BUREAUTIQUE SA", ice: "001742983000014" },
  { name: "DOUKKALA TRAVAUX & SERVICES SARL", ice: "002481920000062" },
  { name: "SOLUTIONS DIGITALES DU CENTRE SARL AU", ice: "003109482000088" },
  { name: "SOCIÉTÉ EL JADIDA TRADING & TECH", ice: "001928374000051" },
  { name: "COOPÉRATIVE AGRICOLE AL WIFAQ", ice: "002654109000027" },
] as const;

export type SuiteTab = "pos" | "orders" | "pipeline" | "stock" | "clients" | "sage" | "shift";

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

export function UnifiedEnterpriseSuite({
  initialTab = "orders",
}: {
  initialTab?: SuiteTab;
}) {
  const {
    products,
    getStock,
    documents,
    posSales,
    webOrders,
    activeShift,
    shiftHistory,
    openRegisterShift,
    closeRegisterShift,
    heldTickets,
    holdTicket,
    resumeTicket,
    deleteHeldTicket,
    stockAdjustments,
    adjustStock,
    createDevis,
    createWebOrder,
    confirmWebOrderWhatsApp,
    updateWebOrderStatus,
    convertWebOrderToBL,
    cancelWebOrderAndRestock,
    advanceDocumentStage,
    createAvoirFromFacture,
    markDocumentPaid,
    completePosSale,
    resetDemoState,
  } = useErp();

  // Active module tab
  const [activeTab, setActiveTab] = useState<SuiteTab>(initialTab);

  // Global notification banner
  const [notification, setNotification] = useState<{
    type: "ok" | "err" | "info";
    text: string;
  } | null>(null);

  // Modals state
  const [receiptModal, setReceiptModal] = useState<PosSaleRecord | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ErpDocument | null>(null);
  const [randomClientOverride, setRandomClientOverride] = useState<{ name: string; ice: string } | null>(null);
  const [previewOrder, setPreviewOrder] = useState<WebOrderRecord | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // V2 Modals & Extension States
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [multiLineQuoteOpen, setMultiLineQuoteOpen] = useState(false);
  const [stockAdjModalOpen, setStockAdjModalOpen] = useState(false);
  const [selectedStockProduct, setSelectedStockProduct] = useState<ProductRecord | null>(null);

  // Global keyboard shortcuts (F1 to F7)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        shiftModalOpen ||
        multiLineQuoteOpen ||
        stockAdjModalOpen ||
        Boolean(receiptModal) ||
        Boolean(previewDoc) ||
        Boolean(previewOrder) ||
        resetConfirmOpen
      ) {
        return;
      }
      if (e.key === "F1") { e.preventDefault(); setActiveTab("pos"); }
      else if (e.key === "F2") { e.preventDefault(); setActiveTab("orders"); }
      else if (e.key === "F3") { e.preventDefault(); setActiveTab("pipeline"); }
      else if (e.key === "F4") { e.preventDefault(); setActiveTab("stock"); }
      else if (e.key === "F5") { e.preventDefault(); setActiveTab("clients"); }
      else if (e.key === "F6") { e.preventDefault(); setActiveTab("sage"); }
      else if (e.key === "F7") { e.preventDefault(); setActiveTab("shift"); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    shiftModalOpen,
    multiLineQuoteOpen,
    stockAdjModalOpen,
    receiptModal,
    previewDoc,
    previewOrder,
    resetConfirmOpen,
  ]);

  // ==========================================
  // POS MODULE STATE
  // ==========================================
  const [posQuery, setPosQuery] = useState("");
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
  const [posErrorMsg, setPosErrorMsg] = useState("");
  const [mobilePosView, setMobilePosView] = useState<"catalog" | "ticket">("catalog");
  const [webPickupDrawerOpen, setWebPickupDrawerOpen] = useState(false);

  // V2 POS Features: Split Payments, Barcode Scanning, Held Tickets
  const [barcodeInput, setBarcodeInput] = useState("");
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [splitCash, setSplitCash] = useState("");
  const [splitCard, setSplitCard] = useState("");
  const [splitCheck, setSplitCheck] = useState("");
  const [heldTicketsDrawerOpen, setHeldTicketsDrawerOpen] = useState(false);

  // ==========================================
  // ORDERS MODULE STATE
  // ==========================================
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<"ALL" | WebOrderStatus>("ALL");

  // ==========================================
  // PIPELINE MODULE STATE
  // ==========================================
  const [stageFilter, setStageFilter] = useState<"ALL" | DocStage>("ALL");
  const [docSearch, setDocSearch] = useState("");
  const [newDevisOpen, setNewDevisOpen] = useState(false);
  const [devisClientId, setDevisClientId] = useState(DEMO_B2B_CLIENTS[0].id);
  const [tenderRef, setTenderRef] = useState("");
  const [devisProdId, setDevisProdId] = useState(products[0]?.id ?? 0);
  const [devisQty, setDevisQty] = useState(2);
  const [devisPaymentMethod, setDevisPaymentMethod] = useState<PaymentMethod>("Virement / Bon Admin");

  // ==========================================
  // STOCK MODULE STATE
  // ==========================================
  const [stockSearch, setStockSearch] = useState("");
  const [stockCategoryFilter, setStockCategoryFilter] = useState("ALL");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // ==========================================
  // CLIENTS MODULE STATE
  // ==========================================
  const [clientSearch, setClientSearch] = useState("");

  // ==========================================
  // COMPUTED KPI METRICS
  // ==========================================
  const posDayTotal = useMemo(() => {
    return roundMAD(posSales.reduce((acc, s) => acc + s.totalTTC, 0));
  }, [posSales]);

  const activeWebOrdersCount = useMemo(() => {
    return webOrders.filter(
      (o) => o.status === "NOUVELLE" || o.status === "CONFIRMEE_WHATSAPP" || o.status === "EN_PREPARATION"
    ).length;
  }, [webOrders]);

  const billedB2BTotal = useMemo(() => {
    return roundMAD(
      documents
        .filter((d) => d.stage === "FACTURE")
        .reduce((s, d) => s + d.totalTTC, 0) -
        documents
          .filter((d) => d.stage === "AVOIR")
          .reduce((s, d) => s + d.totalTTC, 0)
    );
  }, [documents]);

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

  const topBrands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.brand, (counts.get(p.brand) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  }, [products]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.primaryCategory) set.add(p.primaryCategory);
    }
    return Array.from(set).sort();
  }, [products]);

  // POS filtered products
  const filteredPosProducts = useMemo(() => {
    const q = posQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedBrand !== "ALL" && p.brand !== selectedBrand) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.primaryCategory.toLowerCase().includes(q)
      );
    });
  }, [products, selectedBrand, posQuery]);

  // POS Cart totals
  const posTotals = useMemo(() => {
    let totalTTC = 0;
    for (const item of posCart) {
      totalTTC += item.product.priceTTC * item.qty;
    }
    totalTTC = roundMAD(totalTTC);
    const totalHT = roundMAD(totalTTC / 1.2);
    const totalTVA = roundMAD(totalTTC - totalHT);
    return { totalHT, totalTVA, totalTTC };
  }, [posCart]);

  const changeDue = useMemo(() => {
    if (paymentMethod !== "Espèces") return 0;
    const tendered = parseFloat(cashTendered) || 0;
    if (tendered <= 0) return 0;
    return roundMAD(Math.max(0, tendered - posTotals.totalTTC));
  }, [paymentMethod, cashTendered, posTotals.totalTTC]);

  // Sage 100 journal lines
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

    // B2B Invoices & Credit Notes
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

    // POS Cash & Split Sales (5161 Caisse / 5141 TPE / 5111 Chèque)
    for (const sale of posSales) {
      const date = sale.createdAt.slice(0, 10);
      creditSum += sale.totalHT + sale.totalTVA;

      if (sale.splitPayments && sale.splitPayments.length > 0) {
        for (const sp of sale.splitPayments) {
          const acc =
            sp.method === "Espèces"
              ? "516100"
              : sp.method === "Carte TPE"
              ? "514100"
              : "511100";
          debitSum += sp.amount;
          entries.push({
            date,
            piece: sale.ticketNumber,
            compte: acc,
            client: sale.clientName,
            ice: sale.clientIce || "COMPTOIR",
            libelle: `Ticket Caisse ${sale.ticketNumber} (${sp.method})`,
            debit: sp.amount,
            credit: 0,
          });
        }
      } else {
        const compteTresor =
          sale.paymentMethod === "Espèces"
            ? "516100"
            : sale.paymentMethod === "Carte TPE"
            ? "514100"
            : "511100";
        debitSum += sale.totalTTC;
        entries.push({
          date,
          piece: sale.ticketNumber,
          compte: compteTresor,
          client: sale.clientName,
          ice: sale.clientIce || "COMPTOIR",
          libelle: `Ticket Caisse ${sale.ticketNumber} (${sale.paymentMethod})`,
          debit: sale.totalTTC,
          credit: 0,
        });
      }

      entries.push(
        {
          date,
          piece: sale.ticketNumber,
          compte: "711100",
          client: sale.clientName,
          ice: sale.clientIce || "COMPTOIR",
          libelle: `Vente Caisse IT HT`,
          debit: 0,
          credit: sale.totalHT,
        },
        {
          date,
          piece: sale.ticketNumber,
          compte: "445500",
          client: sale.clientName,
          ice: sale.clientIce || "COMPTOIR",
          libelle: `TVA Caisse 20%`,
          debit: 0,
          credit: sale.totalTVA,
        }
      );
    }

    return {
      entries,
      debitSum: roundMAD(debitSum),
      creditSum: roundMAD(creditSum),
      balanced: roundMAD(debitSum) === roundMAD(creditSum),
    };
  }, [documents, posSales]);

  // ==========================================
  // CROSS-MODULE BRIDGE ACTIONS
  // ==========================================

  // 1. Add product to POS ticket from anywhere (Stock table, Catalog, etc.)
  const addItemToPos = (prod: ProductRecord) => {
    const currentStock = getStock(prod.id);
    if (currentStock <= 0) {
      setNotification({
        type: "err",
        text: `Article en rupture de stock : ${prod.name}`,
      });
      return;
    }
    setPosCart((prev) => {
      const existing = prev.find((i) => i.product.id === prod.id);
      if (existing) {
        if (existing.qty >= currentStock) {
          setNotification({
            type: "err",
            text: `Quantité maximale disponible atteinte (${currentStock}) pour ${prod.name}`,
          });
          return prev;
        }
        return prev.map((i) =>
          i.product.id === prod.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { product: prod, qty: 1 }];
    });

    setNotification({
      type: "ok",
      text: `Ajouté au ticket de caisse : ${prod.name} (${formatMAD(prod.priceTTC)})`,
    });
  };

  // 2. Transfer POS cart directly to B2B Devis (Quotation)
  const transferPosCartToDevis = () => {
    if (posCart.length === 0) {
      setNotification({
        type: "err",
        text: "Le ticket caisse est vide. Ajoutez des articles avant de créer un devis.",
      });
      return;
    }

    let targetClientName = "Client Comptoir Proforma";
    let targetClientIce = "000000000000000";
    let targetClientCity = "El Jadida";

    if (clientMode === "b2b") {
      if (customClientName && customClientIce) {
        targetClientName = customClientName;
        targetClientIce = customClientIce;
      } else {
        const found = DEMO_B2B_CLIENTS.find((c) => c.id === selectedDemoId);
        if (found) {
          targetClientName = found.name;
          targetClientIce = found.ice;
          targetClientCity = found.city;
        }
      }
    }

    const items = posCart.map((it) => ({
      product: it.product,
      qty: it.qty,
    }));

    const created = createDevis({
      clientName: targetClientName,
      clientIce: targetClientIce,
      clientCity: targetClientCity,
      paymentMethod: "Virement / Bon Admin",
      items,
      isDemoFixture: false,
    });

    setPreviewDoc(created);
    setActiveTab("pipeline");
    setNotification({
      type: "ok",
      text: `Devis ${created.number} généré avec succès depuis le ticket caisse (${formatMAD(created.totalTTC)} TTC).`,
    });
  };

  // 3. Load Web Order into POS Register for Counter Cash Settlement
  const loadWebOrderIntoPos = (order: WebOrderRecord) => {
    const newItems: PosCartItem[] = [];
    for (const item of order.items) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        newItems.push({ product: prod, qty: item.qty });
      }
    }

    if (newItems.length > 0) {
      setPosCart(newItems);
      setCustomClientName(order.clientName);
      if (order.clientIce) {
        setClientMode("b2b");
        setCustomClientIce(order.clientIce);
      } else {
        setClientMode("walkin");
      }
      setActiveTab("pos");
      setNotification({
        type: "ok",
        text: `Commande ${order.orderNumber} chargée en caisse pour ${order.clientName}. Prêt à encaisser.`,
      });
    } else {
      setNotification({
        type: "err",
        text: `Impossible de charger les articles de la commande ${order.orderNumber}.`,
      });
    }
  };

  // 4. Create Devis pre-filled for a specific B2B client
  const startDevisForClient = (client: (typeof DEMO_B2B_CLIENTS)[0]) => {
    setDevisClientId(client.id);
    setNewDevisOpen(true);
    setActiveTab("pipeline");
    setNotification({
      type: "info",
      text: `Nouveau devis initié pour : ${client.name} (ICE: ${client.ice})`,
    });
  };

  // 5. Start POS sale for a specific B2B client
  const startPosForClient = (client: (typeof DEMO_B2B_CLIENTS)[0]) => {
    setClientMode("b2b");
    setSelectedDemoId(client.id);
    setCustomClientName("");
    setCustomClientIce("");
    setActiveTab("pos");
    setNotification({
      type: "info",
      text: `Caisse positionnée sur le compte entreprise : ${client.name}`,
    });
  };

  // POS Barcode Scanner Handler
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = barcodeInput.trim().toLowerCase();
    if (!query) return;
    const match = products.find(
      (p) =>
        p.sku.toLowerCase() === query ||
        p.name.toLowerCase().includes(query)
    );
    if (match) {
      addItemToPos(match);
      setBarcodeInput("");
      setPosErrorMsg("");
    } else {
      setPosErrorMsg(`Aucun article trouvé pour le code/référence : "${query}"`);
    }
  };

  // Hold current ticket (Mise en attente)
  const handleHoldTicket = () => {
    if (posCart.length === 0) return;
    const held = holdTicket(
      posCart.map((i) => ({
        productId: i.product.id,
        slug: i.product.slug,
        name: i.product.name,
        sku: i.product.sku,
        brand: i.product.brand,
        priceTTC: i.product.priceTTC,
        priceHT: i.product.priceHT,
        image: i.product.image,
        quantity: i.qty,
      })),
      clientMode === "b2b" ? customClientName || "Client Entreprise" : "Client Comptoir",
      customClientIce
    );
    setPosCart([]);
    setNotification({
      type: "info",
      text: `Ticket mis en attente (${held.items.length} articles · ${formatMAD(held.totalTTC)}).`,
    });
  };

  // Resume a held ticket
  const handleResumeTicket = (id: string) => {
    const resumed = resumeTicket(id);
    if (resumed) {
      const items = resumed.items
        .map((it) => {
          const p = products.find((prod) => prod.id === it.productId);
          return p ? { product: p, qty: it.quantity } : null;
        })
        .filter(Boolean) as PosCartItem[];
      setPosCart(items);
      setHeldTicketsDrawerOpen(false);
      setNotification({
        type: "ok",
        text: `Ticket repris en caisse (${items.length} articles).`,
      });
    }
  };

  // POS Checkout Handler (supports split payments)
  const handlePosCheckout = () => {
    if (posCart.length === 0) {
      setPosErrorMsg("Le ticket caisse est vide.");
      return;
    }

    let clientName = "Client Comptoir";
    let clientIce = "";

    if (clientMode === "b2b") {
      if (customClientName.trim() && customClientIce.trim()) {
        if (!validateMoroccanICE(customClientIce.trim())) {
          setPosErrorMsg("ICE invalide (doit comporter 15 chiffres).");
          return;
        }
        clientName = customClientName.trim();
        clientIce = customClientIce.trim();
      } else {
        const found = DEMO_B2B_CLIENTS.find((c) => c.id === selectedDemoId);
        if (found) {
          clientName = found.name;
          clientIce = found.ice;
        }
      }
    }

    let splitDetails: SplitPaymentDetail[] | undefined = undefined;
    let tenderedVal = posTotals.totalTTC;

    if (isSplitMode) {
      const cCash = parseFloat(splitCash) || 0;
      const cCard = parseFloat(splitCard) || 0;
      const cCheck = parseFloat(splitCheck) || 0;
      const allocatedTotal = roundMAD(cCash + cCard + cCheck);

      if (Math.abs(allocatedTotal - posTotals.totalTTC) > 0.01) {
        setPosErrorMsg(
          `Total alloué (${formatMAD(allocatedTotal)}) ne correspond pas au total du ticket (${formatMAD(posTotals.totalTTC)}). Différence: ${formatMAD(roundMAD(allocatedTotal - posTotals.totalTTC))}`
        );
        return;
      }

      splitDetails = [];
      if (cCash > 0) splitDetails.push({ method: "Espèces", amount: cCash });
      if (cCard > 0) splitDetails.push({ method: "Carte TPE", amount: cCard });
      if (cCheck > 0) splitDetails.push({ method: "Chèque", amount: cCheck });
      tenderedVal = allocatedTotal;
    } else {
      tenderedVal =
        paymentMethod === "Espèces"
          ? parseFloat(cashTendered) || posTotals.totalTTC
          : posTotals.totalTTC;

      if (paymentMethod === "Espèces" && tenderedVal < posTotals.totalTTC) {
        setPosErrorMsg(
          `Montant reçu insuffisant (${formatMAD(tenderedVal)} vs ${formatMAD(posTotals.totalTTC)} TTC).`
        );
        return;
      }
    }

    const res = completePosSale({
      clientName,
      clientIce,
      paymentMethod: isSplitMode ? "Mixte / Split" : paymentMethod,
      splitPayments: splitDetails,
      amountTendered: tenderedVal,
      items: posCart,
    });

    if (!res.ok) {
      setPosErrorMsg(res.error);
      return;
    }

    setPosErrorMsg("");
    setPosCart([]);
    setCashTendered("");
    setSplitCash("");
    setSplitCard("");
    setSplitCheck("");
    setIsSplitMode(false);
    setReceiptModal(res.sale);
    setNotification({
      type: "ok",
      text: `Encaissement validé : Ticket ${res.sale.ticketNumber} (${formatMAD(res.sale.totalTTC)} TTC). Stock déduit.`,
    });
  };

  // Create Devis Handler
  const handleCreateDevisSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = DEMO_B2B_CLIENTS.find((c) => c.id === devisClientId) || DEMO_B2B_CLIENTS[0];
    const prod = products.find((p) => p.id === Number(devisProdId)) || products[0];
    if (!prod || !validateMoroccanICE(client.ice)) {
      setNotification({ type: "err", text: "Client ICE ou produit sélectionné invalide." });
      return;
    }
    const created = createDevis({
      clientName: client.name,
      clientIce: client.ice,
      clientCity: client.city,
      tenderRef: tenderRef || undefined,
      paymentMethod: devisPaymentMethod,
      items: [{ product: prod, qty: Math.max(1, devisQty) }],
      isDemoFixture: false,
    });
    setNotification({
      type: "ok",
      text: `Devis ${created.number} créé avec succès (${formatMAD(created.totalTTC)} TTC).`,
    });
    setNewDevisOpen(false);
    setTenderRef("");
    setPreviewDoc(created);
  };

  // Sage CSV Download Handler (combines B2B documents & POS counter sales)
  const handleDownloadSageCsv = () => {
    const csv = buildSage100Csv(documents, posSales);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rk-work-sage100-journal-ventes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotification({
      type: "ok",
      text: "Export CSV Sage 100 Comptabilité généré (encodage officiel UTF-8 BOM).",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/40 pb-16">
      {/* ============================================================ */}
      {/* 1. ULTRA-CLEAN ADMIN MANAGEMENT HEADER & KPI STRIP */}
      {/* ============================================================ */}
      <div className="border-b border-line bg-white no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-lg sm:text-xl font-bold text-ink tracking-tight">
                Management
              </h1>
              <span className="text-xs text-body">/</span>
              <span className="text-xs font-semibold text-body uppercase tracking-wider">
                {activeTab}
              </span>
              {activeShift ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Session active · {activeShift.cashierName}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 border border-amber-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Session fermée
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShiftModalOpen(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full liquid-glass-pill px-3.5 text-xs font-semibold text-ink cursor-pointer"
              >
                <Banknote className="w-3.5 h-3.5 text-brand" />
                <span>{activeShift ? "Rapport Z / Clôture" : "Ouvrir Caisse"}</span>
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                aria-label="Réinitialiser l'état de démonstration"
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full liquid-glass-pill px-3.5 text-xs font-medium text-body hover:text-ink cursor-pointer"
                title="Réinitialiser l'état de démonstration"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Réinitialiser</span>
              </button>
              <Link
                href="/boutique"
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Boutique</span>
              </Link>
            </div>
          </div>

          {/* 5 Clean Operational KPIs */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab("pos")}
              className="rounded-lg border border-line bg-slate-50/60 px-3 py-2.5 text-left hover:border-ink/30 transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-medium text-body">Caisse POS (Jour)</span>
              <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {formatMAD(posDayTotal)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className="rounded-lg border border-line bg-slate-50/60 px-3 py-2.5 text-left hover:border-ink/30 transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-medium text-body">Commandes Web</span>
              <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {activeWebOrdersCount} en attente
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("pipeline")}
              className="rounded-lg border border-line bg-slate-50/60 px-3 py-2.5 text-left hover:border-ink/30 transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-medium text-body">Facturé B2B</span>
              <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {formatMAD(billedB2BTotal)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("stock")}
              className="rounded-lg border border-line bg-slate-50/60 px-3 py-2.5 text-left hover:border-ink/30 transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-medium text-body">Stock (HT)</span>
              <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {formatMAD(stockStats.totalValHT)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("sage")}
              className="col-span-2 sm:col-span-1 rounded-lg border border-line bg-slate-50/60 px-3 py-2.5 text-left hover:border-ink/30 transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-medium text-body">Sage 100 (D=C)</span>
              <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
                {formatMAD(sageJournalLines.debitSum)}
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. UNIFIED MODULE NAVIGATION TABS */}
      {/* ============================================================ */}
      <div className="sticky top-0 z-30 border-b border-line bg-white no-print">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-2.5" aria-label="Modules RK WORK OS">
            {[
              {
                id: "pos" as SuiteTab,
                label: "Caisse POS",
                shortcut: "F1",
                icon: CreditCard,
                badge: posCart.length > 0 ? `${posCart.reduce((a, b) => a + b.qty, 0)}` : undefined,
              },
              {
                id: "orders" as SuiteTab,
                label: "Commandes Web",
                shortcut: "F2",
                icon: ShoppingBag,
                badge: activeWebOrdersCount > 0 ? `${activeWebOrdersCount}` : undefined,
              },
              {
                id: "pipeline" as SuiteTab,
                label: "Pipeline B2B",
                shortcut: "F3",
                icon: FileText,
                badge: `${documents.length}`,
              },
              {
                id: "stock" as SuiteTab,
                label: "Stock & Inventaire",
                shortcut: "F4",
                icon: Package,
                badge: stockStats.lowCount > 0 ? `! ${stockStats.lowCount}` : undefined,
              },
              {
                id: "clients" as SuiteTab,
                label: "Clients & Comptes",
                shortcut: "F5",
                icon: Users,
                badge: `${DEMO_B2B_CLIENTS.length}`,
              },
              {
                id: "sage" as SuiteTab,
                label: "Sage 100",
                shortcut: "F6",
                icon: FileSpreadsheet,
              },
              {
                id: "shift" as SuiteTab,
                label: "Session & Clôture Z",
                shortcut: "F7",
                icon: Banknote,
                badge: activeShift ? "Ouverte" : "Fermée",
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`min-h-[44px] shrink-0 inline-flex items-center gap-2 rounded-full px-4 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? "liquid-glass-tinted text-white"
                      : "liquid-glass-pill text-ink"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  <span className={`hidden md:inline text-[10px] px-1 py-0.2 rounded font-mono ${active ? "bg-white/20 text-white" : "bg-panel text-body"}`}>
                    {tab.shortcut}
                  </span>
                  {tab.badge ? (
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-panel text-ink border border-line"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Global Notification Banner */}
      {notification ? (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 no-print">
          <div
            className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-xs font-semibold ${
              notification.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : notification.type === "err"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50 text-blue-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : notification.type === "err" ? (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
              )}
              <span>{notification.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
              aria-label="Fermer la notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* ============================================================ */}
      {/* 3. MAIN WORKSPACE VIEW (BY ACTIVE TAB) */}
      {/* ============================================================ */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
        {/* ========================================== */}
        {/* MODULE 1: CAISSE POS (TACTILE REGISTER)    */}
        {/* ========================================== */}
        {activeTab === "pos" ? (
          <div className="space-y-6">
            {/* Mobile Catalog / Ticket Switcher */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-panel p-1 lg:hidden no-print">
              <button
                type="button"
                onClick={() => setMobilePosView("catalog")}
                className={`min-h-[44px] rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  mobilePosView === "catalog"
                    ? "bg-ink text-white"
                    : "text-body hover:bg-white"
                }`}
              >
                Catalogue ({filteredPosProducts.length})
              </button>
              <button
                type="button"
                onClick={() => setMobilePosView("ticket")}
                className={`min-h-[44px] rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  mobilePosView === "ticket"
                    ? "bg-brand text-white"
                    : "text-body hover:bg-white"
                }`}
              >
                Ticket ({posCart.reduce((a, b) => a + b.qty, 0)} · {formatMAD(posTotals.totalTTC)})
              </button>
            </div>

            {/* Main Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start no-print">
              {/* Left Column: Product Grid */}
              <div
                className={`lg:col-span-7 xl:col-span-8 space-y-4 ${
                  mobilePosView === "catalog" ? "block" : "hidden lg:block"
                }`}
              >
                {/* Barcode Gun Simulator & Held Tickets Bar */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <form onSubmit={handleBarcodeSubmit} className="flex-1 flex gap-2">
                    <input
                      type="text"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      placeholder="📷 Scanner code-barres / Entrer SKU (Entrée pour valider)..."
                      className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3.5 text-xs font-mono text-ink placeholder:font-sans placeholder:text-body focus:border-brand focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shrink-0 cursor-pointer"
                    >
                      Scanner
                    </button>
                  </form>
                  {heldTickets.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setHeldTicketsDrawerOpen(true)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100 shrink-0 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                      <span>En attente ({heldTickets.length})</span>
                    </button>
                  ) : null}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      type="search"
                      value={posQuery}
                      onChange={(e) => setPosQuery(e.target.value)}
                      placeholder="Rechercher par désignation, référence SKU ou marque..."
                      className="w-full min-h-[48px] rounded-xl border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-body focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  {/* Web Pickups Bridge Button */}
                  <button
                    type="button"
                    onClick={() => setWebPickupDrawerOpen(true)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 text-xs font-bold text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
                  >
                    <ShoppingBag className="w-4 h-4 text-blue-600" />
                    <span>Retraits Web ({activeWebOrdersCount})</span>
                  </button>
                </div>

                {/* Brand Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setSelectedBrand("ALL")}
                    className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                      selectedBrand === "ALL"
                        ? "bg-ink text-white"
                        : "border border-line bg-white text-body hover:bg-panel"
                    }`}
                  >
                    Toutes marques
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

                {/* Tactile Hardware Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {filteredPosProducts.map((p) => {
                    const liveStock = getStock(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={liveStock <= 0}
                        onClick={() => addItemToPos(p)}
                        className="flex flex-col rounded-2xl border border-line bg-white p-3 text-left transition-all hover:border-brand active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 hover:shadow-sm"
                      >
                        <div className="relative aspect-[4/3] w-full rounded-xl bg-panel p-2">
                          <Image
                            src={p.image}
                            alt=""
                            width={160}
                            height={120}
                            className="h-full w-full object-contain mix-blend-multiply"
                          />
                          <span
                            className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              liveStock > 3
                                ? "bg-white text-ink border border-line"
                                : "bg-amber-100 text-amber-900 border border-amber-300"
                            }`}
                          >
                            {liveStock > 0 ? `${liveStock} en stock` : "Rupture"}
                          </span>
                        </div>
                        <span className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs font-semibold text-ink leading-snug">
                          {p.name}
                        </span>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm font-extrabold text-ink tabular-nums">
                            {formatMAD(p.priceTTC)}
                          </span>
                          <span className="text-[10px] font-mono text-body">{p.sku}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: POS Ticket Dock */}
              <aside
                className={`lg:col-span-5 xl:col-span-4 rounded-2xl border border-line bg-white overflow-hidden lg:sticky lg:top-24 shadow-sm ${
                  mobilePosView === "ticket" ? "block" : "hidden lg:block"
                }`}
              >
                <div className="border-b border-line px-4 py-3.5 flex items-center justify-between bg-panel/50">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-brand" />
                    <span className="text-sm font-bold text-ink">Ticket de caisse</span>
                  </div>
                  <span className="text-xs text-body tabular-nums font-semibold">
                    {posCart.reduce((a, b) => a + b.qty, 0)} article(s)
                  </span>
                </div>

                <div className="p-4 space-y-4">
                  {/* Client Selector Mode */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-panel p-1">
                      <button
                        type="button"
                        onClick={() => setClientMode("walkin")}
                        className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          clientMode === "walkin"
                            ? "bg-white text-ink shadow-xs"
                            : "text-body hover:text-ink"
                        }`}
                      >
                        Particulier
                      </button>
                      <button
                        type="button"
                        onClick={() => setClientMode("b2b")}
                        className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          clientMode === "b2b"
                            ? "bg-white text-ink shadow-xs"
                            : "text-body hover:text-ink"
                        }`}
                      >
                        Entreprise ICE
                      </button>
                    </div>

                    {clientMode === "b2b" ? (
                      <div className="space-y-2 rounded-xl border border-line bg-panel p-3">
                        <label htmlFor="pos-client-select" className="block text-[11px] font-bold text-ink">
                          Compte B2B Régional (El Jadida)
                        </label>
                        <select
                          id="pos-client-select"
                          value={selectedDemoId}
                          onChange={(e) => {
                            setSelectedDemoId(e.target.value);
                            setCustomClientName("");
                            setCustomClientIce("");
                          }}
                          className="w-full min-h-[44px] rounded-lg border border-line bg-white px-2.5 text-xs text-ink"
                        >
                          {DEMO_B2B_CLIENTS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.ice})
                            </option>
                          ))}
                        </select>
                        <div className="grid grid-cols-1 gap-2 pt-1">
                          <input
                            type="text"
                            value={customClientName}
                            onChange={(e) => setCustomClientName(e.target.value)}
                            placeholder="Ou saisir Raison Sociale..."
                            className="w-full min-h-[40px] rounded-lg border border-line bg-white px-2.5 text-xs text-ink placeholder:text-body"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={15}
                            value={customClientIce}
                            onChange={(e) =>
                              setCustomClientIce(e.target.value.replace(/\D/g, ""))
                            }
                            placeholder="Numéro ICE (15 chiffres)"
                            className="w-full min-h-[40px] rounded-lg border border-line bg-white px-2.5 text-xs text-ink placeholder:text-body tabular-nums"
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {posErrorMsg ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{posErrorMsg}</span>
                    </div>
                  ) : null}

                  {/* Cart Items List */}
                  {posCart.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-line bg-panel/40 py-8 px-4 text-center">
                      <p className="text-xs font-bold text-ink">Ticket vide</p>
                      <p className="text-[11px] text-body mt-1">
                        Sélectionnez un article à gauche ou chargez une commande web.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-line max-h-56 overflow-y-auto pr-1">
                      {posCart.map((item) => (
                        <li key={item.product.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-ink truncate">
                              {item.product.name}
                            </p>
                            <p className="text-[11px] text-body tabular-nums">
                              {formatMAD(item.product.priceTTC)} × {item.qty} ={" "}
                              <strong className="text-ink">
                                {formatMAD(roundMAD(item.product.priceTTC * item.qty))}
                              </strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setPosCart((prev) =>
                                  prev
                                    .map((i) =>
                                      i.product.id === item.product.id
                                        ? { ...i, qty: i.qty - 1 }
                                        : i
                                    )
                                    .filter((i) => i.qty > 0)
                                );
                              }}
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-line text-body hover:bg-panel cursor-pointer"
                              aria-label="Diminuer la quantité"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const currentStock = getStock(item.product.id);
                                if (item.qty >= currentStock) {
                                  setPosErrorMsg(`Stock maximum atteint (${currentStock})`);
                                  return;
                                }
                                setPosCart((prev) =>
                                  prev.map((i) =>
                                    i.product.id === item.product.id
                                      ? { ...i, qty: i.qty + 1 }
                                      : i
                                  )
                                );
                              }}
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-line text-body hover:bg-panel cursor-pointer"
                              aria-label="Augmenter la quantité"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPosCart((prev) =>
                                  prev.filter((i) => i.product.id !== item.product.id)
                                )
                              }
                              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-body hover:text-red-600 cursor-pointer"
                              aria-label="Supprimer l'article"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Payment Method Selector & Split Mode Toggle */}
                  <div className="space-y-2 pt-2 border-t border-line">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-ink">Mode de règlement</p>
                      <button
                        type="button"
                        onClick={() => setIsSplitMode(!isSplitMode)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                          isSplitMode
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-panel text-body border-line hover:text-ink"
                        }`}
                      >
                        {isSplitMode ? "✓ Paiement Mixte Actif" : "+ Paiement Mixte (Split)"}
                      </button>
                    </div>

                    {!isSplitMode ? (
                      <>
                        <div className="grid grid-cols-2 gap-1.5">
                          {PAYMENT_OPTIONS.map((opt) => {
                            const Icon = opt.icon;
                            const active = paymentMethod === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setPaymentMethod(opt.id)}
                                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold cursor-pointer transition-colors ${
                                  active
                                    ? "border-slate-900 bg-ink text-white"
                                    : "border-line bg-white text-body hover:bg-panel"
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {paymentMethod === "Espèces" ? (
                          <div className="space-y-2 pt-1">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label htmlFor="pos-cash-in" className="block text-[11px] font-semibold text-body mb-1">
                                  Reçu (DH)
                                </label>
                                <input
                                  id="pos-cash-in"
                                  type="number"
                                  min={0}
                                  step="10"
                                  value={cashTendered}
                                  onChange={(e) => setCashTendered(e.target.value)}
                                  placeholder={String(Math.ceil(posTotals.totalTTC))}
                                  className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-body tabular-nums"
                                />
                              </div>
                              <div className="rounded-xl border border-line bg-panel px-3 py-2 flex flex-col justify-center">
                                <span className="text-[11px] text-body">Monnaie</span>
                                <span className="text-sm font-extrabold text-brand tabular-nums">
                                  {formatMAD(changeDue)}
                                </span>
                              </div>
                            </div>

                            <div className="flex gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setCashTendered(String(Math.ceil(posTotals.totalTTC)))
                                }
                                className="min-h-[40px] rounded-lg border border-line bg-white px-2.5 text-[11px] font-bold text-ink hover:bg-panel cursor-pointer"
                              >
                                Exact
                              </button>
                              {[100, 200, 500, 1000].map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => {
                                    const roundedTarget =
                                      Math.ceil(posTotals.totalTTC / v) * v;
                                    setCashTendered(String(roundedTarget || v));
                                  }}
                                  className="min-h-[40px] rounded-lg border border-line bg-white px-2.5 text-[11px] font-bold text-body hover:bg-panel cursor-pointer"
                                >
                                  {v} DH
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      /* Split Mode Inputs */
                      <div className="space-y-2.5 rounded-xl border border-line bg-panel p-3">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-semibold text-body">Ventilation des règlements :</span>
                          <span className="font-mono font-bold text-ink">Ticket : {formatMAD(posTotals.totalTTC)}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-body mb-1">Espèces (DH)</label>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={splitCash}
                              onChange={(e) => setSplitCash(e.target.value)}
                              placeholder="0.00"
                              className="w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs font-mono font-bold text-ink"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-body mb-1">Carte TPE (DH)</label>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={splitCard}
                              onChange={(e) => setSplitCard(e.target.value)}
                              placeholder="0.00"
                              className="w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs font-mono font-bold text-ink"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase text-body mb-1">Chèque (DH)</label>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={splitCheck}
                              onChange={(e) => setSplitCheck(e.target.value)}
                              placeholder="0.00"
                              className="w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs font-mono font-bold text-ink"
                            />
                          </div>
                        </div>

                        {/* Split allocation balance indicator */}
                        {(() => {
                          const cCash = parseFloat(splitCash) || 0;
                          const cCard = parseFloat(splitCard) || 0;
                          const cCheck = parseFloat(splitCheck) || 0;
                          const sum = roundMAD(cCash + cCard + cCheck);
                          const remaining = roundMAD(posTotals.totalTTC - sum);
                          return (
                            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-line">
                              <span className="text-body">Alloué : <strong>{formatMAD(sum)}</strong></span>
                              <span className={`font-bold ${Math.abs(remaining) < 0.01 ? "text-emerald-700" : "text-amber-700"}`}>
                                {Math.abs(remaining) < 0.01 ? "✓ Total complet" : `Reste : ${formatMAD(remaining)}`}
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Totals Box */}
                  <div className="rounded-xl border border-line bg-panel p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between text-body">
                      <span>Total HT</span>
                      <span className="tabular-nums font-semibold">{formatMAD(posTotals.totalHT)}</span>
                    </div>
                    <div className="flex justify-between text-body">
                      <span>TVA (20%)</span>
                      <span className="tabular-nums font-semibold">{formatMAD(posTotals.totalTVA)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-line text-base font-extrabold text-ink">
                      <span>Net à payer TTC</span>
                      <span className="tabular-nums text-brand">{formatMAD(posTotals.totalTTC)}</span>
                    </div>
                  </div>

                  {/* Primary Encaissement Button */}
                  <button
                    type="button"
                    onClick={handlePosCheckout}
                    disabled={posCart.length === 0}
                    className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Encaisser &amp; Imprimer Ticket 80mm</span>
                  </button>

                  {/* CROSS-MODULE BRIDGES: Hold ticket & Transfer to B2B Devis */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleHoldTicket}
                      disabled={posCart.length === 0}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white hover:bg-panel text-xs font-bold text-ink cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                      <span>Mettre en attente</span>
                    </button>
                    <button
                      type="button"
                      onClick={transferPosCartToDevis}
                      disabled={posCart.length === 0}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-panel hover:bg-white text-xs font-bold text-ink cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-brand" />
                      <span>Transférer en Devis</span>
                    </button>
                  </div>
                </div>

                {/* Recent POS Sales Drawer */}
                <div className="border-t border-line bg-panel p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-ink">
                    <span>Derniers tickets ({posSales.length})</span>
                    <span className="text-[11px] text-body">80mm thermique</span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {posSales.slice(0, 4).map((sale) => (
                      <button
                        key={sale.id}
                        type="button"
                        onClick={() => setReceiptModal(sale)}
                        className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-left text-xs hover:border-slate-900 cursor-pointer transition-colors"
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
          </div>
        ) : null}

        {/* ========================================== */}
        {/* MODULE 2: COMMANDES WEB                    */}
        {/* ========================================== */}
        {activeTab === "orders" ? (
          <div className="space-y-4 no-print">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {(["ALL", "NOUVELLE", "CONFIRMEE_WHATSAPP", "EN_PREPARATION", "EN_LIVRAISON", "LIVREE", "ANNULEE"] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      className={`min-h-[44px] px-3.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                        orderFilter === st
                          ? "bg-brand text-white"
                          : "border border-line bg-white text-body hover:bg-panel"
                      }`}
                    >
                      {st === "ALL" ? "Toutes" : ORDER_STATUS_LABELS[st]}
                    </button>
                  )
                )}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Rechercher par n°, client, ville..."
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Orders Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {webOrders
                .filter((o) => {
                  if (orderFilter !== "ALL" && o.status !== orderFilter) return false;
                  if (!orderSearch.trim()) return true;
                  const q = orderSearch.toLowerCase();
                  return (
                    o.orderNumber.toLowerCase().includes(q) ||
                    o.clientName.toLowerCase().includes(q) ||
                    o.clientPhone.includes(q) ||
                    o.clientCity.toLowerCase().includes(q)
                  );
                })
                .map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-line bg-white p-4 space-y-3 shadow-xs hover:border-brand transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-ink">
                            {order.orderNumber}
                          </p>
                          <p className="text-xs font-bold text-ink mt-0.5">
                            {order.clientName}
                          </p>
                          <p className="text-[11px] text-body">{order.clientPhone} · {order.clientCity}</p>
                        </div>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-bold ${ORDER_STATUS_BADGES[order.status]}`}
                        >
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </div>

                      {order.clientAddress ? (
                        <p className="text-[11px] text-body bg-panel p-2 rounded-xl line-clamp-2">
                          📍 {order.clientAddress}
                        </p>
                      ) : null}

                      {/* Items Preview */}
                      <ul className="divide-y divide-line text-xs border-y border-line py-1.5 space-y-1">
                        {order.items.map((it) => (
                          <li key={it.productId} className="flex justify-between py-1 text-ink">
                            <span className="truncate pr-2">{it.qty}x {it.name}</span>
                            <span className="font-bold shrink-0 tabular-nums">{formatMAD(it.lineTTC)}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex justify-between items-center text-xs pt-1">
                        <span className="text-body font-semibold">Total commande :</span>
                        <span className="text-sm font-extrabold text-brand tabular-nums">
                          {formatMAD(order.totalTTC)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons & Cross-Module Bridges */}
                    <div className="space-y-2 pt-2 border-t border-line">
                      <div className="grid grid-cols-2 gap-2">
                        {/* CROSS-MODULE BRIDGE 1: Load to POS Register */}
                        <button
                          type="button"
                          onClick={() => loadWebOrderIntoPos(order)}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-bold text-white hover:bg-black transition-colors cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Encaisser Caisse</span>
                        </button>

                        {/* CROSS-MODULE BRIDGE 2: Convert to BL in Pipeline */}
                        <button
                          type="button"
                          onClick={() => {
                            const res = convertWebOrderToBL(order.id);
                            if (res.ok) {
                              setPreviewDoc(res.doc);
                              setActiveTab("pipeline");
                              setNotification({
                                type: "ok",
                                text: `Bon de Livraison ${res.doc.number} généré pour ${order.orderNumber}.`,
                              });
                            } else {
                              setNotification({ type: "err", text: res.error });
                            }
                          }}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-panel hover:bg-white px-3 text-xs font-bold text-ink transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-brand" />
                          <span>Générer BL</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* WhatsApp Client Message */}
                        <a
                          href={buildClientWhatsAppUrl(
                            order.clientPhone,
                            `Salam ${order.clientName}, votre commande ${order.orderNumber} est bien prise en compte chez RK Work El Jadida. Total : ${formatMAD(order.totalTTC)}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => confirmWebOrderWhatsApp(order.id)}
                          className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-emerald-600" />
                          <span>WhatsApp</span>
                        </a>

                        {/* Status Progression */}
                        {order.status === "NOUVELLE" ? (
                          <button
                            type="button"
                            onClick={() => updateWebOrderStatus(order.id, "EN_PREPARATION")}
                            className="min-h-[40px] px-3 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer"
                          >
                            Préparer
                          </button>
                        ) : order.status === "EN_PREPARATION" ? (
                          <button
                            type="button"
                            onClick={() => updateWebOrderStatus(order.id, "EN_LIVRAISON")}
                            className="min-h-[40px] px-3 rounded-xl bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            Expédier
                          </button>
                        ) : order.status === "EN_LIVRAISON" ? (
                          <button
                            type="button"
                            onClick={() => updateWebOrderStatus(order.id, "LIVREE")}
                            className="min-h-[40px] px-3 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Livrée
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => setPreviewOrder(order)}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-line bg-white hover:bg-panel cursor-pointer"
                          aria-label="Aperçu du bon de commande"
                        >
                          <Printer className="w-4 h-4 text-body" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ) : null}

        {/* ========================================== */}
        {/* MODULE 3: PIPELINE COMMERCIAL B2B          */}
        {/* ========================================== */}
        {activeTab === "pipeline" ? (
          <div className="space-y-4 no-print">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {(["ALL", "DEVIS", "BC", "BL", "FACTURE", "AVOIR"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStageFilter(st)}
                    className={`min-h-[44px] px-3.5 rounded-full text-xs font-bold shrink-0 cursor-pointer transition-colors ${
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
                  <Search className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Numéro, client ou ICE..."
                    className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setMultiLineQuoteOpen(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-600 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-4 h-4 text-emerald-300" />
                  <span>Devis Multi-Lignes V2</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNewDevisOpen((v) => !v)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-bold text-white hover:bg-black cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Devis Rapide</span>
                </button>
              </div>
            </div>

            {/* New Devis Form Dropdown */}
            {newDevisOpen ? (
              <form
                onSubmit={handleCreateDevisSubmit}
                className="rounded-2xl border border-line bg-panel p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end shadow-xs"
              >
                <div>
                  <label htmlFor="erp-new-client" className="block text-xs font-bold text-ink mb-1">
                    Client Établissement
                  </label>
                  <select
                    id="erp-new-client"
                    value={devisClientId}
                    onChange={(e) => setDevisClientId(e.target.value)}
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
                    Article catalogue
                  </label>
                  <select
                    id="erp-new-prod"
                    value={devisProdId}
                    onChange={(e) => setDevisProdId(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-line bg-white px-2.5 text-xs text-ink"
                  >
                    {products.slice(0, 40).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} · {p.name.slice(0, 36)} ({formatMAD(p.priceTTC)})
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
                    value={devisQty}
                    onChange={(e) => setDevisQty(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-line bg-white px-3 text-xs text-ink tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="erp-new-tender" className="block text-xs font-bold text-ink mb-1">
                    Réf. Marché / AO (opt.)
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
                  <button
                    type="submit"
                    className="flex-1 min-h-[44px] rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-hover cursor-pointer shadow-sm"
                  >
                    Créer le devis
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDevisOpen(false)}
                    className="min-h-[44px] px-3 rounded-xl border border-line bg-white text-xs font-bold text-body hover:bg-panel cursor-pointer"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            ) : null}

            {/* Documents Table (Desktop) / Cards (Mobile) */}
            <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-panel text-body font-bold">
                    <th className="py-3.5 px-4">Étape</th>
                    <th className="py-3.5 px-4">Numéro</th>
                    <th className="py-3.5 px-4">Client &amp; ICE</th>
                    <th className="py-3.5 px-4 text-right">Total HT</th>
                    <th className="py-3.5 px-4 text-right">Total TTC</th>
                    <th className="py-3.5 px-4">Statut</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {documents
                    .filter((d) => {
                      if (stageFilter !== "ALL" && d.stage !== stageFilter) return false;
                      if (!docSearch.trim()) return true;
                      const q = docSearch.toLowerCase();
                      return (
                        d.number.toLowerCase().includes(q) ||
                        d.clientName.toLowerCase().includes(q) ||
                        d.clientIce.includes(q) ||
                        (d.tenderRef || "").toLowerCase().includes(q)
                      );
                    })
                    .map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-bold ${STAGE_BADGES[doc.stage]}`}
                          >
                            {STAGE_LABELS[doc.stage]}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-extrabold text-ink">{doc.number}</td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-ink">{doc.clientName}</p>
                          <p className="text-[11px] text-body font-mono">ICE {doc.clientIce}</p>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-body">
                          {formatMAD(doc.totalHT)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-extrabold text-ink">
                          {formatMAD(doc.totalTTC)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              doc.paymentStatus === "Payée"
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {doc.paymentStatus}
                          </span>
                          {doc.stockDeducted ? (
                            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                              Stock déduit
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {doc.stage === "DEVIS" || doc.stage === "BC" || doc.stage === "BL" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = advanceDocumentStage(doc.id);
                                  if (res.ok) {
                                    setNotification({
                                      type: "ok",
                                      text: `${doc.number} avancé en ${STAGE_LABELS[res.doc.stage]} (${res.doc.number})${
                                        res.doc.stage === "BL" ? " — stock déduit automatiquement." : ""
                                      }`,
                                    });
                                  } else {
                                    setNotification({ type: "err", text: res.error });
                                  }
                                }}
                                className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-brand px-3 text-xs font-bold text-white hover:bg-brand-hover cursor-pointer"
                              >
                                <span>
                                  {doc.stage === "DEVIS"
                                    ? "Commander"
                                    : doc.stage === "BC"
                                    ? "Livrer"
                                    : "Facturer"}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : null}

                            {doc.stage === "FACTURE" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = createAvoirFromFacture(doc.id);
                                  if (res.ok) {
                                    setNotification({
                                      type: "ok",
                                      text: `Avoir ${res.doc.number} émis pour ${doc.number} — stock réintégré et journal inversé.`,
                                    });
                                  } else {
                                    setNotification({ type: "err", text: res.error });
                                  }
                                }}
                                className="min-h-[38px] px-2.5 rounded-lg border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                              >
                                Émettre Avoir
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-line bg-white hover:bg-panel cursor-pointer"
                              title="Aperçu officiel et impression"
                            >
                              <Printer className="w-4 h-4 text-body" />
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

        {/* ========================================== */}
        {/* MODULE 4: STOCK & INVENTAIRE              */}
        {/* ========================================== */}
        {activeTab === "stock" ? (
          <div className="space-y-4 no-print">
            {/* Stock Valuation Summary Banner */}
            <div className="rounded-2xl border border-line bg-white p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 shadow-xs">
              <div className="space-y-1">
                <span className="text-xs font-bold text-body">Catalogue Actif</span>
                <p className="text-xl font-extrabold text-ink">{products.length} références</p>
                <p className="text-[11px] text-body">{stockStats.totalUnits} unités en rayon</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-body">Valeur Inventaire HT</span>
                <p className="text-xl font-extrabold text-brand tabular-nums">
                  {formatMAD(stockStats.totalValHT)}
                </p>
                <p className="text-[11px] text-body">Valorisation comptable HT</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-body">Valeur Marchande TTC</span>
                <p className="text-xl font-extrabold text-ink tabular-nums">
                  {formatMAD(stockStats.totalValTTC)}
                </p>
                <p className="text-[11px] text-body">TVA 20% incluse</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-body">Surveillance Stock</span>
                <p className="text-xl font-extrabold text-amber-700">
                  {stockStats.lowCount} SKU en alerte
                </p>
                <button
                  type="button"
                  onClick={() => setLowStockOnly((v) => !v)}
                  className="text-xs font-bold text-brand hover:underline cursor-pointer"
                >
                  {lowStockOnly ? "Voir tout le catalogue" : "Filtrer stock faible (<= 4)"}
                </button>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  placeholder="Rechercher par référence, désignation ou marque..."
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body focus:border-slate-900 focus:outline-none"
                />
              </div>

              <select
                aria-label="Catégorie"
                value={stockCategoryFilter}
                onChange={(e) => setStockCategoryFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-line bg-white px-3 text-xs text-ink font-semibold"
              >
                <option value="ALL">Toutes catégories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setSelectedStockProduct(null);
                  setStockAdjModalOpen(true);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer shadow-xs shrink-0"
              >
                <Package className="w-4 h-4 text-emerald-400" />
                <span>Inventaire &amp; Régularisation</span>
              </button>
            </div>

            {/* Stock Table */}
            <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-panel text-body font-bold">
                    <th className="py-3 px-4">Article</th>
                    <th className="py-3 px-4">Catégorie</th>
                    <th className="py-3 px-4 text-center">Stock</th>
                    <th className="py-3 px-4 text-right">Prix HT</th>
                    <th className="py-3 px-4 text-right">Prix TTC</th>
                    <th className="py-3 px-4 text-right">Valeur Stock HT</th>
                    <th className="py-3 px-4 text-right">Action directe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {products
                    .filter((p) => {
                      const qty = getStock(p.id);
                      if (lowStockOnly && qty > 4) return false;
                      if (stockCategoryFilter !== "ALL" && p.primaryCategory !== stockCategoryFilter) {
                        return false;
                      }
                      if (!stockSearch.trim()) return true;
                      const q = stockSearch.toLowerCase();
                      return (
                        p.name.toLowerCase().includes(q) ||
                        p.sku.toLowerCase().includes(q) ||
                        p.brand.toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 50)
                    .map((prod) => {
                      const liveStock = getStock(prod.id);
                      const lineValHT = roundMAD(liveStock * (prod.priceTTC / 1.2));
                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-4 flex items-center gap-2.5">
                            <div className="h-10 w-10 shrink-0 rounded-lg bg-panel p-1 border border-line">
                              <Image
                                src={prod.image}
                                alt=""
                                width={40}
                                height={40}
                                className="h-full w-full object-contain mix-blend-multiply"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-ink line-clamp-1">{prod.name}</p>
                              <p className="text-[11px] text-body">
                                {prod.brand} · <span className="font-mono">{prod.sku}</span>
                              </p>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-body font-medium">{prod.primaryCategory}</td>
                          <td className="py-2.5 px-4 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                                liveStock > 4
                                  ? "bg-panel text-ink border border-line"
                                  : liveStock > 0
                                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                                  : "bg-red-100 text-red-900 border border-red-300"
                              }`}
                            >
                              {liveStock > 0 ? `${liveStock} dispo` : "Rupture"}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-body">
                            {formatMAD(roundMAD(prod.priceTTC / 1.2))}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums font-bold text-ink">
                            {formatMAD(prod.priceTTC)}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums font-extrabold text-brand">
                            {formatMAD(lineValHT)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedStockProduct(prod);
                                  setStockAdjModalOpen(true);
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-line bg-white hover:bg-panel px-2.5 text-[11px] font-bold text-body hover:text-ink cursor-pointer"
                              >
                                <span>Ajuster</span>
                              </button>
                              <button
                                type="button"
                                disabled={liveStock <= 0}
                                onClick={() => addItemToPos(prod)}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-ink px-3 text-xs font-bold text-white hover:bg-black transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>+ Caisse</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* ========================================== */}
        {/* MODULE 5: CLIENTS & ICE B2B                */}
        {/* ========================================== */}
        {activeTab === "clients" ? (
          <div className="space-y-4 no-print">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Annuaire Entreprises &amp; Établissements Publics
                </h2>
                <p className="text-xs text-body">
                  Comptes B2B régionaux enregistrés avec vérification légale ICE à 15 chiffres.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-body absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Rechercher par raison sociale ou ICE..."
                  className="w-full min-h-[44px] rounded-xl border border-line bg-white pl-9 pr-3 text-xs text-ink placeholder:text-body focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Clients Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {DEMO_B2B_CLIENTS.filter((c) => {
                if (!clientSearch.trim()) return true;
                const q = clientSearch.toLowerCase();
                return (
                  c.name.toLowerCase().includes(q) ||
                  c.ice.includes(q) ||
                  c.city.toLowerCase().includes(q) ||
                  c.sector.toLowerCase().includes(q)
                );
              }).map((client) => {
                const clientDocs = documents.filter((d) => d.clientIce === client.ice);
                const billedClientTotal = roundMAD(
                  clientDocs
                    .filter((d) => d.stage === "FACTURE")
                    .reduce((s, d) => s + d.totalTTC, 0)
                );

                return (
                  <div
                    key={client.id}
                    className="rounded-2xl border border-line bg-white p-5 space-y-4 shadow-xs hover:border-brand transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-5 h-5 text-brand" />
                          <span className="text-xs font-bold uppercase tracking-wider text-body">
                            {client.city}
                          </span>
                        </div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-[10px] font-bold text-emerald-800">
                          ICE Conforme
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-ink leading-snug">
                        {client.name}
                      </h3>
                      <p className="text-xs text-body">{client.sector}</p>

                      <div className="rounded-xl border border-line bg-panel p-3 space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-body font-semibold">Identifiant ICE :</span>
                          <span className="font-mono font-bold text-ink">{client.ice}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-body font-semibold">Documents émis :</span>
                          <span className="font-bold text-ink">{clientDocs.length} pièce(s)</span>
                        </div>
                        <div className="flex justify-between border-t border-line pt-1 text-ink font-bold">
                          <span>Total facturé TTC :</span>
                          <span className="tabular-nums text-brand">{formatMAD(billedClientTotal)}</span>
                        </div>
                      </div>
                    </div>

                    {/* CROSS-MODULE BRIDGES: Actions for Client */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
                      <button
                        type="button"
                        onClick={() => startDevisForClient(client)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-bold text-white hover:bg-brand-hover transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Créer Devis</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startPosForClient(client)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-panel hover:bg-white px-3 text-xs font-bold text-ink transition-colors cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Vente Caisse</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* ========================================== */}
        {/* MODULE 6: COMPTABILITÉ SAGE 100            */}
        {/* ========================================== */}
        {activeTab === "sage" ? (
          <div className="space-y-4 no-print">
            <div className="rounded-2xl border border-line bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-ink">
                  Journal des Ventes &amp; Caisse — Sage 100 Comptabilité
                </h2>
                <p className="text-xs text-body">
                  Écritures en partie double équilibrées (Comptes 4111 Clients, 5161 Caisse, 7111 Ventes HT, 4455 TVA 20%).
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadSageCsv}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 text-xs font-bold text-white hover:bg-brand-hover cursor-pointer shadow-sm shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Exporter CSV Sage 100 (UTF-8 BOM)</span>
              </button>
            </div>

            <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line bg-panel text-body font-bold">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">N° Pièce</th>
                    <th className="py-3 px-4">Compte</th>
                    <th className="py-3 px-4">Libellé &amp; Tiers</th>
                    <th className="py-3 px-4 text-right">Débit MAD</th>
                    <th className="py-3 px-4 text-right">Crédit MAD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {sageJournalLines.entries.map((row, idx) => (
                    <tr key={`${row.piece}-${row.compte}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 text-body font-mono">{row.date}</td>
                      <td className="py-2.5 px-4 font-bold text-ink">{row.piece}</td>
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-700">{row.compte}</td>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-ink">{row.libelle}</p>
                        <p className="text-[11px] text-body">{row.client} · ICE {row.ice}</p>
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-bold text-ink">
                        {row.debit > 0 ? formatMAD(row.debit) : "—"}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-bold text-ink">
                        {row.credit > 0 ? formatMAD(row.credit) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-line bg-panel font-bold text-xs">
                    <td colSpan={4} className="py-3 px-4 text-ink flex items-center gap-2">
                      <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
                      <span>{sageJournalLines.balanced ? "Journal équilibré (Débit = Crédit)" : "Journal déséquilibré"}</span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-ink font-extrabold">
                      {formatMAD(sageJournalLines.debitSum)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-brand font-extrabold">
                      {formatMAD(sageJournalLines.creditSum)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : null}

        {/* ========================================== */}
        {/* MODULE 7: SESSION DE CAISSE & CLÔTURE Z   */}
        {/* ========================================== */}
        {activeTab === "shift" ? (
          <div className="space-y-6 no-print">
            <div className="rounded-2xl border border-line bg-white p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`flex h-3 w-3 rounded-full ${activeShift ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                  <h2 className="text-lg font-extrabold text-ink">
                    Session de Caisse &amp; Rapport Z Journalier
                  </h2>
                </div>
                <p className="text-xs text-body mt-1">
                  Gestion des fonds de caisse, comptage des espèces, détection des écarts et édition du rapport fiscal Z.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {activeShift ? (
                  <button
                    type="button"
                    onClick={() => setShiftModalOpen(true)}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer shadow-xs"
                  >
                    <Banknote className="w-4 h-4 text-emerald-400" />
                    <span>Clôturer la session &amp; Émettre Rapport Z</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShiftModalOpen(true)}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-500 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Ouvrir une nouvelle session</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Shift Dashboard or No Shift Banner */}
            {activeShift ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
                    <span className="text-xs font-semibold text-body">Caissier</span>
                    <p className="text-sm font-bold text-ink mt-1 truncate">{activeShift.cashierName}</p>
                    <p className="text-[10px] text-body">Responsable caisse</p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
                    <span className="text-xs font-semibold text-body">Fond Initial</span>
                    <p className="text-sm font-bold font-mono text-ink mt-1">{formatMAD(activeShift.openingCash)}</p>
                    <p className="text-[10px] text-body">Monnaie au démarrage</p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
                    <span className="text-xs font-semibold text-body">Ventes Espèces</span>
                    <p className="text-sm font-bold font-mono text-emerald-700 mt-1">{formatMAD(activeShift.totalCashSales)}</p>
                    <p className="text-[10px] text-body">Total liquide perçu</p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
                    <span className="text-xs font-semibold text-body">Ventes TPE / CB</span>
                    <p className="text-sm font-bold font-mono text-sky-700 mt-1">{formatMAD(activeShift.totalCardSales)}</p>
                    <p className="text-[10px] text-body">Télécollecte bancaire</p>
                  </div>
                  <div className="rounded-xl border border-line bg-white p-4 shadow-xs">
                    <span className="text-xs font-semibold text-body">Chèques</span>
                    <p className="text-sm font-bold font-mono text-indigo-700 mt-1">{formatMAD(activeShift.totalCheckSales)}</p>
                    <p className="text-[10px] text-body">En portefeuille</p>
                  </div>
                  <div className="rounded-xl border border-line bg-slate-900 text-white p-4 shadow-xs">
                    <span className="text-xs font-semibold text-slate-400">Total Encaissé</span>
                    <p className="text-sm font-bold font-mono text-emerald-400 mt-1">{formatMAD(activeShift.totalSalesTTC)}</p>
                    <p className="text-[10px] text-slate-400">{activeShift.ticketCount} ticket(s)</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-white p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-body uppercase tracking-wider">Espèces Théoriques en Tiroir</span>
                    <p className="text-2xl font-extrabold font-mono text-slate-900 mt-0.5">
                      {formatMAD(roundMAD(activeShift.openingCash + activeShift.totalCashSales))}
                    </p>
                    <p className="text-xs text-body mt-1">
                      Calcul automatique : Fond de caisse initial ({formatMAD(activeShift.openingCash)}) + Total des encaissements espèces ({formatMAD(activeShift.totalCashSales)}).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShiftModalOpen(true)}
                    className="min-h-[44px] px-6 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 shadow-sm cursor-pointer shrink-0"
                  >
                    Vérifier et Clôturer (Z)
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-panel/50 p-12 text-center space-y-3">
                <Banknote className="h-10 w-10 text-body mx-auto" />
                <h3 className="text-sm font-bold text-ink">La caisse est actuellement fermée</h3>
                <p className="text-xs text-body max-w-md mx-auto">
                  Pour commencer à éditer des tickets et enregistrer les ventes au comptoir, veuillez ouvrir une nouvelle session de caisse avec le fond initial.
                </p>
                <button
                  type="button"
                  onClick={() => setShiftModalOpen(true)}
                  className="min-h-[44px] px-6 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 shadow-sm cursor-pointer inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>Démarrer une session</span>
                </button>
              </div>
            )}

            {/* Shift History Table */}
            {shiftHistory.length > 0 ? (
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-body uppercase tracking-wider">
                  Historique des rapports Z clôturés ({shiftHistory.length})
                </h3>
                <div className="rounded-2xl border border-line bg-white overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-line bg-panel text-body font-bold">
                        <th className="py-3 px-4">Session</th>
                        <th className="py-3 px-4">Caissier</th>
                        <th className="py-3 px-4">Ouverture</th>
                        <th className="py-3 px-4">Clôture</th>
                        <th className="py-3 px-4 text-right">Fond initial</th>
                        <th className="py-3 px-4 text-right">CA TTC</th>
                        <th className="py-3 px-4 text-right">Espèces réelles</th>
                        <th className="py-3 px-4 text-right">Écart</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {shiftHistory.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono font-bold text-ink">{s.id}</td>
                          <td className="py-2.5 px-4 font-semibold text-ink">{s.cashierName}</td>
                          <td className="py-2.5 px-4 text-body">{new Date(s.openedAt).toLocaleTimeString("fr-MA")}</td>
                          <td className="py-2.5 px-4 text-body">{s.closedAt ? new Date(s.closedAt).toLocaleTimeString("fr-MA") : "—"}</td>
                          <td className="py-2.5 px-4 text-right font-mono">{formatMAD(s.openingCash)}</td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-ink">{formatMAD(s.totalSalesTTC)}</td>
                          <td className="py-2.5 px-4 text-right font-mono">{formatMAD(s.closingCashActual ?? 0)}</td>
                          <td className="py-2.5 px-4 text-right font-mono font-bold">
                            <span className={s.cashDifference === 0 ? "text-emerald-700" : "text-amber-600"}>
                              {formatMAD(s.cashDifference ?? 0)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </main>

      {/* ============================================================ */}
      {/* 4. MODALS & SLIDE-OVERS (RECEIPT, DOCUMENT, WEB ORDER, PICKUP) */}
      {/* ============================================================ */}

      {/* 80mm THERMAL RECEIPT MODAL */}
      {receiptModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket de caisse 80mm"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-white overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line no-print bg-panel">
              <span className="text-sm font-bold text-ink">
                Ticket 80mm · {receiptModal.ticketNumber}
              </span>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-body hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 text-xs text-ink space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="text-center border-b border-dashed border-line pb-3 space-y-1">
                <p className="text-base font-extrabold">{RK_WORK_INFO.legalName}</p>
                <p className="text-body">{RK_WORK_INFO.storeAddress}</p>
                <p className="text-body">Tél : {RK_WORK_INFO.phoneGsm} / {RK_WORK_INFO.phoneFixed}</p>
                <p className="text-[11px] text-body">
                  RC: {RK_WORK_INFO.rc} · ICE: {RK_WORK_INFO.ice}
                </p>
                <p className="text-[11px] text-body">
                  IF: {RK_WORK_INFO.ifFiscal} · TP: {RK_WORK_INFO.patente} · CNSS: {RK_WORK_INFO.cnss}
                </p>
              </div>

              <div className="space-y-0.5 text-[11px]">
                <p>Ticket N° : <strong>{receiptModal.ticketNumber}</strong></p>
                <p>Date : {new Date(receiptModal.createdAt).toLocaleString("fr-MA")}</p>
                <p>Client : {receiptModal.clientName}</p>
                {receiptModal.clientIce ? <p>ICE Client : {receiptModal.clientIce}</p> : null}
                <p>Mode : {receiptModal.paymentMethod}</p>
              </div>

              <div className="border-y border-dashed border-line py-2.5 space-y-2">
                {receiptModal.lines.map((l) => (
                  <div key={l.productId} className="flex justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">{l.name}</p>
                      <p className="text-[10px] text-body">{l.qty} × {formatMAD(l.unitPriceTTC)}</p>
                    </div>
                    <span className="font-bold tabular-nums shrink-0">{formatMAD(l.lineTTC)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-right">
                <div className="flex justify-between text-body">
                  <span>Total HT :</span>
                  <span className="tabular-nums font-semibold">{formatMAD(receiptModal.totalHT)}</span>
                </div>
                <div className="flex justify-between text-body">
                  <span>TVA (20%) :</span>
                  <span className="tabular-nums font-semibold">{formatMAD(receiptModal.totalTVA)}</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold border-t border-dashed border-line pt-1 text-ink">
                  <span>Total TTC :</span>
                  <span className="tabular-nums text-brand">{formatMAD(receiptModal.totalTTC)}</span>
                </div>
                {receiptModal.paymentMethod === "Espèces" ? (
                  <>
                    <div className="flex justify-between text-body pt-1 text-[11px]">
                      <span>Montant Reçu :</span>
                      <span className="tabular-nums">{formatMAD(receiptModal.amountTendered)}</span>
                    </div>
                    <div className="flex justify-between text-body text-[11px]">
                      <span>Monnaie Rendue :</span>
                      <span className="tabular-nums font-bold text-brand">{formatMAD(receiptModal.changeDue)}</span>
                    </div>
                  </>
                ) : null}
              </div>

              <div className="text-center pt-2 text-[11px] text-body">
                <p>Merci pour votre confiance !</p>
                <p>Conservez ce ticket pour la garantie matériel.</p>
              </div>
            </div>

            <div className="border-t border-line bg-panel p-3.5 flex gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink text-xs font-bold text-white hover:bg-black cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimer Ticket</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="min-h-[44px] px-4 rounded-xl border border-line bg-white text-xs font-bold text-body hover:bg-panel cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* DGI INVOICE / QUOTE PREVIEW MODAL — FACTURE CLASSIC FORMAT */}
      {previewDoc ? (() => {
        const displayClientName = randomClientOverride?.name ?? previewDoc.clientName;
        const displayClientIce = randomClientOverride?.ice ?? previewDoc.clientIce;
        const dateFormatted = previewDoc.createdAt.slice(0, 10).split("-").reverse().join("-");
        const docLabelUpper =
          previewDoc.stage === "FACTURE"
            ? "FACTURE"
            : previewDoc.stage === "DEVIS"
            ? "DEVIS"
            : previewDoc.stage === "BC"
            ? "BON DE COMMANDE"
            : previewDoc.stage === "BL"
            ? "BON DE LIVRAISON"
            : "AVOIR";
        const docPhraseNoun =
          previewDoc.stage === "FACTURE"
            ? "facture"
            : previewDoc.stage === "DEVIS"
            ? "devis"
            : previewDoc.stage === "BC"
            ? "commande"
            : previewDoc.stage === "BL"
            ? "livraison"
            : "avoir";
        const payCode =
          previewDoc.paymentMethod === "Espèces"
            ? "ESP"
            : previewDoc.paymentMethod === "Carte TPE"
            ? "TPE"
            : previewDoc.paymentMethod === "Chèque"
            ? "CHÈQUE"
            : "VIREMENT";

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
            role="dialog"
            aria-modal="true"
            aria-label={`Aperçu ${previewDoc.number}`}
          >
            <div className="w-full max-w-3xl rounded-xl border border-line bg-white overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-5 py-3 border-b border-line no-print bg-panel">
                <span className="text-sm font-bold text-ink">
                  {STAGE_LABELS[previewDoc.stage]} · {previewDoc.number}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const pick =
                        RANDOM_FACTURE_CLIENTS[
                          Math.floor(Math.random() * RANDOM_FACTURE_CLIENTS.length)
                        ];
                      setRandomClientOverride(pick);
                    }}
                    className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Client aléatoire</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDoc(null);
                      setRandomClientOverride(null);
                    }}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full text-body hover:bg-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* CLASSIC FACTURE SHEET */}
              <div className="p-6 sm:p-10 max-h-[78vh] overflow-y-auto bg-white text-black font-sans">
                {/* Top Gray Header Box */}
                <div className="border-[1.5px] border-black bg-[#bfbfbf] py-2.5 px-4 text-center">
                  <p className="text-xl sm:text-2xl font-bold tracking-wide uppercase text-black font-serif">
                    {RK_WORK_INFO.legalName.toUpperCase()}
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-black mt-0.5">
                    DISTRIBUTION INFORMATIQUE, RÉSEAUX &amp; ÉQUIPEMENTS
                  </p>
                </div>

                {/* Centered Underlined Metadata */}
                <div className="mt-4 text-center space-y-1.5 text-black">
                  <p className="text-xs font-bold underline underline-offset-2">
                    {RK_WORK_INFO.city.toUpperCase()} le : {dateFormatted}
                  </p>
                  <p className="text-sm font-bold underline underline-offset-2 uppercase">
                    CLIENT : {displayClientName}
                  </p>
                  <p className="text-xs font-bold underline underline-offset-2">
                    ICE : {displayClientIce}
                  </p>
                  <p className="text-sm sm:text-base font-bold underline underline-offset-2 uppercase pt-0.5">
                    {docLabelUpper} N:{previewDoc.number}
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wide">
                    {previewDoc.paymentMethod === "Espèces" ? "AU COMPTANT" : previewDoc.paymentMethod.toUpperCase()}
                  </p>
                </div>

                {/* Main Bordered Table */}
                <div className="mt-5">
                  <table className="w-full border-collapse text-xs text-black">
                    <thead>
                      <tr className="bg-[#bfbfbf]">
                        <th className="border-[1.5px] border-black py-1.5 px-2 text-center font-bold uppercase w-[46%]">
                          DESIGNATION
                        </th>
                        <th className="border-[1.5px] border-black py-1.5 px-2 text-center font-bold uppercase w-[10%]">
                          QTE
                        </th>
                        <th className="border-[1.5px] border-black py-1.5 px-2 text-center font-bold uppercase w-[14%]">
                          UNITE
                        </th>
                        <th className="border-[1.5px] border-black py-1.5 px-2 text-center font-bold uppercase w-[15%]">
                          P U HT
                        </th>
                        <th className="border-[1.5px] border-black py-1.5 px-2 text-center font-bold uppercase w-[15%]">
                          TOTAL HT
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewDoc.lines.map((l) => (
                        <tr key={l.productId}>
                          <td className="border-x-[1.5px] border-black py-1.5 px-2.5 text-center font-bold uppercase">
                            {l.name}
                          </td>
                          <td className="border-x-[1.5px] border-black py-1.5 px-2 text-center font-bold tabular-nums">
                            {l.qty}
                          </td>
                          <td className="border-x-[1.5px] border-black py-1.5 px-2 text-center font-bold uppercase">
                            PIÈCE
                          </td>
                          <td className="border-x-[1.5px] border-black py-1.5 px-2 text-right font-bold tabular-nums">
                            {formatFactureAmount(l.unitPriceHT)}
                          </td>
                          <td className="border-x-[1.5px] border-black py-1.5 px-2 text-right font-bold tabular-nums">
                            {formatFactureAmount(l.lineHT)}
                          </td>
                        </tr>
                      ))}
                      {/* Empty filler rows to preserve tall classic invoice box */}
                      <tr className="h-28">
                        <td className="border-x-[1.5px] border-b-[1.5px] border-black" />
                        <td className="border-x-[1.5px] border-b-[1.5px] border-black" />
                        <td className="border-x-[1.5px] border-b-[1.5px] border-black" />
                        <td className="border-x-[1.5px] border-b-[1.5px] border-black" />
                        <td className="border-x-[1.5px] border-b-[1.5px] border-black" />
                      </tr>
                      {/* Totals Block */}
                      <tr>
                        <td colSpan={2} />
                        <td
                          colSpan={2}
                          className="border-[1.5px] border-black bg-[#bfbfbf] py-1.5 px-2 text-center font-bold uppercase"
                        >
                          TOTAL HT
                        </td>
                        <td className="border-[1.5px] border-black py-1.5 px-2 text-right font-bold tabular-nums">
                          {formatFactureAmount(previewDoc.totalHT)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={2} />
                        <td
                          colSpan={2}
                          className="border-[1.5px] border-black bg-[#bfbfbf] py-1.5 px-2 text-center font-bold uppercase"
                        >
                          TVA 20%
                        </td>
                        <td className="border-[1.5px] border-black py-1.5 px-2 text-right font-bold tabular-nums">
                          {formatFactureAmount(previewDoc.totalTVA)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={2} />
                        <td
                          colSpan={2}
                          className="border-[1.5px] border-black bg-[#bfbfbf] py-1.5 px-2 text-center font-bold uppercase"
                        >
                          TOTAL TTC
                        </td>
                        <td className="border-[1.5px] border-black py-1.5 px-2 text-right font-bold tabular-nums">
                          {formatFactureAmount(previewDoc.totalTTC)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Legal Amount in Words & Payment Line */}
                <div className="mt-10 space-y-4 text-xs text-black">
                  <p className="text-center font-bold">
                    Arrêtée la présente {docPhraseNoun} à la somme de :{numberToFrenchWords(previewDoc.totalTTC)}
                  </p>
                  <p className="font-bold uppercase">
                    PAYE: {payCode}
                  </p>
                </div>

                {/* Bottom Centered Underlined Legal Footer */}
                <div className="mt-16 pt-4 text-center space-y-1 text-[11px] font-bold text-black">
                  <p className="underline underline-offset-2">
                    Adress :{RK_WORK_INFO.storeAddress.toUpperCase()}
                  </p>
                  <p className="underline underline-offset-2">
                    IF:{RK_WORK_INFO.ifFiscal} - PATENTE: {RK_WORK_INFO.patente} - RC:{RK_WORK_INFO.rc}
                  </p>
                  <p className="underline underline-offset-2">
                    ICE :{RK_WORK_INFO.ice}
                  </p>
                </div>
              </div>

              <div className="border-t border-line bg-panel px-5 py-3 flex items-center justify-end gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-bold text-white hover:bg-black cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimer / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewDoc(null);
                    setRandomClientOverride(null);
                  }}
                  className="min-h-[42px] px-4 rounded-lg border border-line bg-white text-xs font-bold text-body hover:bg-panel cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        );
      })() : null}

      {/* WEB ORDER DETAILS MODAL */}
      {previewOrder ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-label={`Détails commande ${previewOrder.orderNumber}`}
        >
          <div className="w-full max-w-2xl rounded-2xl border border-line bg-white overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-line no-print bg-panel">
              <span className="text-sm font-bold text-ink">
                Bon de commande · {previewOrder.orderNumber}
              </span>
              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-body hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs text-ink">
              <div className="flex justify-between border-b border-line pb-3">
                <div>
                  <p className="font-bold text-sm text-ink">{previewOrder.clientName}</p>
                  <p className="text-body">{previewOrder.clientPhone}</p>
                  <p className="text-body">{previewOrder.clientCity} · {previewOrder.clientAddress}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-body">{previewOrder.createdAt.slice(0, 10)}</p>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${ORDER_STATUS_BADGES[previewOrder.status]}`}>
                    {ORDER_STATUS_LABELS[previewOrder.status]}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-line">
                {previewOrder.items.map((it) => (
                  <li key={it.productId} className="py-2 flex justify-between">
                    <div>
                      <p className="font-bold text-ink">{it.name}</p>
                      <p className="text-[11px] text-body font-mono">{it.sku}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-bold text-ink">{it.qty} × {formatMAD(it.unitPriceTTC)}</p>
                      <p className="text-[11px] text-brand font-extrabold">{formatMAD(it.lineTTC)}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex justify-between items-center border-t border-line pt-3 text-sm font-extrabold">
                <span>Total de la commande TTC :</span>
                <span className="text-brand tabular-nums">{formatMAD(previewOrder.totalTTC)}</span>
              </div>
            </div>

            <div className="border-t border-line bg-panel p-3.5 flex flex-wrap gap-2 justify-end no-print">
              <button
                type="button"
                onClick={() => {
                  loadWebOrderIntoPos(previewOrder);
                  setPreviewOrder(null);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-bold text-white hover:bg-black cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Encaisser au Comptoir POS</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-xs font-bold text-ink hover:bg-panel cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimer</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewOrder(null)}
                className="min-h-[44px] px-4 rounded-xl border border-line bg-white text-xs font-bold text-body hover:bg-panel cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* WEB PICKUP QUICK DRAWER FOR POS */}
      {webPickupDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Commandes en attente de retrait"
        >
          <div className="fixed inset-0" onClick={() => setWebPickupDrawerOpen(false)} />
          <div className="relative z-10 w-full max-w-md h-full bg-white border-l border-line shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-line bg-panel">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-ink">Retraits Web en Magasin</h3>
              </div>
              <button
                type="button"
                onClick={() => setWebPickupDrawerOpen(false)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {webOrders
                .filter((o) => o.status !== "ANNULEE" && o.status !== "LIVREE")
                .map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border border-line p-3.5 space-y-2 hover:border-brand transition-colors bg-white shadow-xs"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-extrabold text-sm text-ink">{order.orderNumber}</p>
                        <p className="font-bold text-xs text-ink">{order.clientName}</p>
                        <p className="text-[11px] text-body">{order.clientPhone} · {order.clientCity}</p>
                      </div>
                      <span className="font-extrabold text-sm text-brand tabular-nums">
                        {formatMAD(order.totalTTC)}
                      </span>
                    </div>

                    <p className="text-xs text-body line-clamp-1 border-t border-line pt-1.5">
                      {order.items.reduce((a, b) => a + b.qty, 0)} article(s) : {order.items.map((i) => i.name).join(", ")}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        loadWebOrderIntoPos(order);
                        setWebPickupDrawerOpen(false);
                      }}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand text-xs font-bold text-white hover:bg-brand-hover cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Charger sur la caisse &amp; Encaisser</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* DEMO RESET CONFIRMATION MODAL */}
      {resetConfirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmation de réinitialisation"
        >
          <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink">Réinitialiser la Démo ?</h3>
                <p className="text-xs text-body">Restaurer les stocks réels et jeux d&apos;essai.</p>
              </div>
            </div>

            <p className="text-xs text-body leading-relaxed">
              Cette action restaure les 356 articles, les stocks initiaux d&apos;El Jadida, les devis et les commandes de démonstration.
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetDemoState();
                  setResetConfirmOpen(false);
                  setNotification({
                    type: "ok",
                    text: "Base de données réinitialisée aux stocks et fixtures de départ.",
                  });
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-red-600 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                Oui, Réinitialiser
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-line bg-white text-xs font-bold text-body hover:bg-panel cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* HELD TICKETS DRAWER */}
      {heldTicketsDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Tickets en attente"
        >
          <div className="fixed inset-0" onClick={() => setHeldTicketsDrawerOpen(false)} />
          <div className="relative z-10 w-full max-w-md h-full bg-white border-l border-line shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-line bg-panel">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-600" />
                <div>
                  <h3 className="text-sm font-bold text-ink">Tickets en Attente</h3>
                  <p className="text-[11px] text-body">{heldTickets.length} ticket(s) sauvegardé(s)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHeldTicketsDrawerOpen(false)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {heldTickets.length === 0 ? (
                <div className="py-12 text-center text-xs text-body">
                  Aucun ticket en attente pour le moment.
                </div>
              ) : (
                heldTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="rounded-xl border border-line p-3.5 space-y-2 hover:border-amber-400 transition-colors bg-white shadow-xs"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-extrabold text-sm text-ink">{ticket.clientName || "Client Comptoir"}</p>
                        <p className="text-[11px] text-body">
                          {new Date(ticket.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · {ticket.items.reduce((s, it) => s + it.quantity, 0)} article(s)
                        </p>
                      </div>
                      <span className="font-extrabold text-sm text-amber-700 tabular-nums">
                        {formatMAD(ticket.totalTTC)}
                      </span>
                    </div>

                    <div className="text-xs text-body border-t border-line pt-1.5 space-y-1">
                      {ticket.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between text-[11px]">
                          <span className="truncate pr-2">{it.name} x{it.quantity}</span>
                          <span className="tabular-nums font-semibold">{formatMAD(it.priceTTC * it.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleResumeTicket(ticket.id)}
                        className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reprendre le ticket</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHeldTicket(ticket.id)}
                        className="min-h-[36px] px-3 inline-flex items-center justify-center rounded-lg border border-line bg-white text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* V2 MODALS */}
      <ShiftZModal
        isOpen={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        activeShift={activeShift}
        shiftHistory={shiftHistory}
        onOpenShift={openRegisterShift}
        onCloseShift={closeRegisterShift}
      />

      <MultiLineQuoteModal
        isOpen={multiLineQuoteOpen}
        onClose={() => setMultiLineQuoteOpen(false)}
        products={products}
        clients={DEMO_B2B_CLIENTS}
        onCreateDevis={(params) => {
          const doc = createDevis({ ...params, isDemoFixture: false });
          setPreviewDoc(doc);
          setNotification({
            type: "ok",
            text: `Devis multi-lignes créé (${doc.number}) avec succès.`,
          });
          return doc;
        }}
      />

      <StockAdjustmentModal
        isOpen={stockAdjModalOpen}
        onClose={() => {
          setStockAdjModalOpen(false);
          setSelectedStockProduct(null);
        }}
        products={products}
        getStock={getStock}
        stockAdjustments={stockAdjustments}
        onAdjustStock={adjustStock}
        initialProduct={selectedStockProduct}
      />
    </div>
  );
}
