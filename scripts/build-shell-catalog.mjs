// Writes data/catalog-shell.json: the ordered catalog without description fields.
// The app shell imports it once as a cached JS chunk instead of embedding it in every page.
import fs from "node:fs";
import path from "node:path";

const catalogPath = path.join(process.cwd(), "data", "catalog.json");
const outPath = path.join(process.cwd(), "data", "catalog-shell.json");

if (fs.existsSync(catalogPath)) {
  const parsed = JSON.parse(fs.readFileSync(catalogPath, "utf-8"));
  const byBrand = new Map();
  for (const prod of parsed.products) {
    const arr = byBrand.get(prod.brand) || [];
    arr.push(prod);
    byBrand.set(prod.brand, arr);
  }
  const priorityOrder = [
    "Lenovo", "Grandstream", "HP", "Asus", "Epson", "APC", "Samsung", "TP-Link", "Dell",
    "Canon", "Eaton", "Aruba", "HPE", "Poly", "Gigaset", "Logitech", "Holowits",
  ];
  const orderedKeys = [
    ...priorityOrder.filter((b) => byBrand.has(b)),
    ...Array.from(byBrand.keys()).filter((b) => !priorityOrder.includes(b)),
  ];
  const mixed = [];
  let added = true;
  while (added) {
    added = false;
    for (const k of orderedKeys) {
      const queue = byBrand.get(k);
      if (queue && queue.length > 0) {
        mixed.push(queue.shift());
        added = true;
      }
    }
  }
  const shellProducts = mixed.map((p) => ({
    ...p,
    descriptionHtml: "",
    shortDescription: "",
  }));
  fs.writeFileSync(outPath, JSON.stringify(shellProducts));
  console.log(`catalog-shell.json: ${shellProducts.length} products, ${fs.statSync(outPath).size} bytes`);
}

