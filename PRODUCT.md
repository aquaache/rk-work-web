# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 15 (App Router, TypeScript, Tailwind CSS) with local scraped catalog JSON and locally cached product imagery under `public/images/`, ready for immediate preview and Vercel (`cdg1`) deployment.

## Users

- El Jadida and national Moroccan corporate buyers, universities (e.g., public procurement / *marchés publics*), PMEs, and retail customers searching for IT workstations, servers, printers, toners, grandstream IP telephony, networking, UPS units, and CCTV security gear.
- RK Work SARL AU management (**Ayoub Kouza**, Gérant / PDG) and counter staff operating counter POS sales, B2B quotations (`Devis`), deliveries (`BL`), DGI-compliant `ICE`/`TVA` invoices, and **Sage 100** accounting exports.

## Product Purpose

Unified Storefront (`/` & `/boutique`), Counter Point-of-Sale (`/pos`), Commercial ERP & Public Procurement Pipeline (`/erp`), and Live Website Diagnostic (`/audit`) tailored specifically for **RK Work SARL AU (El Jadida)**, replacing legacy WordPress/WooCommerce defects while synchronizing online storefront stock, counter cash sales, B2B `HT`/`TTC` quoting, and Moroccan fiscal accounting.

## Brand Commitments & Verified Legal Truth

- **Company:** RK Work SARL AU (Founded 2017, Capital `100 000 DH`, PDG / Gérant: **Ayoub Kouza**)
- **Storefront Address:** `Av. Al Moujahid Al Ayachi (35 Lotiss. Labatiya), El Jadida 24000`
- **Registered Legal Address:** `Lot Al Manar Zone 1 N° 169 Bis – El Jadida – BP : 606 Plateau`
- **Direct Owner GSM / WhatsApp:** `+212 6 62 33 04 08`
- **Landline / Fax:** `+212 5 23 33 68 99`
- **Email:** `contact@rk-work.ma`
- **Moroccan Fiscal Identifiers:** `RC 13915 / EL JADIDA` · `ICE 001992359000082` · `IF 24946047` · `Taxe Professionnelle 43000187` · `CNSS 5730058`
- **Operating Hours:** Lundi–Vendredi `09h00–12h30 & 14h30–18h30` · Samedi `09h00–12h30`
- **Return Policy:** `7 jours` dans l'emballage d'origine avec facture.
- **Brand Color:** RK Work Tech Green (`#29A242` / accessible UI `#1B7A30`) anchored with Slate Ink (`#0F172A`) on clean `#FFFFFF` and `#F8FAFC` surfaces.

## Product Principles

1. **Zero Broken Listings:** Filter out `0 MAD` / unnamed `"Product"` items, clean `[vc_*]` shortcodes, normalize brand duplicates (`de HP` -> `HP`), and replace placeholder phone/English shipping templates.
2. **B2B + B2C Clarity:** Global `TTC` / `HT (20% TVA)` toggle across storefront, product sheets, and proforma requests, with deterministic half-up MAD rounding.
3. **Live Cross-Module Sync:** Storefront stock, POS counter tickets, and ERP `Bon de Livraison` / `Facture` / `Avoir` transitions share one atomic browser inventory & ledger store (`localStorage` + `BroadcastChannel`), complete with UTF-8 BOM **Sage 100 CSV export**.
4. **Honest Demo Labeling:** Every pre-populated tender/customer dossier (e.g., faculties, local PMEs) is clearly labeled as a demonstration dataset, while catalog items, legal identifiers, and audit metrics reflect live verified `rk-work.ma` data.
