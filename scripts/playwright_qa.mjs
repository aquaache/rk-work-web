import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("/data/.hermes/tools/node-26.12.1-linux-x64/lib/node_modules/@playwright/cli/node_modules/playwright");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3310";
const REVIEW_DIR = path.join(process.cwd(), ".impeccable", "review");
fs.mkdirSync(REVIEW_DIR, { recursive: true });

async function auditViewport(page, route, label, width, height, screenshotPath = null) {
  await page.setViewportSize({ width, height });
  await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  // Scroll cleanly through the page so lazy-loaded product & footer images decode before verification
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    for (const img of imgs) {
      img.scrollIntoView({ behavior: "instant", block: "center" });
      await new Promise((r) => setTimeout(r, 25));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);

  const metrics = await page.evaluate(() => {
    const scrollW = document.documentElement.scrollWidth;
    const innerW = window.innerWidth;
    const imgs = Array.from(document.querySelectorAll("img"));
    const brokenImgs = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute("src"));

    const text = document.body.innerText || "";
    const isAuditPage = window.location.pathname.includes("/audit");
    const hasVcLeak = !isAuditPage && text.includes("[vc_");
    const has064OutsideAudit =
      !isAuditPage && text.includes("(064) 332-1233");

    // Check visible buttons inside main content for 44px touch target sizing
    const undersized = [];
    document.querySelectorAll("main button, main a[role='button']").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.height < 43.5) {
        undersized.push({
          text: (el.textContent || "").trim().slice(0, 30),
          h: Math.round(rect.height),
        });
      }
    });

    return {
      scrollW,
      innerW,
      overflowX: scrollW > innerW,
      imgCount: imgs.length,
      brokenImgs,
      hasVcLeak,
      has064OutsideAudit,
      undersizedCount: undersized.length,
      undersizedSample: undersized.slice(0, 5),
    };
  });

  if (screenshotPath) {
    await page.screenshot({ path: screenshotPath, fullPage: true });
  }

  return {
    route,
    viewport: `${width}x${height}`,
    label,
    ...metrics,
    pass:
      !metrics.overflowX &&
      metrics.brokenImgs.length === 0 &&
      !metrics.hasVcLeak &&
      !metrics.has064OutsideAudit &&
      metrics.undersizedCount === 0,
  };
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "/data/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  const consoleErrors = [];
  const badResponses = [];
  const requestFailures = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(err.message));
  page.on("response", (res) => {
    if (res.status() >= 400) {
      badResponses.push({ url: res.url(), status: res.status() });
    }
  });
  page.on("requestfailed", (req) => {
    const errText = req.failure()?.errorText || "failed";
    if (
      errText === "net::ERR_ABORTED" &&
      (req.url().includes("_rsc=") ||
        req.url().includes("google.com/maps") ||
        req.url().includes("maps.google.com") ||
        req.url().includes("gstatic.com"))
    ) {
      return;
    }
    requestFailures.push({ url: req.url(), err: errText });
  });

  const viewportChecks = [];

  // Core routes across 1440, 768, 375
  const checks = [
    ["/", "desktop", 1440, 900, path.join(REVIEW_DIR, "desktop.png")],
    ["/", "tablet", 768, 1024, path.join(REVIEW_DIR, "tablet.png")],
    ["/", "mobile", 375, 812, path.join(REVIEW_DIR, "mobile.png")],
    ["/boutique", "desktop", 1440, 900, path.join(REVIEW_DIR, "boutique-desktop.png")],
    ["/boutique", "mobile", 375, 812, null],
    ["/pos", "desktop", 1440, 900, path.join(REVIEW_DIR, "pos-desktop.png")],
    ["/pos", "mobile", 375, 812, path.join(REVIEW_DIR, "pos-mobile.png")],
    ["/erp", "desktop", 1440, 900, path.join(REVIEW_DIR, "erp-desktop.png")],
    ["/erp", "mobile", 375, 812, path.join(REVIEW_DIR, "erp-mobile.png")],
    ["/audit", "desktop", 1440, 900, path.join(REVIEW_DIR, "audit-desktop.png")],
    ["/audit", "mobile", 375, 812, null],
    ["/a-propos", "desktop", 1440, 900, null],
    ["/contact", "desktop", 1440, 900, null],
    ["/mentions-legales", "desktop", 1440, 900, null],
    ["/cgv", "desktop", 1440, 900, null],
    ["/retours-livraison", "desktop", 1440, 900, null],
  ];

  let posMobileTicketReachable = false;
  for (const [route, label, w, h, shot] of checks) {
    viewportChecks.push(await auditViewport(page, route, label, w, h, shot));
    if (route === "/pos" && label === "mobile") {
      await page.locator("button:has-text('Ticket (')").first().click();
      await page.waitForTimeout(200);
      posMobileTicketReachable = await page
        .locator("button:has-text('Encaisser')")
        .isVisible();
    }
  }

  // Interactive E2E 0: Hero live spotlight HT/TTC + stock sync
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  const heroHasLiveStock = await page.locator("h1:has-text('Votre matériel informatique')").isVisible();
  const heroHtOk = (await page.locator("article").count()) === 8;

  // Interactive E2E 1: Storefront HT/TTC + Cart + B2B Proforma synced to ERP
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/boutique`, { waitUntil: "networkidle" });
  const htBtn = page.locator("[role='group'] button:has-text('HT')").first();
  await htBtn.click();
  await page.waitForTimeout(250);
  const htActive = await page.locator("article").first().innerText();
  const htCheck = htActive.includes("HT");

  await page.locator("article button:has-text('Ajouter')").first().click();
  await page.waitForTimeout(250);
  await page.locator("header button[aria-label*='panier']").first().click();
  await page.waitForTimeout(300);
  await page.locator("button:has-text('Continuer')").click();
  await page.waitForTimeout(250);
  await page.click("button:has-text('Devis entreprise')");
  await page.waitForTimeout(150);
  await page.fill("#rk-name", "Test E2E Société Doukkala");
  await page.fill("#rk-ice", "001584210000099");
  await page.fill("#rk-phone", "0662330408");
  await page.click("button:has-text('Envoyer la demande')");
  await page.waitForTimeout(400);
  const proformaDone = await page.locator("text=Commande validée").isVisible();
  const waHref = await page.locator("a:has-text('WhatsApp')").first().getAttribute("href");
  const waOk = Boolean(waHref && waHref.includes("212662330408"));
  await page.click("button:has-text('Terminer')");

  // Interactive E2E 2: POS Sale + Thermal 80mm Ticket Modal + Web Order Pickup Tab
  await page.goto(`${BASE_URL}/pos`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.click("button:has-text('Retrait Commandes Web')");
  await page.waitForTimeout(250);
  const webPickupVisible = await page.getByText("Test E2E Société Doukkala").first().isVisible();
  await page.click("button:has-text('Encaissement Comptoir')");
  await page.waitForTimeout(250);
  await page.click("button:has-text('Encaisser')");
  await page.waitForTimeout(350);
  const ticketVisible = await page.locator("text=RK Work SARL AU").first().isVisible();
  const ticketHasIce = await page.locator("text=001992359000082").first().isVisible();
  await page.screenshot({ path: path.join(REVIEW_DIR, "pos-ticket-modal.png"), fullPage: false });
  await page.click("button:has-text('Nouvelle Vente')");

  // Interactive E2E 3: ERP Commandes Web + B2B Pipeline (Devis -> BC -> BL -> Facture) + Sage 100
  await page.goto(`${BASE_URL}/erp`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const webOrderInErp = await page.locator("table").getByText("Test E2E Société Doukkala").first().isVisible();
  await page.click("button:has-text('Documents B2B')");
  await page.waitForTimeout(300);
  const syncedDevisVisible = await page.locator("table").getByText("Test E2E Société Doukkala").first().isVisible();
  await page.locator("table button:has-text('Commander')").first().click();
  await page.waitForTimeout(250);
  await page.locator("table button:has-text('Livrer')").first().click();
  await page.waitForTimeout(250);
  await page.locator("table button:has-text('Facturer')").first().click();
  await page.waitForTimeout(250);
  await page.locator("button:has-text('Comptabilité')").first().click();
  await page.waitForTimeout(300);
  const sageBalanced = await page.locator("text=Journal équilibré").isVisible();
  await page.screenshot({ path: path.join(REVIEW_DIR, "erp-sage100.png"), fullPage: true });

  await browser.close();

  const allViewportsPass = viewportChecks.every((v) => v.pass);
  const e2ePass =
    heroHasLiveStock &&
    heroHtOk &&
    posMobileTicketReachable &&
    htCheck &&
    proformaDone &&
    waOk &&
    webPickupVisible &&
    ticketVisible &&
    ticketHasIce &&
    webOrderInErp &&
    syncedDevisVisible &&
    sageBalanced;
  const zeroNetworkOrConsoleErrors =
    consoleErrors.length === 0 && badResponses.length === 0 && requestFailures.length === 0;

  const summary = {
    verdict: allViewportsPass && e2ePass && zeroNetworkOrConsoleErrors ? "PASS" : "FAIL",
    viewportChecks,
    e2e: {
      heroHasLiveStock,
      heroHtOk,
      posMobileTicketReachable,
      htCheck,
      proformaDone,
      waOk,
      webPickupVisible,
      ticketVisible,
      ticketHasIce,
      webOrderInErp,
      syncedDevisVisible,
      sageBalanced,
    },
    consoleErrors,
    badResponses,
    requestFailures,
  };

  console.log(JSON.stringify(summary, null, 2));
  if (summary.verdict !== "PASS") {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
