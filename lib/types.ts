export interface ProductCategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface ProductRecord {
  id: number;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  permalink: string;
  priceTTC: number;
  priceHT: number;
  tvaAmount: number;
  regularPriceTTC: number;
  onSale: boolean;
  discountPercent: number | null;
  isInStock: boolean;
  stockQty: number;
  warrantyMonths: number;
  categories: ProductCategoryRef[];
  primaryCategory: string;
  primaryCategorySlug: string;
  shortDescription: string;
  descriptionHtml: string;
  image: string;
  searchText: string;
}

export interface CategorySummary {
  slug: string;
  name: string;
  demoCount: number;
  liveCount: number;
}

export interface BrandSummary {
  name: string;
  count: number;
}

export interface CatalogDataset {
  generatedAt: string;
  sourceDomain: string;
  totalLiveCatalogScanned: number;
  curatedCount: number;
  categories: CategorySummary[];
  brands: BrandSummary[];
  products: ProductRecord[];
}

export interface AuditTelemetry {
  scannedAt: string;
  sourceUrl: string;
  totalRawWooProducts: number;
  validPricedProducts: number;
  brokenZeroPriceOrUnnamedCount: number;
  missingImageProductsCount: number;
  vcShortcodeProductsCount: number;
  vcShortcodePages: string[];
  dirtyBrandDeHpCount: number;
  hasPlaceholderPhone064: boolean;
  placeholderPhoneFound: string;
  hasEmptyEquipementBureau: boolean;
  equipementBureauCount: number;
  shippingPageEnglishDummySnippet: string;
  curatedCleanSkus: number;
}

export interface ScrapedPageRecord {
  id: number;
  slug: string;
  title: string;
  contentText: string;
  contentHtml: string;
  link: string;
}

export type TaxDisplayMode = "TTC" | "HT";

export type PaymentMethod = "Espèces" | "Carte TPE" | "Chèque" | "Virement / Bon Admin" | "Mixte / Split";

export interface SplitPaymentDetail {
  method: "Espèces" | "Carte TPE" | "Chèque" | "Virement / Bon Admin";
  amount: number;
}

export interface RegisterShift {
  id: string;
  openedAt: string;
  closedAt?: string;
  cashierName: string;
  openingCash: number;
  closingCashExpected?: number;
  closingCashActual?: number;
  cashDifference?: number;
  totalCashSales: number;
  totalCardSales: number;
  totalCheckSales: number;
  totalCreditSales: number;
  totalSalesTTC: number;
  ticketCount: number;
  status: "OPEN" | "CLOSED";
  notes?: string;
}

export interface StockAdjustmentRecord {
  id: string;
  date: string;
  sku: string;
  name: string;
  previousStock: number;
  actualStock: number;
  delta: number;
  reason: string;
  adjustedBy: string;
}

export interface HeldTicketRecord {
  id: string;
  createdAt: string;
  clientName: string;
  clientIce: string;
  items: CartItem[];
  totalTTC: number;
  notes?: string;
}

export type DocStage = "DEVIS" | "BC" | "BL" | "FACTURE" | "AVOIR";

export interface DocumentLine {
  productId: number;
  sku: string;
  name: string;
  brand: string;
  qty: number;
  unitPriceTTC: number;
  unitPriceHT: number;
  lineHT: number;
  lineTVA: number;
  lineTTC: number;
  warrantyMonths: number;
}

export type WebOrderStatus =
  | "NOUVELLE"
  | "CONFIRMEE_WHATSAPP"
  | "EN_PREPARATION"
  | "EN_LIVRAISON"
  | "LIVREE"
  | "ANNULEE";

export interface WebOrderItem {
  productId: number;
  sku: string;
  name: string;
  brand: string;
  qty: number;
  unitPriceTTC: number;
  unitPriceHT: number;
  lineTTC: number;
  image: string;
}

export interface WebOrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  clientName: string;
  clientPhone: string;
  clientCity: string;
  clientAddress: string;
  clientIce?: string;
  orderType: "cod" | "proforma";
  status: WebOrderStatus;
  stockDeducted: boolean;
  items: WebOrderItem[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  whatsappSent: boolean;
  notes?: string;
  source: "web" | "pos" | "direct";
  linkedDocumentNumber?: string;
}

export interface B2BClientProfile {
  id: string;
  name: string;
  ice: string;
  city: string;
  sector: string;
  isDemoFixture: boolean;
}

export interface ErpDocument {
  id: string;
  number: string;
  stage: DocStage;
  createdAt: string;
  updatedAt: string;
  dueDate: string;
  clientName: string;
  clientIce: string;
  clientCity: string;
  tenderRef?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: "Non payée" | "Payée" | "En cours";
  stockDeducted: boolean;
  lockedFiscal: boolean;
  sourceDevisNumber?: string;
  lines: DocumentLine[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  isDemoFixture: boolean;
}

export interface PosSaleRecord {
  id: string;
  ticketNumber: string;
  createdAt: string;
  clientName: string;
  clientIce: string;
  paymentMethod: PaymentMethod;
  splitPayments?: SplitPaymentDetail[];
  amountTendered: number;
  changeDue: number;
  lines: DocumentLine[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  shiftId?: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  priceTTC: number;
  priceHT: number;
  image: string;
  quantity: number;
}
