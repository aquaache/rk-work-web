import assert from "node:assert/strict";
import {
  roundMAD,
  buildDocumentLine,
  computeDocumentTotals,
  validateMoroccanICE,
  buildSage100Csv,
} from "../lib/fiscal.ts";

// 1. Deterministic half-up MAD rounding
assert.equal(roundMAD(10.005), 10.01);
assert.equal(roundMAD(10.004), 10);
assert.equal(roundMAD(9000 / 1.2), 7500);

// 2. Line and Document HT + TVA === TTC invariant
const line1 = buildDocumentLine(
  {
    id: 1,
    sku: "LEN-50T",
    name: "Lenovo ThinkCentre Neo 50t",
    brand: "Lenovo",
    priceTTC: 9000,
    warrantyMonths: 24,
  },
  3
);
assert.equal(line1.lineTTC, 27000);
assert.equal(line1.lineHT, 22500);
assert.equal(line1.lineTVA, 4500);

const line2 = buildDocumentLine(
  {
    id: 2,
    sku: "GS-GRP2614",
    name: "Grandstream GRP2614",
    brand: "Grandstream",
    priceTTC: 1719,
    warrantyMonths: 12,
  },
  2
);
const totals = computeDocumentTotals([line1, line2]);
assert.equal(roundMAD(totals.totalHT + totals.totalTVA), totals.totalTTC);

// 3. Moroccan 15-digit ICE validation
assert.equal(validateMoroccanICE("001992359000082"), true);
assert.equal(validateMoroccanICE("00199235900008"), false);
assert.equal(validateMoroccanICE("00199235900008A"), false);

// 4. Sage 100 CSV double-entry balance (FACTURE + AVOIR)
const csv = buildSage100Csv([
  {
    id: "f1",
    number: "FA-2026-0001",
    stage: "FACTURE",
    createdAt: "2026-11-27T10:00:00Z",
    updatedAt: "2026-11-27T10:00:00Z",
    dueDate: "2026-12-27",
    clientName: "Faculté des Sciences El Jadida",
    clientIce: "001584210000042",
    clientCity: "El Jadida",
    paymentMethod: "Virement / Bon Admin",
    paymentStatus: "Payée",
    stockDeducted: true,
    lockedFiscal: true,
    lines: [line1, line2],
    ...totals,
    isDemoFixture: true,
  },
  {
    id: "a1",
    number: "AV-2026-0002",
    stage: "AVOIR",
    createdAt: "2026-11-27T11:00:00Z",
    updatedAt: "2026-11-27T11:00:00Z",
    dueDate: "2026-11-27",
    clientName: "Faculté des Sciences El Jadida",
    clientIce: "001584210000042",
    clientCity: "El Jadida",
    paymentMethod: "Virement / Bon Admin",
    paymentStatus: "Payée",
    stockDeducted: true,
    lockedFiscal: true,
    lines: [line2],
    ...computeDocumentTotals([line2]),
    isDemoFixture: true,
  },
]);

assert.ok(csv.startsWith("\uFEFFJournal;"), "Sage CSV must start with UTF-8 BOM and header");
const rows = csv.replace(/^\uFEFF/, "").split("\r\n").slice(1);
assert.equal(rows.length, 6, "2 posted documents * 3 double-entry rows each = 6 rows");

let debitTotal = 0;
let creditTotal = 0;
for (const r of rows) {
  const cols = r.split(";");
  debitTotal += Number(cols[8]);
  creditTotal += Number(cols[9]);
}
assert.equal(roundMAD(debitTotal), roundMAD(creditTotal), "Sage 100 double-entry Debit must equal Credit");

console.log("PASS: Verified fiscal.ts unit invariants (half-up MAD, ICE, Sage 100 double-entry balance).");
