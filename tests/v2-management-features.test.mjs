import assert from "node:assert";
import {
  roundMAD,
  computeSplitPayments,
  computeShiftClosing,
  computeMultiLineTotals,
  buildSage100Csv,
} from "../lib/fiscal.ts";

console.log("--- TEST SUITE: RK WORK OS V2 Management Logic & Fiscal Math ---");

// 1. Shift Opening & Closing (Rapport Z)
{
  const openingCash = 500.0;
  const totalCashSales = 1250.5;
  const actualCashCounted = 1750.5;

  const resultBalanced = computeShiftClosing({
    openingCash,
    totalCashSales,
    actualCashCounted,
  });

  assert.strictEqual(resultBalanced.expectedCash, 1750.5);
  assert.strictEqual(resultBalanced.variance, 0.0);
  assert.strictEqual(resultBalanced.isBalanced, true);

  // Cash gap / variance detection
  const actualCashShort = 1740.0; // 10.50 DH missing
  const resultShort = computeShiftClosing({
    openingCash,
    totalCashSales,
    actualCashCounted: actualCashShort,
  });

  assert.strictEqual(resultShort.expectedCash, 1750.5);
  assert.strictEqual(resultShort.variance, -10.5);
  assert.strictEqual(resultShort.isBalanced, false);

  console.log("✓ PASS: Register Shift Z-Report calculations & variance detection verified.");
}

// 2. Split Payments Math & Validation
{
  const splits = [
    { method: "Espèces", amount: 500.0 },
    { method: "Carte TPE", amount: 1219.0 },
  ];

  const splitSummary = computeSplitPayments(splits);
  assert.strictEqual(splitSummary.totalPaid, 1719.0);
  assert.strictEqual(splitSummary.cashAmount, 500.0);
  assert.strictEqual(splitSummary.cardAmount, 1219.0);
  assert.strictEqual(splitSummary.checkAmount, 0.0);

  console.log("✓ PASS: Split-tender payment aggregation verified.");
}

// 3. Multi-Line Quote Calculation (TVA 20% & Half-up Rounding)
{
  const lines = [
    { qty: 2, unitPriceTTC: 1719.0, discountPercent: 10 }, // 3438 - 10% = 3094.20
    { qty: 1, unitPriceTTC: 5000.0, discountPercent: 0 },  // 5000.00
  ];

  const totals = computeMultiLineTotals(lines);
  assert.strictEqual(totals.totalTTC, 8094.2);
  assert.strictEqual(totals.totalHT, roundMAD(8094.2 / 1.2));
  assert.strictEqual(roundMAD(totals.totalHT + totals.totalTVA), totals.totalTTC);

  console.log("✓ PASS: Multi-line quote totals with line discounts verified.");
}

// 4. Sage 100 Double-Entry Balance with Split Payments
{
  const testSale = {
    id: "sale-v2-1",
    ticketNumber: "TK-20261128-001",
    createdAt: "2026-11-28T10:00:00Z",
    clientName: "Entreprise Doukkala",
    clientIce: "001584210000099",
    paymentMethod: "Mixte / Split",
    splitPayments: [
      { method: "Espèces", amount: 500.0 },
      { method: "Carte TPE", amount: 1219.0 },
    ],
    amountTendered: 1719.0,
    changeDue: 0.0,
    lines: [],
    totalHT: 1432.5,
    totalTVA: 286.5,
    totalTTC: 1719.0,
  };

  const csv = buildSage100Csv([], [testSale]);
  assert.ok(csv.startsWith("\uFEFF"), "Must include UTF-8 BOM");

  const rows = csv.replace("\uFEFF", "").split("\r\n").filter(Boolean);
  const dataRows = rows.slice(1);

  let totalDebit = 0;
  let totalCredit = 0;

  for (const r of dataRows) {
    const cols = r.split(";").map((c) => c.replace(/^"|"$/g, ""));
    const debit = parseFloat(cols[8]);
    const credit = parseFloat(cols[9]);
    totalDebit = roundMAD(totalDebit + debit);
    totalCredit = roundMAD(totalCredit + credit);
  }

  assert.strictEqual(
    totalDebit,
    totalCredit,
    `Sage ledger must balance: Debits (${totalDebit}) === Credits (${totalCredit})`
  );
  assert.strictEqual(totalDebit, 1719.0);

  console.log("✓ PASS: Sage 100 split-tender double-entry ledger perfectly balanced (Debits === Credits).");
}

console.log("ALL V2 MANAGEMENT UNIT TESTS PASSED DETERMINISTICALLY!");
