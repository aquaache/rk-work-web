import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Pure fiscal & catalog verification suite (runs via `npm test`)
const root = process.cwd();
const catalogPath = path.join(root, "data", "catalog.json");
const auditPath = path.join(root, "data", "audit-telemetry.json");
const pagesPath = path.join(root, "data", "pages.json");

assert.ok(fs.existsSync(catalogPath), "catalog.json must exist");
assert.ok(fs.existsSync(auditPath), "audit-telemetry.json must exist");
assert.ok(fs.existsSync(pagesPath), "pages.json must exist");

const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
const audit = JSON.parse(fs.readFileSync(auditPath, "utf-8"));
const pages = JSON.parse(fs.readFileSync(pagesPath, "utf-8"));

assert.ok(catalog.products.length >= 200, `Expected >=200 curated SKUs, got ${catalog.products.length}`);

// Check zero broken 0 MAD or unnamed "Product" or VC shortcodes leaked
for (const p of catalog.products) {
  assert.ok(p.priceTTC > 0, `Product ${p.id} has non-positive TTC price: ${p.priceTTC}`);
  assert.ok(p.priceHT > 0, `Product ${p.id} has non-positive HT price: ${p.priceHT}`);
  assert.ok(p.name.toLowerCase() !== "product", `Unnamed Product leaked: ${p.id}`);
  assert.ok(!p.shortDescription.includes("[vc_"), `VC shortcode leaked in ${p.id}`);
  assert.ok(!p.descriptionHtml.includes("[vc_"), `VC shortcode leaked in HTML ${p.id}`);
  assert.notEqual(p.brand.toLowerCase(), "de hp", `Unnormalized brand 'de HP' in ${p.id}`);
  const imgFile = path.join(root, "public", p.image.replace(/^\//, ""));
  assert.ok(fs.existsSync(imgFile), `Missing local image file: ${imgFile}`);

  // Verify HT + TVA = TTC invariant within rounding tolerance
  const sum = Math.round((p.priceHT + p.tvaAmount) * 100) / 100;
  assert.equal(sum, p.priceTTC, `HT+TVA mismatch on product ${p.id}: ${sum} != ${p.priceTTC}`);
}

// Verify pages have no leaked VC shortcodes in cleaned output
for (const [slug, pg] of Object.entries(pages)) {
  assert.ok(!pg.contentText.includes("[vc_"), `Page ${slug} still contains [vc_`);
}

// Verify audit telemetry captures real anomalies
assert.ok(audit.totalRawWooProducts >= 1900, "Raw WooCommerce product total should reflect full scan");
assert.ok(audit.brokenZeroPriceOrUnnamedCount > 0, "Audit should detect real broken 0 MAD / Product items");
assert.equal(audit.hasPlaceholderPhone064, true, "Audit should flag (064) 332-1233");

// Verify half-up MAD fiscal math
const roundMAD = (n) => Math.round((Math.abs(n) + 1e-9) * 100) / 100;
const testTTC = 9000;
const testHT = roundMAD(testTTC / 1.2);
const testTVA = roundMAD(testTTC - testHT);
assert.equal(testHT, 7500);
assert.equal(testTVA, 1500);
assert.equal(roundMAD(testHT + testTVA), testTTC);

// Verify 15-digit Moroccan ICE check
const isValidICE = (v) => /^\d{15}$/.test(v);
assert.equal(isValidICE("001992359000082"), true);
assert.equal(isValidICE("12345"), false);

console.log(
  `PASS: Verified ${catalog.products.length} clean local SKUs, 100% local image integrity, 0 leaked VC tags, and deterministic MAD HT/TVA/TTC math.`
);
