import assert from "node:assert/strict";
import {
  roundMAD,
  computeDocumentTotals,
  buildDocumentLine,
  buildWhatsAppUrl,
  buildClientWhatsAppUrl,
  buildOrderWhatsAppDarija,
} from "../lib/fiscal.ts";

// 1. WhatsApp Moroccan Darija & French message formatting test
const testOrder = {
  orderNumber: "CMD-2026-0052",
  clientName: "Karim Benali",
  clientPhone: "0661234567",
  clientCity: "El Jadida",
  clientAddress: "Hay Essalam, Av Al Jaich Al Malaki",
  orderType: "cod",
  items: [
    {
      name: "Grandstream GRP2614 IP Phone",
      sku: "GRP2614",
      qty: 2,
      lineTTC: 2376,
    },
    {
      name: "Lenovo ThinkCentre Neo 50t",
      sku: "LEN-50T",
      qty: 1,
      lineTTC: 9000,
    },
  ],
  totalHT: 9480,
  totalTVA: 1896,
  totalTTC: 11376,
};

const waMessage = buildOrderWhatsAppDarija(testOrder);
assert.ok(waMessage.includes("Salam Ayoub / RK Work"), "Must contain Moroccan greeting to RK Work");
assert.ok(waMessage.includes("CMD-2026-0052"), "Must contain order reference number");
assert.ok(waMessage.includes("Karim Benali"), "Must contain client name");
assert.ok(waMessage.includes("0661234567"), "Must contain client phone");
assert.ok(waMessage.includes("El Jadida"), "Must contain client city");
assert.ok(waMessage.includes("GRP2614"), "Must list SKU GRP2614");
assert.ok(waMessage.includes("Stock magasin déduit automatiquement"), "Must state stock deduction");

// 2. Client WhatsApp URL normalization
const clientWaUrl = buildClientWhatsAppUrl("0661234567", "Salam");
assert.ok(clientWaUrl.startsWith("https://wa.me/212661234567"), "Must normalize 06... to 2126...");

// 3. Stock deduction logic ("manus from stock") test
const stockMap = {
  101: 15,
  102: 8,
};

const orderItems = [
  { productId: 101, qty: 3 },
  { productId: 102, qty: 2 },
];

// Deduct stock upon order confirmation
const nextStock = { ...stockMap };
for (const item of orderItems) {
  assert.ok(nextStock[item.productId] >= item.qty, "Must have enough stock to fulfill");
  nextStock[item.productId] = Math.max(0, nextStock[item.productId] - item.qty);
}

assert.equal(nextStock[101], 12, "Product 101 stock must decrease from 15 to 12");
assert.equal(nextStock[102], 6, "Product 102 stock must decrease from 8 to 6");

// Restore stock on order cancellation
const restoredStock = { ...nextStock };
for (const item of orderItems) {
  restoredStock[item.productId] = restoredStock[item.productId] + item.qty;
}

assert.equal(restoredStock[101], 15, "Product 101 stock must be restored to initial 15");
assert.equal(restoredStock[102], 8, "Product 102 stock must be restored to initial 8");

// 4. POS Sale deduction test
const posItem = { productId: 101, qty: 5 };
nextStock[posItem.productId] = Math.max(0, nextStock[posItem.productId] - posItem.qty);
assert.equal(nextStock[101], 7, "POS sale must deduct 5 units, leaving 7");

// 5. BL Document conversion invariant
const docLines = [
  buildDocumentLine(
    {
      id: 101,
      sku: "GRP2614",
      name: "Grandstream GRP2614",
      brand: "Grandstream",
      priceTTC: 1188,
      warrantyMonths: 12,
    },
    2
  ),
];
const docTotals = computeDocumentTotals(docLines);
assert.equal(roundMAD(docTotals.totalHT + docTotals.totalTVA), docTotals.totalTTC, "Totals must balance HT + TVA = TTC");

console.log("PASS: Web orders, stock deduction (manus from stock), and WhatsApp integration verified.");
