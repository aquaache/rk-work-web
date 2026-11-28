import fs from "node:fs";
import path from "node:path";
import type {
  AuditTelemetry,
  CatalogDataset,
  ProductRecord,
  ScrapedPageRecord,
} from "@/lib/types";

let cachedCatalog: CatalogDataset | null = null;
let cachedAudit: AuditTelemetry | null = null;
let cachedPages: Record<string, ScrapedPageRecord> | null = null;

export function getCatalogData(): CatalogDataset {
  if (cachedCatalog) return cachedCatalog;
  const p = path.join(process.cwd(), "data", "catalog.json");
  const parsed = JSON.parse(fs.readFileSync(p, "utf-8")) as CatalogDataset;

  // Interleave brands on default catalog order so page 1 showcases PCs, printers, telephony, UPS & CCTV evenly
  const byBrand = new Map<string, typeof parsed.products>();
  for (const prod of parsed.products) {
    const arr = byBrand.get(prod.brand) || [];
    arr.push(prod);
    byBrand.set(prod.brand, arr);
  }
  const priorityOrder = [
    "Lenovo",
    "Grandstream",
    "HP",
    "Asus",
    "Epson",
    "APC",
    "Samsung",
    "TP-Link",
    "Dell",
    "Canon",
    "Eaton",
    "Aruba",
    "HPE",
    "Poly",
    "Gigaset",
    "Logitech",
    "Holowits",
  ];
  const orderedKeys = [
    ...priorityOrder.filter((b) => byBrand.has(b)),
    ...Array.from(byBrand.keys()).filter((b) => !priorityOrder.includes(b)),
  ];
  const mixed: typeof parsed.products = [];
  let added = true;
  while (added) {
    added = false;
    for (const k of orderedKeys) {
      const queue = byBrand.get(k);
      if (queue && queue.length > 0) {
        mixed.push(queue.shift()!);
        added = true;
      }
    }
  }
  parsed.products = mixed;
  cachedCatalog = parsed;
  return cachedCatalog;
}

export function getAuditTelemetry(): AuditTelemetry {
  if (cachedAudit) return cachedAudit;
  const p = path.join(process.cwd(), "data", "audit-telemetry.json");
  cachedAudit = JSON.parse(fs.readFileSync(p, "utf-8")) as AuditTelemetry;
  return cachedAudit;
}

export function getScrapedPages(): Record<string, ScrapedPageRecord> {
  if (cachedPages) return cachedPages;
  const p = path.join(process.cwd(), "data", "pages.json");
  cachedPages = JSON.parse(
    fs.readFileSync(p, "utf-8")
  ) as Record<string, ScrapedPageRecord>;
  return cachedPages;
}

/**
 * Catalog without long description fields, for the shared app shell.
 * Only the product detail page renders descriptions, and it receives its own full record.
 */
export function getShellProducts(): ProductRecord[] {
  return getCatalogData().products.map((p) => ({
    ...p,
    descriptionHtml: "",
    shortDescription: "",
  }));
}

export function getSearchIndexItems() {
  const { products } = getCatalogData();
  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    brand: p.brand,
    priceTTC: p.priceTTC,
    priceHT: p.priceHT,
    image: p.image,
    category: p.primaryCategory,
    searchText: p.searchText,
  }));
}
