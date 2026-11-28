import type { DocumentLine, ErpDocument, ProductRecord } from "@/lib/types";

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
 * Includes UTF-8 BOM for clean French accent rendering in Excel / Sage import tools.
 */
export function buildSage100Csv(documents: ErpDocument[]): string {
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

  return "\uFEFF" + rows.join("\r\n");
}
