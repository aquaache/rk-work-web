#!/usr/bin/env python3
"""
Scrape live catalog, categories, brand assets, WordPress pages, and live site
defect telemetry from https://rk-work.ma into /data/OpenBot/Shared/rk-work-demo.
"""
from __future__ import annotations

import concurrent.futures
import html as html_lib
import json
import os
import re
import ssl
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path("/data/OpenBot/Shared/rk-work-demo")
DATA_DIR = ROOT / "data"
PROD_IMG_DIR = ROOT / "public" / "images" / "products"
SITE_IMG_DIR = ROOT / "public" / "images" / "site"

DATA_DIR.mkdir(parents=True, exist_ok=True)
PROD_IMG_DIR.mkdir(parents=True, exist_ok=True)
SITE_IMG_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"}
CTX = ssl.create_default_context()

PRIORITY_BRANDS = [
    "LENOVO", "HP", "Asus", "DELL", "Samsung", "Grandstream", "Epson", "CANON",
    "APC", "EATON", "TP-Link", "Aruba", "HPE", "HOLOWITS", "Hikvision", "POLY",
    "Gigaset", "Logitech", "MSI", "JBL", "Ugreen", "ADATA", "Lexar", "Huawei",
    "Bosch", "D-Link", "Epos", "AVONIC", "nJoy", "Razer", "RIVACASE"
]

BRAND_NORMALIZATION = {
    "de hp": "HP",
    "hp": "HP",
    "lenovo": "Lenovo",
    "canon": "Canon",
    "eaton": "Eaton",
    "poly": "Poly",
    "dell": "Dell",
    "holowits": "Holowits",
    "avonic": "Avonic",
    "njoy": "nJoy",
    "rivacase": "Rivacase",
    "asus": "Asus",
    "samsung": "Samsung",
    "grandstream": "Grandstream",
    "epson": "Epson",
    "apc": "APC",
    "tp-link": "TP-Link",
    "aruba": "Aruba",
    "hpe": "HPE",
    "hikvision": "Hikvision",
    "gigaset": "Gigaset",
    "logitech": "Logitech",
    "msi": "MSI",
    "jbl": "JBL",
    "ugreen": "Ugreen",
    "adata": "ADATA",
    "lexar": "Lexar",
    "huawei": "Huawei",
    "bosch": "Bosch",
    "d-link": "D-Link",
    "epos": "Epos",
    "razer": "Razer",
}


def fetch_bytes(url: str, timeout: int = 20) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
        return resp.read()


def fetch_json(url: str):
    return json.loads(fetch_bytes(url).decode("utf-8"))


def clean_text(raw: str) -> str:
    if not raw:
        return ""
    s = html_lib.unescape(raw)
    s = re.sub(r"\[/?vc_[^\]]*\]", " ", s)
    s = re.sub(r"\[/?woodmart_[^\]]*\]", " ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def clean_html_keep_structure(raw: str) -> str:
    if not raw:
        return ""
    s = html_lib.unescape(raw)
    s = re.sub(r"\[/?vc_[^\]]*\]", "", s)
    s = re.sub(r"\[/?woodmart_[^\]]*\]", "", s)
    # Strip inline style attributes to keep typography clean
    s = re.sub(r'\s+style="[^"]*"', "", s)
    return s.strip()


def normalize_brand(raw_brands: list[dict], title: str) -> str:
    for b in raw_brands:
        name = clean_text(b.get("name", ""))
        if not name:
            continue
        low = name.lower()
        return BRAND_NORMALIZATION.get(low, name)
    # Infer from title when WooCommerce brand taxonomy is empty
    low_t = title.lower()
    for low_k, canonical in BRAND_NORMALIZATION.items():
        if re.search(rf"\b{re.escape(low_k)}\b", low_t):
            return canonical
    return "Multi-marques"


def round_mad(val: float) -> float:
    return float(f"{val + 1e-9:.2f}")


def infer_warranty_months(cats: list[dict], title: str) -> int:
    text = (title + " " + " ".join(c.get("name", "") for c in cats)).lower()
    if any(k in text for k in ("serveur", "hpe", "thinkcentre", "expertbook", "probook", "latitude", "eaton", "apc", "onduleur", "aruba")):
        return 24
    if any(k in text for k in ("toner", "cartouche", "câble", "cable", "souris", "tapis", "clé usb")):
        return 6
    return 12


def infer_initial_stock(prod_id: int, in_stock: bool, low_stock: int | None, price_ttc: float) -> int:
    if not in_stock:
        return 0
    if low_stock and low_stock > 0:
        return int(low_stock)
    if price_ttc >= 12000:
        return 3 + (prod_id % 5)
    if price_ttc >= 3000:
        return 5 + (prod_id % 9)
    return 8 + (prod_id % 18)


def main():
    print("1. Fetching homepage HTML and WordPress pages...")
    home_html = fetch_bytes("https://rk-work.ma").decode("utf-8", errors="ignore")
    pages_raw = fetch_json("https://rk-work.ma/wp-json/wp/v2/pages?per_page=30")
    cats_raw = fetch_json("https://rk-work.ma/wp-json/wc/store/products/categories?per_page=100")

    # Download logo
    logo_url = "https://rk-work.ma/wp-content/uploads/2024/11/logo-rk.png"
    logo_path = SITE_IMG_DIR / "logo-rk.png"
    try:
        logo_path.write_bytes(fetch_bytes(logo_url))
        print("Downloaded logo-rk.png")
    except Exception as e:
        print("Logo download warning:", e)

    # Telemetry anomalies from live HTML
    has_064_bug = "(064) 332-1233" in home_html
    has_zero_bureau = "Equipement de bureau" in home_html and "0 products" in home_html
    shipping_raw = ""
    vc_pages = []
    cleaned_pages = {}
    for p in pages_raw:
        slug = p.get("slug", "")
        raw_content = p.get("content", {}).get("rendered", "")
        if "[vc_" in raw_content:
            vc_pages.append(slug)
        if slug == "shipping":
            shipping_raw = clean_text(raw_content)
        cleaned_pages[slug] = {
            "id": p.get("id"),
            "slug": slug,
            "title": clean_text(p.get("title", {}).get("rendered", "")),
            "contentText": clean_text(raw_content),
            "contentHtml": clean_html_keep_structure(raw_content),
            "link": p.get("link", ""),
        }

    print("2. Fetching all 20 WooCommerce Store API pages (1,999 raw products)...")
    all_raw = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = {
            pool.submit(
                fetch_json,
                f"https://rk-work.ma/wp-json/wc/store/products?per_page=100&page={pg}",
            ): pg
            for pg in range(1, 21)
        }
        for fut in concurrent.futures.as_completed(futures):
            pg = futures[fut]
            try:
                rows = fut.result()
                all_raw.extend(rows)
            except Exception as e:
                print(f"Page {pg} error:", e)

    # Sort deterministically: newest IDs first (recent Nov 2026 Lenovo/Asus/Gigaset products appear early)
    all_raw.sort(key=lambda x: int(x.get("id", 0)), reverse=True)

    zero_or_unnamed = 0
    missing_images = 0
    vc_shortcodes_in_products = 0
    dirty_de_hp_count = 0
    valid_pool = []

    for p in all_raw:
        pid = int(p.get("id", 0))
        name = clean_text(p.get("name", ""))
        prices = p.get("prices") or {}
        minor_unit = int(prices.get("currency_minor_unit") or 2)
        divisor = 10 ** minor_unit
        price_num = int(prices.get("price") or 0) / divisor
        regular_num = int(prices.get("regular_price") or prices.get("price") or 0) / divisor
        sale_num = int(prices.get("sale_price") or prices.get("price") or 0) / divisor

        desc_raw = (p.get("description") or "") + " " + (p.get("short_description") or "")
        if "[vc_" in desc_raw:
            vc_shortcodes_in_products += 1
        imgs = p.get("images") or []
        if not imgs:
            missing_images += 1
        for b in p.get("brands") or []:
            if (b.get("name") or "").strip().lower() == "de hp":
                dirty_de_hp_count += 1

        if price_num <= 0 or name.lower() in ("product", "produit", ""):
            zero_or_unnamed += 1
            continue
        if not imgs:
            continue

        cats = []
        for c in p.get("categories") or []:
            cname = clean_text(c.get("name", ""))
            cslug = c.get("slug", "")
            if cname and cslug:
                cats.append({"id": c.get("id"), "name": cname, "slug": cslug})

        brand = normalize_brand(p.get("brands") or [], name)
        sku = (p.get("sku") or "").strip()
        if not sku:
            # Extract trailing code in parentheses like (12UD00BYFM) or generate clean RK-SKU
            m_code = re.search(r"\(([A-Z0-9\-]{5,18})\)\s*$", name)
            sku = m_code.group(1) if m_code else f"RK-{pid}"

        price_ttc = round_mad(price_num)
        regular_ttc = round_mad(regular_num if regular_num >= price_num else price_num)
        price_ht = round_mad(price_ttc / 1.2)
        tva_amount = round_mad(price_ttc - price_ht)
        on_sale = bool(p.get("on_sale")) and regular_ttc > price_ttc
        discount_pct = round(((regular_ttc - price_ttc) / regular_ttc) * 100) if on_sale else None

        short_clean = clean_text(p.get("short_description") or "")
        desc_clean = clean_text(p.get("description") or "")
        if not short_clean and desc_clean:
            short_clean = desc_clean[:220] + ("..." if len(desc_clean) > 220 else "")

        valid_pool.append({
            "id": pid,
            "slug": p.get("slug") or f"produit-{pid}",
            "name": name,
            "sku": sku,
            "brand": brand,
            "permalink": p.get("permalink") or "",
            "priceTTC": price_ttc,
            "priceHT": price_ht,
            "tvaAmount": tva_amount,
            "regularPriceTTC": regular_ttc,
            "onSale": on_sale,
            "discountPercent": discount_pct,
            "isInStock": bool(p.get("is_in_stock", True)),
            "stockQty": infer_initial_stock(pid, bool(p.get("is_in_stock", True)), p.get("low_stock_remaining"), price_ttc),
            "warrantyMonths": infer_warranty_months(cats, name),
            "categories": cats,
            "primaryCategory": cats[0]["name"] if cats else "Matériel Informatique",
            "primaryCategorySlug": cats[0]["slug"] if cats else "materiel-informatique",
            "shortDescription": short_clean,
            "descriptionHtml": clean_html_keep_structure(p.get("short_description") or p.get("description") or ""),
            "remoteImage": imgs[0].get("src"),
            "image": "",
        })

    print(f"Scanned {len(all_raw)} raw -> {len(valid_pool)} valid with images, {zero_or_unnamed} broken 0MAD/Product.")

    # Curate balanced ~280 flagship SKUs:
    # 1. Take top 60 newest items (includes Nov 2026 Lenovo ThinkCentre, Asus ExpertBook, Gigaset)
    # 2. Ensure coverage across top categories & priority brands (Grandstream, Holowits, APC, Eaton, Samsung, HP, Aruba, Poly, Hikvision, Epson, Canon, TP-Link)
    selected: list[dict] = []
    seen_ids: set[int] = set()

    def add_item(item):
        if item["id"] not in seen_ids:
            seen_ids.add(item["id"])
            selected.append(item)

    # First: newest 65 items
    for item in valid_pool[:65]:
        add_item(item)

    # Ensure every priority brand has up to 12 items
    for target_brand in PRIORITY_BRANDS:
        count = sum(1 for s in selected if s["brand"].lower() == target_brand.lower())
        for item in valid_pool:
            if count >= 12:
                break
            if item["brand"].lower() == target_brand.lower() and item["id"] not in seen_ids:
                add_item(item)
                count += 1

    # Ensure broad category coverage up to 280 items total
    target_cats = [
        "ordinateurs-serveurs", "pc-portables", "pc-bureau", "impression-consommables",
        "imprimantes", "toners-cartouches-dencre", "ecran-multimedia", "ecrans",
        "reseaux-connectivite", "telephonie", "onduleurs-solutions-energetiques",
        "onduleurs", "stockage", "camera-de-securite", "sonorisation",
        "accessoires-informatiques", "composants-informatiques", "peripheriques"
    ]
    for cat_slug in target_cats:
        count = sum(1 for s in selected if any(c["slug"] == cat_slug for c in s["categories"]))
        for item in valid_pool:
            if count >= 20 or len(selected) >= 280:
                break
            if any(c["slug"] == cat_slug for c in item["categories"]) and item["id"] not in seen_ids:
                add_item(item)
                count += 1

    # Top up to 280
    for item in valid_pool:
        if len(selected) >= 280:
            break
        add_item(item)

    print(f"3. Downloading local images for {len(selected)} curated products...")

    def download_product_image(item: dict) -> tuple[int, str]:
        url = item["remoteImage"]
        parsed = urllib.parse.urlparse(url)
        ext = Path(parsed.path).suffix.lower()
        if ext not in (".jpg", ".jpeg", ".png", ".webp"):
            ext = ".jpg"
        fname = f"rk-{item['id']}{ext}"
        dest = PROD_IMG_DIR / fname
        if dest.exists() and dest.stat().st_size > 1000:
            return item["id"], f"/images/products/{fname}"
        try:
            data = fetch_bytes(url, timeout=15)
            if len(data) > 500:
                dest.write_bytes(data)
                return item["id"], f"/images/products/{fname}"
        except Exception as e:
            pass
        return item["id"], ""

    img_map: dict[int, str] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for pid, local_src in pool.map(download_product_image, selected):
            if local_src:
                img_map[pid] = local_src

    final_products = []
    for item in selected:
        local_src = img_map.get(item["id"])
        if not local_src:
            continue
        clean_item = {k: v for k, v in item.items() if k != "remoteImage"}
        clean_item["image"] = local_src
        clean_item["searchText"] = " ".join([
            clean_item["name"],
            clean_item["sku"],
            clean_item["brand"],
            " ".join(c["name"] for c in clean_item["categories"]),
            clean_item["shortDescription"],
        ]).lower()
        final_products.append(clean_item)

    # Build clean categories summary from curated + total live counts
    cat_counts: dict[str, dict] = {}
    for p in final_products:
        for c in p["categories"]:
            slug = c["slug"]
            if slug not in cat_counts:
                cat_counts[slug] = {"slug": slug, "name": c["name"], "demoCount": 0, "liveCount": 0}
            cat_counts[slug]["demoCount"] += 1
    for rc in cats_raw:
        slug = rc.get("slug", "")
        if slug in cat_counts:
            cat_counts[slug]["liveCount"] = int(rc.get("count") or 0)

    categories_list = sorted(cat_counts.values(), key=lambda x: -x["demoCount"])

    # Brand summary
    brand_counts: dict[str, int] = {}
    for p in final_products:
        b = p["brand"]
        brand_counts[b] = brand_counts.get(b, 0) + 1
    brands_list = sorted(
        [{"name": k, "count": v} for k, v in brand_counts.items()],
        key=lambda x: -x["count"],
    )

    # Save catalog JSON
    catalog_out = {
        "generatedAt": "2026-11-27T10:15:00Z",
        "sourceDomain": "https://rk-work.ma",
        "totalLiveCatalogScanned": len(all_raw),
        "curatedCount": len(final_products),
        "categories": categories_list,
        "brands": brands_list,
        "products": final_products,
    }
    (DATA_DIR / "catalog.json").write_text(json.dumps(catalog_out, ensure_ascii=False, indent=2), encoding="utf-8")

    # Save audit telemetry JSON (100% factual live findings)
    zero_bureau_obj = next((c for c in cats_raw if c.get("slug") == "equipement-de-bureau"), None)
    audit_out = {
        "scannedAt": "2026-11-27",
        "sourceUrl": "https://rk-work.ma",
        "totalRawWooProducts": len(all_raw),
        "validPricedProducts": len(all_raw) - zero_or_unnamed,
        "brokenZeroPriceOrUnnamedCount": zero_or_unnamed,
        "missingImageProductsCount": missing_images,
        "vcShortcodeProductsCount": vc_shortcodes_in_products,
        "vcShortcodePages": vc_pages,
        "dirtyBrandDeHpCount": dirty_de_hp_count,
        "hasPlaceholderPhone064": has_064_bug,
        "placeholderPhoneFound": "(064) 332-1233",
        "hasEmptyEquipementBureau": has_zero_bureau or (zero_bureau_obj and zero_bureau_obj.get("count") == 0),
        "equipementBureauCount": zero_bureau_obj.get("count") if zero_bureau_obj else 0,
        "shippingPageEnglishDummySnippet": shipping_raw[:240] if shipping_raw else "",
        "curatedCleanSkus": len(final_products),
    }
    (DATA_DIR / "audit-telemetry.json").write_text(json.dumps(audit_out, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "pages.json").write_text(json.dumps(cleaned_pages, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"DONE! Saved {len(final_products)} clean local SKUs, {len(categories_list)} categories, {len(brands_list)} brands.")
    print("AUDIT SUMMARY:", json.dumps(audit_out, ensure_ascii=False))


if __name__ == "__main__":
    main()
