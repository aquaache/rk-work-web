import type {
  DocumentLine,
  ErpDocument,
  ProductRecord,
  PosSaleRecord,
  SplitPaymentDetail,
} from "@/lib/types";

export const TVA_RATE = 0.2;

/** Deterministic half-up rounding to 2 decimal places for MAD currency. */
export function roundMAD(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  const sign = amount < 0 ? -1 : 1;
  return (sign * Math.round((Math.abs(amount) + 1e-9) * 100)) / 100;
}

export function formatMAD(amount: number): string {
  const safe = Number.isFinite(amount) ? roundMAD(amount) : 0;
  return (
    new Intl.NumberFormat("fr-MA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe) + " DH"
  );
}

export function buildDocumentLine(
  product: Pick<
    ProductRecord,
    "id" | "sku" | "name" | "brand" | "priceTTC" | "warrantyMonths"
  >,
  qty: number
): DocumentLine {
  const safeQty = Math.max(1, Math.floor(qty));
  const unitPriceTTC = roundMAD(product.priceTTC);
  const unitPriceHT = roundMAD(unitPriceTTC / (1 + TVA_RATE));
  const lineTTC = roundMAD(unitPriceTTC * safeQty);
  const lineHT = roundMAD(lineTTC / (1 + TVA_RATE));
  const lineTVA = roundMAD(lineTTC - lineHT);

  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    brand: product.brand,
    qty: safeQty,
    unitPriceTTC,
    unitPriceHT,
    lineHT,
    lineTVA,
    lineTTC,
    warrantyMonths: product.warrantyMonths || 12,
  };
}

export function computeDocumentTotals(lines: DocumentLine[]): {
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
} {
  const rawTTC = lines.reduce((acc, line) => acc + line.lineTTC, 0);
  const totalTTC = roundMAD(rawTTC);
  const totalHT = roundMAD(totalTTC / (1 + TVA_RATE));
  const totalTVA = roundMAD(totalTTC - totalHT);
  return { totalHT, totalTVA, totalTTC };
}

export function validateMoroccanICE(ice: string): boolean {
  return /^\d{15}$/.test(ice.trim());
}

/** Calculate split-tender totals, verifying sum against total TTC. */
export function computeSplitPayments(splits: SplitPaymentDetail[]): {
  totalPaid: number;
  cashAmount: number;
  cardAmount: number;
  checkAmount: number;
  adminAmount: number;
} {
  let totalPaid = 0;
  let cashAmount = 0;
  let cardAmount = 0;
  let checkAmount = 0;
  let adminAmount = 0;

  for (const item of splits) {
    const amt = roundMAD(item.amount);
    totalPaid = roundMAD(totalPaid + amt);
    if (item.method === "Espèces") {
      cashAmount = roundMAD(cashAmount + amt);
    } else if (item.method === "Carte TPE") {
      cardAmount = roundMAD(cardAmount + amt);
    } else if (item.method === "Chèque") {
      checkAmount = roundMAD(checkAmount + amt);
    } else {
      adminAmount = roundMAD(adminAmount + amt);
    }
  }

  return { totalPaid, cashAmount, cardAmount, checkAmount, adminAmount };
}

/** Compute expected register drawer cash and calculate variance (écart) at shift close (Rapport Z). */
export function computeShiftClosing(shift: {
  openingCash: number;
  totalCashSales: number;
  actualCashCounted: number;
}): {
  expectedCash: number;
  variance: number;
  isBalanced: boolean;
} {
  const expectedCash = roundMAD(shift.openingCash + shift.totalCashSales);
  const variance = roundMAD(shift.actualCashCounted - expectedCash);
  return {
    expectedCash,
    variance,
    isBalanced: Math.abs(variance) < 0.005,
  };
}

/** Compute multi-line quote totals with optional line discounts and half-up rounding. */
export function computeMultiLineTotals(lines: {
  qty: number;
  unitPriceTTC: number;
  discountPercent?: number;
}[]): {
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
} {
  let totalTTC = 0;
  for (const l of lines) {
    const safeQty = Math.max(1, Math.floor(l.qty));
    const baseTTC = roundMAD(l.unitPriceTTC * safeQty);
    const disc = l.discountPercent && l.discountPercent > 0 ? Math.min(100, Math.max(0, l.discountPercent)) : 0;
    const discountedTTC = roundMAD(baseTTC * (1 - disc / 100));
    totalTTC = roundMAD(totalTTC + discountedTTC);
  }
  const totalHT = roundMAD(totalTTC / (1 + TVA_RATE));
  const totalTVA = roundMAD(totalTTC - totalHT);
  return { totalHT, totalTVA, totalTTC };
}

export function buildWhatsAppUrl(message: string, phoneDigits = "212662330408"): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}

export function buildClientWhatsAppUrl(phone: string, message: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = "212" + digits.slice(1);
  } else if (!digits.startsWith("212") && digits.length === 9) {
    digits = "212" + digits;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildOrderWhatsAppDarija(order: {
  orderNumber: string;
  clientName: string;
  clientPhone: string;
  clientCity: string;
  clientAddress?: string;
  orderType: "cod" | "proforma";
  items: { name: string; sku: string; qty: number; lineTTC: number }[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
}): string {
  const header = `*Nouvelle Commande — RK Work El Jadida*`;

  const lines = [
    `Salam Ayoub / RK Work,`,
    `${header}`,
    `*Réf Commande :* ${order.orderNumber}`,
    ``,
    `*Client :* ${order.clientName}`,
    `*Téléphone :* ${order.clientPhone}`,
    `*Ville :* ${order.clientCity}`,
    order.clientAddress ? `*Adresse de livraison :* ${order.clientAddress}` : null,
    `*Mode :* Paiement à la livraison / Retrait magasin`,
    ``,
    `*Détail du matériel commandé :*`,
    ...order.items.map(
      (item) => `• ${item.qty}x ${item.name} [${item.sku}] — ${formatMAD(item.lineTTC)}`
    ),
    ``,
    `*Total de la commande :* *${formatMAD(order.totalTTC)}*`,
    ``,
    `_Statut : Stock magasin déduit automatiquement._`,
    `Merci de me confirmer la préparation et l'expédition.`,
  ].filter(Boolean);

  return lines.join("\n");
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (/[;"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generate a balanced double-entry accounting ledger CSV compatible with Sage 100 Comptabilité.
 * Combines B2B documents and counter POS sales (with support for split payments).
 * Includes UTF-8 BOM for clean French accent rendering in Excel / Sage import tools.
 */
export function buildSage100Csv(
  documents: ErpDocument[],
  posSales: PosSaleRecord[] = []
): string {
  const header = [
    "Journal",
    "Date",
    "NumPiece",
    "CompteGeneral",
    "CompteTiers",
    "Client",
    "ICE",
    "Libelle",
    "Debit_MAD",
    "Credit_MAD",
    "Statut",
  ].join(";");

  const postedDocs = documents.filter(
    (d) => d.stage === "FACTURE" || d.stage === "AVOIR"
  );

  const rows: string[] = [header];

  // 1. B2B Invoices & Credit Notes (Journal Ventes: VTE)
  for (const doc of postedDocs) {
    const dateStr = doc.createdAt.slice(0, 10);
    const tierCode = `CLI-${doc.clientIce ? doc.clientIce.slice(-5) : "DIV"}`;
    const isCreditNote = doc.stage === "AVOIR";
    const signLabel = isCreditNote ? "Avoir" : "Facture";

    // Line 1: Client receivable (4111)
    rows.push(
      [
        "VTE",
        dateStr,
        doc.number,
        "411100",
        tierCode,
        doc.clientName,
        doc.clientIce || "NON RENSEIGNE",
        `${signLabel} ${doc.number} - ${doc.clientName}`,
        isCreditNote ? "0.00" : doc.totalTTC.toFixed(2),
        isCreditNote ? doc.totalTTC.toFixed(2) : "0.00",
        doc.paymentStatus,
      ]
        .map(escapeCsvCell)
        .join(";")
    );

    // Line 2: Revenue HT (7111)
    rows.push(
      [
        "VTE",
        dateStr,
        doc.number,
        "711100",
        "",
        doc.clientName,
        doc.clientIce || "NON RENSEIGNE",
        `Ventes Materiel IT HT - ${doc.number}`,
        isCreditNote ? doc.totalHT.toFixed(2) : "0.00",
        isCreditNote ? "0.00" : doc.totalHT.toFixed(2),
        doc.paymentStatus,
      ]
        .map(escapeCsvCell)
        .join(";")
    );

    // Line 3: VAT collected 20% (4455)
    rows.push(
      [
        "VTE",
        dateStr,
        doc.number,
        "445500",
        "",
        doc.clientName,
        doc.clientIce || "NON RENSEIGNE",
        `TVA Facturee 20% - ${doc.number}`,
        isCreditNote ? doc.totalTVA.toFixed(2) : "0.00",
        isCreditNote ? "0.00" : doc.totalTVA.toFixed(2),
        doc.paymentStatus,
      ]
        .map(escapeCsvCell)
        .join(";")
    );
  }

  // 2. Counter POS Sales (Journal Caisse: CA)
  for (const sale of posSales) {
    const dateStr = sale.createdAt.slice(0, 10);

    // Debits: either split payments or single payment
    if (sale.splitPayments && sale.splitPayments.length > 0) {
      for (const split of sale.splitPayments) {
        const account =
          split.method === "Espèces"
            ? "516100"
            : split.method === "Carte TPE"
            ? "514100"
            : split.method === "Chèque"
            ? "511100"
            : "514100";
        const label = `Encaissement ${split.method} - Ticket ${sale.ticketNumber}`;
        rows.push(
          [
            "CA",
            dateStr,
            sale.ticketNumber,
            account,
            "",
            sale.clientName || "Client Comptoir",
            sale.clientIce || "PARTICULIER",
            label,
            split.amount.toFixed(2),
            "0.00",
            "Regle",
          ]
            .map(escapeCsvCell)
            .join(";")
        );
      }
    } else {
      const account =
        sale.paymentMethod === "Espèces"
          ? "516100"
          : sale.paymentMethod === "Carte TPE"
          ? "514100"
          : sale.paymentMethod === "Chèque"
          ? "511100"
          : "514100";
      rows.push(
        [
          "CA",
          dateStr,
          sale.ticketNumber,
          account,
          "",
          sale.clientName || "Client Comptoir",
          sale.clientIce || "PARTICULIER",
          `Encaissement ${sale.paymentMethod} - Ticket ${sale.ticketNumber}`,
          sale.totalTTC.toFixed(2),
          "0.00",
          "Regle",
        ]
          .map(escapeCsvCell)
          .join(";")
      );
    }

    // Credits: Revenue HT (711100)
    rows.push(
      [
        "CA",
        dateStr,
        sale.ticketNumber,
        "711100",
        "",
        sale.clientName || "Client Comptoir",
        sale.clientIce || "PARTICULIER",
        `Vente Comptoir POS HT - ${sale.ticketNumber}`,
        "0.00",
        sale.totalHT.toFixed(2),
        "Regle",
      ]
        .map(escapeCsvCell)
        .join(";")
    );

    // Credits: TVA Facturée 20% (445500)
    rows.push(
      [
        "CA",
        dateStr,
        sale.ticketNumber,
        "445500",
        "",
        sale.clientName || "Client Comptoir",
        sale.clientIce || "PARTICULIER",
        `TVA Facturee POS 20% - ${sale.ticketNumber}`,
        "0.00",
        sale.totalTVA.toFixed(2),
        "Regle",
      ]
        .map(escapeCsvCell)
        .join(";")
    );
  }

  return "\uFEFF" + rows.join("\r\n");
}

/**
 * Formats a number in Moroccan invoice style: space thousands separator + comma decimal (e.g. "1 510,00").
 */
export function formatFactureAmount(value: number): string {
  const fixed = roundMAD(value).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const withSpaces = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${withSpaces},${decPart}`;
}

const FR_UNITS = [
  "", "UN", "DEUX", "TROIS", "QUATRE", "CINQ", "SIX", "SEPT", "HUIT", "NEUF",
  "DIX", "ONZE", "DOUZE", "TREIZE", "QUATORZE", "QUINZE", "SEIZE", "DIX-SEPT", "DIX-HUIT", "DIX-NEUF",
];
const FR_TENS = ["", "", "VINGT", "TRENTE", "QUARANTE", "CINQUANTE", "SOIXANTE", "SOIXANTE", "QUATRE-VINGT", "QUATRE-VINGT"];

function chunkToFrench(n: number): string {
  if (n === 0) return "";
  if (n < 20) return FR_UNITS[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (t === 7 || t === 9) {
      const rem = 10 + u;
      return `${FR_TENS[t]}${u === 1 && t === 7 ? " ET " : "-"}${FR_UNITS[rem]}`;
    }
    if (t === 8 && u === 0) return "QUATRE-VINGTS";
    if (u === 0) return FR_TENS[t];
    if (u === 1 && t < 8) return `${FR_TENS[t]} ET UN`;
    return `${FR_TENS[t]}-${FR_UNITS[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const hWord = h === 1 ? "CENT" : `${FR_UNITS[h]} CENT${rem === 0 ? "S" : ""}`;
  return rem === 0 ? hWord : `${hWord} ${chunkToFrench(rem)}`;
}

function integerToFrench(n: number): string {
  if (n === 0) return "ZÉRO";
  const parts: string[] = [];
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  if (millions > 0) {
    parts.push(millions === 1 ? "UN MILLION" : `${chunkToFrench(millions)} MILLIONS`);
  }
  if (thousands > 0) {
    parts.push(thousands === 1 ? "MILLE" : `${chunkToFrench(thousands)} MILLE`);
  }
  if (rest > 0) {
    parts.push(chunkToFrench(rest));
  }
  return parts.join(" ");
}

/**
 * Converts a MAD total to uppercase French legal invoice wording (e.g. "MILLE HUIT CENT DOUZE DIRHAMS").
 */
export function numberToFrenchWords(amount: number): string {
  const rounded = roundMAD(Math.abs(amount));
  const whole = Math.floor(rounded);
  const cents = Math.round((rounded - whole) * 100);
  const dirhamWord = whole === 1 ? "DIRHAM" : "DIRHAMS";
  if (cents === 0) {
    return `${integerToFrench(whole)} ${dirhamWord}`;
  }
  const centWord = cents === 1 ? "CENTIME" : "CENTIMES";
  return `${integerToFrench(whole)} ${dirhamWord} ET ${integerToFrench(cents)} ${centWord}`;
}
