"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  B2BClientProfile,
  CartItem,
  DocumentLine,
  ErpDocument,
  HeldTicketRecord,
  PaymentMethod,
  PosSaleRecord,
  ProductRecord,
  RegisterShift,
  SplitPaymentDetail,
  StockAdjustmentRecord,
  TaxDisplayMode,
  WebOrderItem,
  WebOrderRecord,
  WebOrderStatus,
} from "@/lib/types";
import {
  buildDocumentLine,
  computeDocumentTotals,
  roundMAD,
  buildWhatsAppUrl,
  buildOrderWhatsAppDarija,
} from "@/lib/fiscal";
import { RK_WORK_INFO } from "@/lib/store-info";

export const DEMO_B2B_CLIENTS: B2BClientProfile[] = [
  {
    id: "cli-ucd",
    name: "Université Chouaïb Doukkali — Présidence",
    ice: "001584210000018",
    city: "El Jadida",
    sector: "Marché Public · Enseignement Supérieur",
    isDemoFixture: true,
  },
  {
    id: "cli-fsj",
    name: "Faculté des Sciences El Jadida",
    ice: "001584210000042",
    city: "El Jadida",
    sector: "Marché Public · Laboratoires & Équipement",
    isDemoFixture: true,
  },
  {
    id: "cli-encg",
    name: "ENCG El Jadida",
    ice: "001584210000067",
    city: "El Jadida",
    sector: "Marché Public · Administration",
    isDemoFixture: true,
  },
  {
    id: "cli-doukkala",
    name: "Doukkala Logistique & Services SARL",
    ice: "002348912000051",
    city: "El Jadida",
    sector: "PME · Transport & Bureautique",
    isDemoFixture: true,
  },
  {
    id: "cli-jorf",
    name: "Jorf Engineering & Maintenance SA",
    ice: "001894320000093",
    city: "Jorf Lasfar",
    sector: "Industrie · Réseau & Vidéosurveillance",
    isDemoFixture: true,
  },
];

interface PersistedState {
  version: number;
  taxMode: TaxDisplayMode;
  cart: CartItem[];
  stockMap: Record<number, number>;
  documents: ErpDocument[];
  posSales: PosSaleRecord[];
  webOrders: WebOrderRecord[];
  activeShift: RegisterShift | null;
  shiftHistory: RegisterShift[];
  stockAdjustments: StockAdjustmentRecord[];
  heldTickets: HeldTicketRecord[];
  seqCounter: number;
}

const STORAGE_KEY = "rkwork_eljadida_suite_v2";
const CHANNEL_NAME = "rkwork_eljadida_sync";

function buildInitialSeedState(products: ProductRecord[]): PersistedState {
  const stockMap: Record<number, number> = {};
  for (const p of products) {
    stockMap[p.id] = p.stockQty;
  }

  const pickByBrandOrIndex = (brandHint: string, fallbackIdx: number) => {
    const found = products.find(
      (p) =>
        p.brand.toLowerCase().includes(brandHint.toLowerCase()) &&
        p.priceTTC >= 400
    );
    return found || products[fallbackIdx % products.length];
  };

  const pLenovo = pickByBrandOrIndex("lenovo", 0);
  const pGrandstream = pickByBrandOrIndex("grandstream", 1);
  const pHp = pickByBrandOrIndex("hp", 2);
  const pApc = pickByBrandOrIndex("apc", 3);
  const pSamsung = pickByBrandOrIndex("samsung", 4);
  const pEpson = pickByBrandOrIndex("epson", 5);

  const l1 = [buildDocumentLine(pLenovo, 4), buildDocumentLine(pApc, 2)];
  const t1 = computeDocumentTotals(l1);

  const l2 = [buildDocumentLine(pGrandstream, 6), buildDocumentLine(pHp, 3)];
  const t2 = computeDocumentTotals(l2);

  const l3 = [buildDocumentLine(pSamsung, 3)];
  const t3 = computeDocumentTotals(l3);

  const l4 = [buildDocumentLine(pEpson, 5), buildDocumentLine(pLenovo, 2)];
  const t4 = computeDocumentTotals(l4);

  const lPos = [buildDocumentLine(pHp, 1)];
  const tPos = computeDocumentTotals(lPos);

  const documents: ErpDocument[] = [
    {
      id: "doc-dev-041",
      number: "DEV-2026-041",
      stage: "DEVIS",
      createdAt: "2026-11-25T09:30:00Z",
      updatedAt: "2026-11-25T09:30:00Z",
      dueDate: "2026-12-25",
      clientName: DEMO_B2B_CLIENTS[1].name,
      clientIce: DEMO_B2B_CLIENTS[1].ice,
      clientCity: DEMO_B2B_CLIENTS[1].city,
      tenderRef: "AO-FSJ-2026/14",
      paymentMethod: "Virement / Bon Admin",
      paymentStatus: "En cours",
      stockDeducted: false,
      lockedFiscal: false,
      lines: l1,
      ...t1,
      isDemoFixture: true,
    },
    {
      id: "doc-bc-038",
      number: "BC-2026-038",
      stage: "BC",
      createdAt: "2026-11-24T14:15:00Z",
      updatedAt: "2026-11-24T16:00:00Z",
      dueDate: "2026-12-24",
      clientName: DEMO_B2B_CLIENTS[2].name,
      clientIce: DEMO_B2B_CLIENTS[2].ice,
      clientCity: DEMO_B2B_CLIENTS[2].city,
      tenderRef: "BC-ENCG-2026/09",
      paymentMethod: "Virement / Bon Admin",
      paymentStatus: "En cours",
      stockDeducted: false,
      lockedFiscal: false,
      sourceDevisNumber: "DEV-2026-036",
      lines: l2,
      ...t2,
      isDemoFixture: true,
    },
    {
      id: "doc-bl-034",
      number: "BL-2026-034",
      stage: "BL",
      createdAt: "2026-11-22T11:00:00Z",
      updatedAt: "2026-11-22T15:40:00Z",
      dueDate: "2026-12-22",
      clientName: DEMO_B2B_CLIENTS[3].name,
      clientIce: DEMO_B2B_CLIENTS[3].ice,
      clientCity: DEMO_B2B_CLIENTS[3].city,
      paymentMethod: "Chèque",
      paymentStatus: "Non payée",
      stockDeducted: true,
      lockedFiscal: false,
      sourceDevisNumber: "DEV-2026-031",
      lines: l3,
      ...t3,
      isDemoFixture: true,
    },
    {
      id: "doc-fa-029",
      number: "FA-2026-029",
      stage: "FACTURE",
      createdAt: "2026-11-20T10:20:00Z",
      updatedAt: "2026-11-21T16:45:00Z",
      dueDate: "2026-12-20",
      clientName: DEMO_B2B_CLIENTS[0].name,
      clientIce: DEMO_B2B_CLIENTS[0].ice,
      clientCity: DEMO_B2B_CLIENTS[0].city,
      tenderRef: "M-UCD-2026/03",
      paymentMethod: "Virement / Bon Admin",
      paymentStatus: "Payée",
      stockDeducted: true,
      lockedFiscal: true,
      sourceDevisNumber: "DEV-2026-024",
      lines: l4,
      ...t4,
      isDemoFixture: true,
    },
  ];

  const posSales: PosSaleRecord[] = [
    {
      id: "pos-seed-1",
      ticketNumber: "TKT-2026-0118",
      createdAt: "2026-11-27T09:15:00Z",
      clientName: "Client Comptoir (AU COMPTANT)",
      clientIce: "",
      paymentMethod: "Espèces",
      amountTendered: Math.ceil(tPos.totalTTC / 100) * 100,
      changeDue: roundMAD(Math.ceil(tPos.totalTTC / 100) * 100 - tPos.totalTTC),
      lines: lPos,
      ...tPos,
    },
  ];

  const webOrders: WebOrderRecord[] = [
    {
      id: "cmd-seed-01",
      orderNumber: "CMD-2026-0050",
      createdAt: "2026-11-27T11:45:00Z",
      updatedAt: "2026-11-27T11:50:00Z",
      clientName: "Yassine Mansouri",
      clientPhone: "0661482910",
      clientCity: "Casablanca",
      clientAddress: "Bd Zerktouni, Immeuble Al Atlas, 4ème étage",
      orderType: "cod",
      status: "CONFIRMEE_WHATSAPP",
      stockDeducted: true,
      whatsappSent: true,
      items: [
        {
          productId: pGrandstream.id,
          sku: pGrandstream.sku,
          name: pGrandstream.name,
          brand: pGrandstream.brand,
          qty: 2,
          unitPriceTTC: pGrandstream.priceTTC,
          unitPriceHT: roundMAD(pGrandstream.priceTTC / 1.2),
          lineTTC: roundMAD(pGrandstream.priceTTC * 2),
          image: pGrandstream.image,
        },
      ],
      totalHT: roundMAD((pGrandstream.priceTTC * 2) / 1.2),
      totalTVA: roundMAD((pGrandstream.priceTTC * 2) - ((pGrandstream.priceTTC * 2) / 1.2)),
      totalTTC: roundMAD(pGrandstream.priceTTC * 2),
      notes: "Livraison express demandée Casablanca.",
      source: "web",
    },
    {
      id: "cmd-seed-02",
      orderNumber: "CMD-2026-0049",
      createdAt: "2026-11-27T10:15:00Z",
      updatedAt: "2026-11-27T10:20:00Z",
      clientName: "Driss El Alami",
      clientPhone: "0662193847",
      clientCity: "El Jadida",
      clientAddress: "Hay Essalam, Résidence Al Manar",
      orderType: "cod",
      status: "EN_LIVRAISON",
      stockDeducted: true,
      whatsappSent: true,
      items: [
        {
          productId: pLenovo.id,
          sku: pLenovo.sku,
          name: pLenovo.name,
          brand: pLenovo.brand,
          qty: 1,
          unitPriceTTC: pLenovo.priceTTC,
          unitPriceHT: roundMAD(pLenovo.priceTTC / 1.2),
          lineTTC: roundMAD(pLenovo.priceTTC * 1),
          image: pLenovo.image,
        },
      ],
      totalHT: roundMAD(pLenovo.priceTTC / 1.2),
      totalTVA: roundMAD(pLenovo.priceTTC - pLenovo.priceTTC / 1.2),
      totalTTC: roundMAD(pLenovo.priceTTC),
      notes: "Retrait au magasin ou livraison locale.",
      source: "web",
    },
    {
      id: "cmd-seed-03",
      orderNumber: "CMD-2026-0048",
      createdAt: "2026-11-26T16:30:00Z",
      updatedAt: "2026-11-26T17:00:00Z",
      clientName: "Société Doukkala Tech SARL",
      clientPhone: "0661839201",
      clientCity: "El Jadida",
      clientAddress: "Zone Industrielle Jorf Lasfar",
      clientIce: "002348912000051",
      orderType: "proforma",
      status: "LIVREE",
      stockDeducted: true,
      whatsappSent: true,
      items: [
        {
          productId: pSamsung.id,
          sku: pSamsung.sku,
          name: pSamsung.name,
          brand: pSamsung.brand,
          qty: 3,
          unitPriceTTC: pSamsung.priceTTC,
          unitPriceHT: roundMAD(pSamsung.priceTTC / 1.2),
          lineTTC: roundMAD(pSamsung.priceTTC * 3),
          image: pSamsung.image,
        },
      ],
      totalHT: roundMAD((pSamsung.priceTTC * 3) / 1.2),
      totalTVA: roundMAD((pSamsung.priceTTC * 3) - ((pSamsung.priceTTC * 3) / 1.2)),
      totalTTC: roundMAD(pSamsung.priceTTC * 3),
      notes: "Bon de commande officiel remis au livreur.",
      source: "web",
      linkedDocumentNumber: "BL-2026-0034",
    },
  ];

  const initialShift: RegisterShift = {
    id: "shift-seed-today",
    openedAt: new Date(Date.now() - 3600 * 4 * 1000).toISOString(),
    cashierName: "Karim (Caisse Comptoir)",
    openingCash: 500,
    totalCashSales: tPos.totalTTC,
    totalCardSales: 0,
    totalCheckSales: 0,
    totalCreditSales: 0,
    totalSalesTTC: tPos.totalTTC,
    ticketCount: 1,
    status: "OPEN",
    notes: "Fond de caisse 500 DH initialisé.",
  };

  return {
    version: 3,
    taxMode: "TTC",
    cart: [],
    stockMap,
    documents,
    posSales,
    webOrders,
    activeShift: initialShift,
    shiftHistory: [],
    stockAdjustments: [],
    heldTickets: [],
    seqCounter: 52,
  };
}

interface ErpContextValue {
  products: ProductRecord[];
  taxMode: TaxDisplayMode;
  setTaxMode: (mode: TaxDisplayMode) => void;
  cart: CartItem[];
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: ProductRecord, qty?: number) => void;
  updateCartQty: (productId: number, qty: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotalTTC: number;
  cartTotalHT: number;
  getStock: (productId: number) => number;
  documents: ErpDocument[];
  posSales: PosSaleRecord[];
  webOrders: WebOrderRecord[];
  activeShift: RegisterShift | null;
  shiftHistory: RegisterShift[];
  openRegisterShift: (cashierName: string, openingCash: number) => RegisterShift;
  closeRegisterShift: (actualCash: number, notes?: string) => RegisterShift;
  heldTickets: HeldTicketRecord[];
  holdTicket: (items: CartItem[], clientName?: string, clientIce?: string, notes?: string) => HeldTicketRecord;
  resumeTicket: (id: string) => HeldTicketRecord | null;
  deleteHeldTicket: (id: string) => void;
  stockAdjustments: StockAdjustmentRecord[];
  adjustStock: (sku: string, actualStock: number, reason: string, user?: string) => { ok: boolean; error?: string };
  completePosSale: (params: {
    clientName: string;
    clientIce: string;
    paymentMethod: PaymentMethod;
    splitPayments?: SplitPaymentDetail[];
    amountTendered: number;
    items: { product: ProductRecord; qty: number }[];
  }) => { ok: true; sale: PosSaleRecord } | { ok: false; error: string };
  createDevis: (params: {
    clientName: string;
    clientIce: string;
    clientCity: string;
    tenderRef?: string;
    paymentMethod: PaymentMethod;
    items: { product: ProductRecord; qty: number }[];
    isDemoFixture?: boolean;
  }) => ErpDocument;
  createWebOrder: (params: {
    clientName: string;
    clientPhone: string;
    clientCity: string;
    clientAddress: string;
    clientIce?: string;
    orderType: "cod" | "proforma";
    notes?: string;
  }) => { ok: true; order: WebOrderRecord; whatsAppUrl: string } | { ok: false; error: string };
  confirmWebOrderWhatsApp: (orderId: string) => void;
  updateWebOrderStatus: (orderId: string, status: WebOrderStatus) => void;
  convertWebOrderToBL: (
    orderId: string
  ) => { ok: true; doc: ErpDocument } | { ok: false; error: string };
  cancelWebOrderAndRestock: (
    orderId: string
  ) => { ok: true } | { ok: false; error: string };
  advanceDocumentStage: (
    docId: string
  ) => { ok: true; doc: ErpDocument } | { ok: false; error: string };
  createAvoirFromFacture: (
    docId: string
  ) => { ok: true; doc: ErpDocument } | { ok: false; error: string };
  markDocumentPaid: (docId: string) => void;
  resetDemoState: () => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export function ErpProvider({
  products,
  children,
}: {
  products: ProductRecord[];
  children: React.ReactNode;
}) {
  const [state, setState] = useState<PersistedState>(() =>
    buildInitialSeedState(products)
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (
          parsed &&
          (parsed.version === 1 || parsed.version === 2) &&
          parsed.stockMap &&
          parsed.documents
        ) {
          setState({
            ...parsed,
            version: 2,
            webOrders: Array.isArray(parsed.webOrders)
              ? parsed.webOrders
              : buildInitialSeedState(products).webOrders,
          });
        }
      }
    } catch {
      // Fall back to fresh seed state
    } finally {
      setHydrated(true);
    }
  }, [products]);

  // Persist to localStorage & broadcast across tabs
  const commitState = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel(CHANNEL_NAME);
          ch.postMessage({ type: "SYNC_STATE", payload: next });
          ch.close();
        }
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!hydrated || typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (ev) => {
      if (ev.data?.type === "SYNC_STATE" && ev.data?.payload) {
        setState(ev.data.payload as PersistedState);
      }
    };
    return () => ch.close();
  }, [hydrated]);

  const setTaxMode = useCallback(
    (mode: TaxDisplayMode) => {
      commitState((prev) => ({ ...prev, taxMode: mode }));
    },
    [commitState]
  );

  const addToCart = useCallback(
    (product: ProductRecord, qty = 1) => {
      commitState((prev) => {
        const existing = prev.cart.find((c) => c.productId === product.id);
        const nextCart = existing
          ? prev.cart.map((c) =>
              c.productId === product.id
                ? { ...c, quantity: c.quantity + qty }
                : c
            )
          : [
              ...prev.cart,
              {
                productId: product.id,
                slug: product.slug,
                name: product.name,
                sku: product.sku,
                brand: product.brand,
                priceTTC: product.priceTTC,
                priceHT: product.priceHT,
                image: product.image,
                quantity: qty,
              },
            ];
        return { ...prev, cart: nextCart };
      });
    },
    [commitState]
  );

  const updateCartQty = useCallback(
    (productId: number, qty: number) => {
      commitState((prev) => ({
        ...prev,
        cart:
          qty <= 0
            ? prev.cart.filter((c) => c.productId !== productId)
            : prev.cart.map((c) =>
                c.productId === productId ? { ...c, quantity: qty } : c
              ),
      }));
    },
    [commitState]
  );

  const removeFromCart = useCallback(
    (productId: number) => {
      commitState((prev) => ({
        ...prev,
        cart: prev.cart.filter((c) => c.productId !== productId),
      }));
    },
    [commitState]
  );

  const clearCart = useCallback(() => {
    commitState((prev) => ({ ...prev, cart: [] }));
  }, [commitState]);

  const getStock = useCallback(
    (productId: number) => state.stockMap[productId] ?? 0,
    [state.stockMap]
  );

  const openRegisterShift = useCallback(
    (cashierName: string, openingCash: number): RegisterShift => {
      const now = new Date().toISOString();
      const newShift: RegisterShift = {
        id: `shift-${Date.now()}`,
        openedAt: now,
        cashierName: cashierName.trim() || "Caissier",
        openingCash: roundMAD(Math.max(0, openingCash)),
        totalCashSales: 0,
        totalCardSales: 0,
        totalCheckSales: 0,
        totalCreditSales: 0,
        totalSalesTTC: 0,
        ticketCount: 0,
        status: "OPEN",
      };
      commitState((prev) => ({
        ...prev,
        activeShift: newShift,
      }));
      return newShift;
    },
    [commitState]
  );

  const closeRegisterShift = useCallback(
    (actualCash: number, notes?: string): RegisterShift => {
      const current = state.activeShift;
      if (!current) throw new Error("Aucune session de caisse active à clôturer.");
      const now = new Date().toISOString();
      const expectedCash = roundMAD(current.openingCash + current.totalCashSales);
      const counted = roundMAD(actualCash);
      const diff = roundMAD(counted - expectedCash);

      const closedShift: RegisterShift = {
        ...current,
        closedAt: now,
        status: "CLOSED",
        closingCashExpected: expectedCash,
        closingCashActual: counted,
        cashDifference: diff,
        notes: notes?.trim() || undefined,
      };

      commitState((prev) => ({
        ...prev,
        activeShift: null,
        shiftHistory: [closedShift, ...(prev.shiftHistory || [])],
      }));

      return closedShift;
    },
    [state.activeShift, commitState]
  );

  const holdTicket = useCallback(
    (items: CartItem[], clientName?: string, clientIce?: string, notes?: string): HeldTicketRecord => {
      const held: HeldTicketRecord = {
        id: `held-${Date.now()}`,
        createdAt: new Date().toISOString(),
        clientName: clientName?.trim() || "Client en attente",
        clientIce: clientIce?.trim() || "",
        items: [...items],
        totalTTC: roundMAD(items.reduce((acc, i) => acc + i.priceTTC * i.quantity, 0)),
        notes,
      };
      commitState((prev) => ({
        ...prev,
        heldTickets: [held, ...(prev.heldTickets || [])],
      }));
      return held;
    },
    [commitState]
  );

  const resumeTicket = useCallback(
    (id: string): HeldTicketRecord | null => {
      const found = state.heldTickets?.find((t) => t.id === id) || null;
      if (found) {
        commitState((prev) => ({
          ...prev,
          heldTickets: (prev.heldTickets || []).filter((t) => t.id !== id),
        }));
      }
      return found;
    },
    [state.heldTickets, commitState]
  );

  const deleteHeldTicket = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        heldTickets: (prev.heldTickets || []).filter((t) => t.id !== id),
      }));
    },
    [commitState]
  );

  const adjustStock = useCallback(
    (sku: string, actualStock: number, reason: string, user = "Responsable Stock"): { ok: boolean; error?: string } => {
      const product = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (!product) return { ok: false, error: `SKU inconnu : ${sku}` };
      const current = state.stockMap[product.id] ?? 0;
      const target = Math.max(0, Math.floor(actualStock));
      const delta = target - current;

      const record: StockAdjustmentRecord = {
        id: `adj-${Date.now()}`,
        date: new Date().toISOString(),
        sku: product.sku,
        name: product.name,
        previousStock: current,
        actualStock: target,
        delta,
        reason: reason.trim() || "Inventaire physique",
        adjustedBy: user,
      };

      commitState((prev) => ({
        ...prev,
        stockMap: {
          ...prev.stockMap,
          [product.id]: target,
        },
        stockAdjustments: [record, ...(prev.stockAdjustments || [])],
      }));

      return { ok: true };
    },
    [products, state.stockMap, commitState]
  );

  const completePosSale = useCallback(
    (params: {
      clientName: string;
      clientIce: string;
      paymentMethod: PaymentMethod;
      splitPayments?: SplitPaymentDetail[];
      amountTendered: number;
      items: { product: ProductRecord; qty: number }[];
    }): { ok: true; sale: PosSaleRecord } | { ok: false; error: string } => {
      if (params.items.length === 0) {
        return { ok: false, error: "Le panier caisse est vide." };
      }
      for (const item of params.items) {
        const available = state.stockMap[item.product.id] ?? 0;
        if (available < item.qty) {
          return {
            ok: false,
            error: `Stock insuffisant pour ${item.product.sku} (${available} dispo, ${item.qty} demandé).`,
          };
        }
      }

      const lines = params.items.map((i) => buildDocumentLine(i.product, i.qty));
      const totals = computeDocumentTotals(lines);
      const nextSeq = state.seqCounter + 1;
      const ticketNumber = `TKT-2026-${String(nextSeq).padStart(4, "0")}`;

      const isSplit = Boolean(params.splitPayments && params.splitPayments.length > 0);
      const effectiveMethod = isSplit ? "Mixte / Split" : params.paymentMethod;

      let tendered = totals.totalTTC;
      if (!isSplit && params.paymentMethod === "Espèces") {
        tendered = Math.max(totals.totalTTC, params.amountTendered);
      } else if (isSplit && params.splitPayments) {
        tendered = params.splitPayments.reduce((acc, s) => acc + s.amount, 0);
      }

      const sale: PosSaleRecord = {
        id: `pos-${Date.now()}`,
        ticketNumber,
        createdAt: new Date().toISOString(),
        clientName: params.clientName.trim() || "Client Comptoir (AU COMPTANT)",
        clientIce: params.clientIce.trim(),
        paymentMethod: effectiveMethod,
        splitPayments: isSplit ? params.splitPayments : undefined,
        amountTendered: roundMAD(tendered),
        changeDue: roundMAD(Math.max(0, tendered - totals.totalTTC)),
        lines,
        ...totals,
        shiftId: state.activeShift?.id,
      };

      const linkedInvoice: ErpDocument | null = sale.clientIce
        ? {
            id: `doc-pos-${Date.now()}`,
            number: `FA-POS-${String(nextSeq).padStart(4, "0")}`,
            stage: "FACTURE",
            createdAt: sale.createdAt,
            updatedAt: sale.createdAt,
            dueDate: sale.createdAt.slice(0, 10),
            clientName: sale.clientName,
            clientIce: sale.clientIce,
            clientCity: "El Jadida (Comptoir)",
            paymentMethod: sale.paymentMethod,
            paymentStatus: "Payée",
            stockDeducted: true,
            lockedFiscal: true,
            lines,
            ...totals,
            isDemoFixture: false,
          }
        : null;

      commitState((prev) => {
        const nextStock = { ...prev.stockMap };
        for (const item of params.items) {
          nextStock[item.product.id] = Math.max(
            0,
            (nextStock[item.product.id] ?? 0) - item.qty
          );
        }

        // Update activeShift totals if open
        let nextShift = prev.activeShift;
        if (nextShift) {
          let cashAdd = 0;
          let cardAdd = 0;
          let checkAdd = 0;
          let otherAdd = 0;

          if (isSplit && params.splitPayments) {
            for (const sp of params.splitPayments) {
              if (sp.method === "Espèces") cashAdd += sp.amount;
              else if (sp.method === "Carte TPE") cardAdd += sp.amount;
              else if (sp.method === "Chèque") checkAdd += sp.amount;
              else otherAdd += sp.amount;
            }
          } else {
            if (params.paymentMethod === "Espèces") cashAdd = totals.totalTTC;
            else if (params.paymentMethod === "Carte TPE") cardAdd = totals.totalTTC;
            else if (params.paymentMethod === "Chèque") checkAdd = totals.totalTTC;
            else otherAdd = totals.totalTTC;
          }

          nextShift = {
            ...nextShift,
            totalCashSales: roundMAD(nextShift.totalCashSales + cashAdd),
            totalCardSales: roundMAD(nextShift.totalCardSales + cardAdd),
            totalCheckSales: roundMAD(nextShift.totalCheckSales + checkAdd),
            totalCreditSales: roundMAD(nextShift.totalCreditSales + otherAdd),
            totalSalesTTC: roundMAD(nextShift.totalSalesTTC + totals.totalTTC),
            ticketCount: nextShift.ticketCount + 1,
          };
        }

        return {
          ...prev,
          stockMap: nextStock,
          posSales: [sale, ...prev.posSales],
          activeShift: nextShift,
          documents: linkedInvoice
            ? [linkedInvoice, ...prev.documents]
            : prev.documents,
          seqCounter: nextSeq,
        };
      });

      return { ok: true, sale };
    },
    [state.stockMap, state.seqCounter, state.activeShift, commitState]
  );

  const createDevis = useCallback(
    (params: {
      clientName: string;
      clientIce: string;
      clientCity: string;
      tenderRef?: string;
      paymentMethod: PaymentMethod;
      items: { product: ProductRecord; qty: number }[];
      isDemoFixture?: boolean;
    }): ErpDocument => {
      const lines = params.items.map((i) => buildDocumentLine(i.product, i.qty));
      const totals = computeDocumentTotals(lines);
      const nextSeq = state.seqCounter + 1;
      const now = new Date().toISOString();
      const due = new Date(Date.now() + 30 * 86400 * 1000)
        .toISOString()
        .slice(0, 10);

      const newDoc: ErpDocument = {
        id: `doc-${Date.now()}`,
        number: `DEV-2026-${String(nextSeq).padStart(4, "0")}`,
        stage: "DEVIS",
        createdAt: now,
        updatedAt: now,
        dueDate: due,
        clientName: params.clientName.trim(),
        clientIce: params.clientIce.trim(),
        clientCity: params.clientCity.trim() || "El Jadida",
        tenderRef: params.tenderRef?.trim() || undefined,
        paymentMethod: params.paymentMethod,
        paymentStatus: "En cours",
        stockDeducted: false,
        lockedFiscal: false,
        lines,
        ...totals,
        isDemoFixture: Boolean(params.isDemoFixture),
      };

      commitState((prev) => ({
        ...prev,
        documents: [newDoc, ...prev.documents],
        seqCounter: nextSeq,
      }));

      return newDoc;
    },
    [state.seqCounter, commitState]
  );

  const createWebOrder = useCallback(
    (params: {
      clientName: string;
      clientPhone: string;
      clientCity: string;
      clientAddress: string;
      clientIce?: string;
      orderType: "cod" | "proforma";
      notes?: string;
    }): { ok: true; order: WebOrderRecord; whatsAppUrl: string } | { ok: false; error: string } => {
      if (state.cart.length === 0) {
        return { ok: false, error: "Le panier est vide." };
      }

      // Check stock availability before deducting
      for (const item of state.cart) {
        const available = state.stockMap[item.productId] ?? 0;
        if (available < item.quantity) {
          return {
            ok: false,
            error: `Stock insuffisant pour ${item.name} (${available} dispo, ${item.quantity} demandé).`,
          };
        }
      }

      const nextSeq = state.seqCounter + 1;
      const orderNumber = `CMD-2026-${String(nextSeq).padStart(4, "0")}`;
      const now = new Date().toISOString();

      const orderItems: WebOrderItem[] = state.cart.map((c) => {
        const unitPriceTTC = roundMAD(c.priceTTC);
        const unitPriceHT = roundMAD(unitPriceTTC / 1.2);
        const lineTTC = roundMAD(unitPriceTTC * c.quantity);
        const lineHT = roundMAD(lineTTC / 1.2);
        return {
          productId: c.productId,
          sku: c.sku,
          name: c.name,
          brand: c.brand,
          qty: c.quantity,
          unitPriceTTC,
          unitPriceHT,
          lineTTC,
          image: c.image,
        };
      });

      const totalTTC = roundMAD(
        orderItems.reduce((acc, item) => acc + item.lineTTC, 0)
      );
      const totalHT = roundMAD(totalTTC / 1.2);
      const totalTVA = roundMAD(totalTTC - totalHT);

      const order: WebOrderRecord = {
        id: `cmd-${Date.now()}`,
        orderNumber,
        createdAt: now,
        updatedAt: now,
        clientName: params.clientName.trim(),
        clientPhone: params.clientPhone.trim(),
        clientCity: params.clientCity.trim() || "El Jadida",
        clientAddress: params.clientAddress.trim(),
        clientIce: params.clientIce?.trim() || undefined,
        orderType: params.orderType,
        status: "NOUVELLE",
        stockDeducted: true, // Auto minus from stock
        items: orderItems,
        totalHT,
        totalTVA,
        totalTTC,
        whatsappSent: false,
        notes: params.notes?.trim() || undefined,
        source: "web",
      };

      // Link to ERP DEVIS if requested proforma B2B quote
      let linkedDevis: ErpDocument | null = null;
      if (params.orderType === "proforma") {
        const docLines = orderItems.map((oi) => {
          const p = products.find((prod) => prod.id === oi.productId);
          return buildDocumentLine(
            p || {
              id: oi.productId,
              sku: oi.sku,
              name: oi.name,
              brand: oi.brand,
              priceTTC: oi.unitPriceTTC,
              warrantyMonths: 12,
            },
            oi.qty
          );
        });
        const docTotals = computeDocumentTotals(docLines);
        linkedDevis = {
          id: `doc-dev-cmd-${Date.now()}`,
          number: `DEV-2026-${String(nextSeq).padStart(4, "0")}`,
          stage: "DEVIS",
          createdAt: now,
          updatedAt: now,
          dueDate: new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10),
          clientName: order.clientName,
          clientIce: order.clientIce || "",
          clientCity: order.clientCity,
          paymentMethod: "Virement / Bon Admin",
          paymentStatus: "En cours",
          stockDeducted: false,
          lockedFiscal: false,
          lines: docLines,
          ...docTotals,
          isDemoFixture: false,
        };
        order.linkedDocumentNumber = linkedDevis.number;
      }

      // Minus from stock in real-time
      commitState((prev) => {
        const nextStock = { ...prev.stockMap };
        for (const item of orderItems) {
          nextStock[item.productId] = Math.max(
            0,
            (nextStock[item.productId] ?? 0) - item.qty
          );
        }
        return {
          ...prev,
          stockMap: nextStock,
          webOrders: [order, ...prev.webOrders],
          documents: linkedDevis ? [linkedDevis, ...prev.documents] : prev.documents,
          cart: [],
          seqCounter: nextSeq,
        };
      });

      const waMessage = buildOrderWhatsAppDarija({
        orderNumber: order.orderNumber,
        clientName: order.clientName,
        clientPhone: order.clientPhone,
        clientCity: order.clientCity,
        clientAddress: order.clientAddress,
        orderType: order.orderType,
        items: order.items,
        totalHT: order.totalHT,
        totalTVA: order.totalTVA,
        totalTTC: order.totalTTC,
      });

      const whatsAppUrl = buildWhatsAppUrl(waMessage, RK_WORK_INFO.whatsappDigits);

      return { ok: true, order, whatsAppUrl };
    },
    [state.cart, state.stockMap, state.seqCounter, products, commitState]
  );

  const confirmWebOrderWhatsApp = useCallback(
    (orderId: string) => {
      commitState((prev) => ({
        ...prev,
        webOrders: prev.webOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                whatsappSent: true,
                status: o.status === "NOUVELLE" ? "CONFIRMEE_WHATSAPP" : o.status,
                updatedAt: new Date().toISOString(),
              }
            : o
        ),
      }));
    },
    [commitState]
  );

  const updateWebOrderStatus = useCallback(
    (orderId: string, status: WebOrderStatus) => {
      commitState((prev) => {
        const target = prev.webOrders.find((o) => o.id === orderId);
        if (!target) return prev;

        const nextStock = { ...prev.stockMap };
        let stockDeducted = target.stockDeducted;

        // If cancelled and stock was deducted, return items to inventory
        if (status === "ANNULEE" && target.stockDeducted) {
          for (const item of target.items) {
            nextStock[item.productId] = (nextStock[item.productId] ?? 0) + item.qty;
          }
          stockDeducted = false;
        } else if (target.status === "ANNULEE" && status !== "ANNULEE" && !target.stockDeducted) {
          // If uncancelled, deduct again
          for (const item of target.items) {
            nextStock[item.productId] = Math.max(0, (nextStock[item.productId] ?? 0) - item.qty);
          }
          stockDeducted = true;
        }

        return {
          ...prev,
          stockMap: nextStock,
          webOrders: prev.webOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  stockDeducted,
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
        };
      });
    },
    [commitState]
  );

  const convertWebOrderToBL = useCallback(
    (
      orderId: string
    ): { ok: true; doc: ErpDocument } | { ok: false; error: string } => {
      const target = state.webOrders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: "Commande introuvable." };
      if (target.status === "ANNULEE") {
        return { ok: false, error: "Impossible de créer un BL pour une commande annulée." };
      }

      const nextSeq = state.seqCounter + 1;
      const now = new Date().toISOString();
      const blNumber = `BL-2026-${String(nextSeq).padStart(4, "0")}`;

      const docLines: DocumentLine[] = target.items.map((i) => {
        const p = products.find((prod) => prod.id === i.productId);
        return buildDocumentLine(
          p || {
            id: i.productId,
            sku: i.sku,
            name: i.name,
            brand: i.brand,
            priceTTC: i.unitPriceTTC,
            warrantyMonths: 12,
          },
          i.qty
        );
      });
      const totals = computeDocumentTotals(docLines);

      const blDoc: ErpDocument = {
        id: `doc-bl-web-${Date.now()}`,
        number: blNumber,
        stage: "BL",
        createdAt: now,
        updatedAt: now,
        dueDate: now.slice(0, 10),
        clientName: target.clientName,
        clientIce: target.clientIce || "",
        clientCity: target.clientCity,
        paymentMethod: target.orderType === "cod" ? "Espèces" : "Virement / Bon Admin",
        paymentStatus: "Non payée",
        stockDeducted: true, // Already physically deducted by web order
        lockedFiscal: false,
        sourceDevisNumber: target.orderNumber,
        lines: docLines,
        ...totals,
        isDemoFixture: false,
      };

      commitState((prev) => ({
        ...prev,
        documents: [blDoc, ...prev.documents],
        webOrders: prev.webOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status:
                  o.status === "NOUVELLE" || o.status === "CONFIRMEE_WHATSAPP"
                    ? "EN_LIVRAISON"
                    : o.status,
                linkedDocumentNumber: blNumber,
                updatedAt: now,
              }
            : o
        ),
        seqCounter: nextSeq,
      }));

      return { ok: true, doc: blDoc };
    },
    [state.webOrders, state.seqCounter, products, commitState]
  );

  const cancelWebOrderAndRestock = useCallback(
    (orderId: string): { ok: true } | { ok: false; error: string } => {
      const target = state.webOrders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: "Commande introuvable." };
      updateWebOrderStatus(orderId, "ANNULEE");
      return { ok: true };
    },
    [state.webOrders, updateWebOrderStatus]
  );

  const advanceDocumentStage = useCallback(
    (
      docId: string
    ): { ok: true; doc: ErpDocument } | { ok: false; error: string } => {
      const target = state.documents.find((d) => d.id === docId);
      if (!target) return { ok: false, error: "Document introuvable." };
      if (target.lockedFiscal || target.stage === "FACTURE" || target.stage === "AVOIR") {
        return {
          ok: false,
          error: "Document fiscal verrouillé : émettez un Avoir pour rectifier.",
        };
      }

      const nextStageMap: Record<"DEVIS" | "BC" | "BL", "BC" | "BL" | "FACTURE"> = {
        DEVIS: "BC",
        BC: "BL",
        BL: "FACTURE",
      };
      const nextStage = nextStageMap[target.stage as "DEVIS" | "BC" | "BL"];
      const shouldDeductStock = nextStage === "BL" && !target.stockDeducted;

      if (shouldDeductStock) {
        for (const line of target.lines) {
          const avail = state.stockMap[line.productId] ?? 0;
          if (avail < line.qty) {
            return {
              ok: false,
              error: `Stock insuffisant sur ${line.sku} (${avail} dispo, ${line.qty} requis pour BL).`,
            };
          }
        }
      }

      const nextSeq = state.seqCounter + 1;
      const prefix =
        nextStage === "BC" ? "BC" : nextStage === "BL" ? "BL" : "FA";
      const updatedDoc: ErpDocument = {
        ...target,
        number: `${prefix}-2026-${String(nextSeq).padStart(4, "0")}`,
        stage: nextStage,
        updatedAt: new Date().toISOString(),
        stockDeducted: target.stockDeducted || shouldDeductStock,
        lockedFiscal: nextStage === "FACTURE",
        paymentStatus:
          nextStage === "FACTURE" ? "Non payée" : target.paymentStatus,
        sourceDevisNumber:
          target.sourceDevisNumber ||
          (target.stage === "DEVIS" ? target.number : undefined),
      };

      commitState((prev) => {
        const nextStock = { ...prev.stockMap };
        if (shouldDeductStock) {
          for (const line of target.lines) {
            nextStock[line.productId] = Math.max(
              0,
              (nextStock[line.productId] ?? 0) - line.qty
            );
          }
        }
        return {
          ...prev,
          stockMap: nextStock,
          documents: prev.documents.map((d) =>
            d.id === docId ? updatedDoc : d
          ),
          seqCounter: nextSeq,
        };
      });

      return { ok: true, doc: updatedDoc };
    },
    [state.documents, state.stockMap, state.seqCounter, commitState]
  );

  const createAvoirFromFacture = useCallback(
    (
      docId: string
    ): { ok: true; doc: ErpDocument } | { ok: false; error: string } => {
      const target = state.documents.find((d) => d.id === docId);
      if (!target || target.stage !== "FACTURE") {
        return {
          ok: false,
          error: "Un avoir ne peut être émis que depuis une Facture validée.",
        };
      }
      const alreadyHasAvoir = state.documents.some(
        (d) =>
          d.stage === "AVOIR" && d.sourceDevisNumber === target.number
      );
      if (alreadyHasAvoir) {
        return {
          ok: false,
          error: `Un avoir existe déjà pour la facture ${target.number}.`,
        };
      }

      const nextSeq = state.seqCounter + 1;
      const now = new Date().toISOString();
      const avoirDoc: ErpDocument = {
        ...target,
        id: `doc-av-${Date.now()}`,
        number: `AV-2026-${String(nextSeq).padStart(4, "0")}`,
        stage: "AVOIR",
        createdAt: now,
        updatedAt: now,
        dueDate: now.slice(0, 10),
        paymentStatus: "Payée",
        lockedFiscal: true,
        sourceDevisNumber: target.number,
      };

      commitState((prev) => {
        const nextStock = { ...prev.stockMap };
        if (target.stockDeducted) {
          for (const line of target.lines) {
            nextStock[line.productId] =
              (nextStock[line.productId] ?? 0) + line.qty;
          }
        }
        return {
          ...prev,
          stockMap: nextStock,
          documents: [avoirDoc, ...prev.documents],
          seqCounter: nextSeq,
        };
      });

      return { ok: true, doc: avoirDoc };
    },
    [state.documents, state.seqCounter, commitState]
  );

  const markDocumentPaid = useCallback(
    (docId: string) => {
      commitState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? { ...d, paymentStatus: "Payée", updatedAt: new Date().toISOString() }
            : d
        ),
      }));
    },
    [commitState]
  );

  const resetDemoState = useCallback(() => {
    const fresh = buildInitialSeedState(products);
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, [products]);

  const cartCount = useMemo(
    () => state.cart.reduce((sum, item) => sum + item.quantity, 0),
    [state.cart]
  );

  const cartTotalTTC = useMemo(
    () =>
      roundMAD(
        state.cart.reduce(
          (sum, item) => sum + item.priceTTC * item.quantity,
          0
        )
      ),
    [state.cart]
  );

  const cartTotalHT = useMemo(
    () => roundMAD(cartTotalTTC / 1.2),
    [cartTotalTTC]
  );

  const value: ErpContextValue = {
    products,
    taxMode: state.taxMode,
    setTaxMode,
    cart: state.cart,
    cartOpen,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartCount,
    cartTotalTTC,
    cartTotalHT,
    getStock,
    documents: state.documents,
    posSales: state.posSales,
    webOrders: state.webOrders,
    activeShift: state.activeShift ?? null,
    shiftHistory: state.shiftHistory ?? [],
    openRegisterShift,
    closeRegisterShift,
    heldTickets: state.heldTickets ?? [],
    holdTicket,
    resumeTicket,
    deleteHeldTicket,
    stockAdjustments: state.stockAdjustments ?? [],
    adjustStock,
    completePosSale,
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
  };

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>;
}

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error("useErp must be used inside ErpProvider");
  return ctx;
}
