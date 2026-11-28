import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import { getAuditTelemetry } from "@/lib/data";
import { RK_WORK_INFO } from "@/lib/store-info";

export const metadata: Metadata = {
  title: "Diagnostic du site actuel",
  robots: { index: false },
  description:
    "Comparatif factuel des anomalies détectées sur rk-work.ma et des corrections implémentées dans la nouvelle plateforme RK Work.",
};

export default function AuditPage() {
  const audit = getAuditTelemetry();

  const rows = [
    {
      area: "Fiches produits à 0 DH / Sans titre",
      before: `${audit.brokenZeroPriceOrUnnamedCount} entrées sur ${audit.totalRawWooProducts} fiches WooCommerce affichent "Product" à 0,00 DH TTC (plus ${audit.missingImageProductsCount} sans photo).`,
      after: `${audit.curatedCleanSkus} fiches actives validées, 100% avec prix > 0 DH, SKU explicite et visuel hébergé localement.`,
      href: "/boutique",
      cta: "Vérifier la Boutique",
    },
    {
      area: "Numéro erroné dans le pied de page",
      before: `Le lien cliquable tel: du pied de page pointe vers "${audit.placeholderPhoneFound}" juste à côté du GSM d'Ayoub.`,
      after: `Numéros unifiés et vérifiés partout : ${RK_WORK_INFO.phoneGsm} (GSM/WhatsApp) et ${RK_WORK_INFO.phoneFixed} (Fixe).`,
      href: "/contact",
      cta: "Voir Contact",
    },
    {
      area: "Catégorie Equipement de bureau vide",
      before: `Le bloc page d'accueil affiche "Equipement de bureau : ${audit.equipementBureauCount} products" aux acheteurs.`,
      after: `Rayons structurés affichant exclusivement les catégories peuplées et compteurs exacts en temps réel.`,
      href: "/",
      cta: "Voir Accueil",
    },
    {
      area: "Page Livraison (/shipping) non traduite",
      before: `Contenu WordPress anglais par défaut : "${audit.shippingPageEnglishDummySnippet}..."`,
      after: `Politique claire en français adaptée à El Jadida (24h) et au national (48h) avec retour ${RK_WORK_INFO.returnPolicyDays} jours.`,
      href: "/retours-livraison",
      cta: "Voir Livraison",
    },
    {
      area: "Shortcodes [vc_row] visibles",
      before: `${audit.vcShortcodePages.length} pages légales/institutionnelles exposent des balises brutes [vc_row][vc_column_text] dans l'API REST.`,
      after: `Rendu propre des Mentions légales, CGV, À propos et fiches produits sans aucune balise de constructeur.`,
      href: "/mentions-legales",
      cta: "Voir Mentions Légales",
    },
    {
      area: "Taxonomie marque en doublon",
      before: `${audit.dirtyBrandDeHpCount} articles portent la marque parasite "de HP" séparée de "HP" (283 articles).`,
      after: `Taxonomie normalisée ("de HP" fusionné vers "HP") pour des filtres B2B et appels d'offres sans perte.`,
      href: "/boutique?brand=HP",
      cta: "Filtrer HP",
    },
    {
      area: "Tarification B2B HT/TTC, Caisse & Sage 100",
      before: `Site vitrine isolé sans bascule HT/TTC, sans caisse comptoir et sans export vers Sage Cloud 100.`,
      after: `Bascule HT/TTC globale, Caisse POS (ticket 80mm), workflow Devis → BL → Facture ICE et export CSV Sage 100.`,
      href: "/erp",
      cta: "Tester Sage 100",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="border-b border-line pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Diagnostic Technique Avant / Après — rk-work.ma
          </h1>
          <p className="text-sm text-body mt-1.5 max-w-3xl">
            Audit automatisé effectué le {audit.scannedAt} sur{" "}
            <span className="text-ink">{audit.sourceUrl}</span> ({audit.totalRawWooProducts} fiches WooCommerce et {audit.vcShortcodePages.length} pages inspectées).
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/pos"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            <span>Démarrer Caisse POS</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Link>
          <Link
            href="/erp"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-black"
          >
            <span>Ouvrir ERP &amp; Sage 100</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>

      {/* Audit Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-xs text-body">Catalogue brut audité</p>
          <p className="text-2xl font-bold text-ink mt-1 tabular-nums">
            {audit.totalRawWooProducts}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <p className="text-xs text-red-700">Fiches à 0 DH / &quot;Product&quot;</p>
          <p className="text-2xl font-bold text-red-800 mt-1 tabular-nums">
            {audit.brokenZeroPriceOrUnnamedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs text-amber-800">Pages avec tags [vc_row]</p>
          <p className="text-2xl font-bold text-amber-900 mt-1 tabular-nums">
            {audit.vcShortcodePages.length}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-brand-soft p-4">
          <p className="text-xs text-brand-ink">Références propres déployées</p>
          <p className="text-2xl font-bold text-brand-ink mt-1 tabular-nums">
            {audit.curatedCleanSkus}
          </p>
        </div>
      </div>

      {/* Comparison Matrix */}
      <div className="space-y-4">
        {rows.map((row) => (
          <div
            key={row.area}
            className="rounded-2xl border border-line bg-white p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
          >
            <div className="lg:col-span-2">
              <h2 className="text-sm font-bold text-ink">{row.area}</h2>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-red-200 bg-red-50/60 p-3.5 text-xs text-red-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div>
                <p className="font-bold text-red-800 mb-0.5">Avant (rk-work.ma)</p>
                <p className="leading-relaxed">{row.before}</p>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-emerald-200 bg-brand-soft p-3.5 text-xs text-brand-ink flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" strokeWidth={1.75} />
              <div>
                <p className="font-bold mb-0.5">Après (Nouvelle Suite)</p>
                <p className="leading-relaxed">{row.after}</p>
              </div>
            </div>

            <div className="lg:col-span-2 flex lg:justify-end">
              <Link
                href={row.href}
                className="min-h-[44px] w-full lg:w-auto inline-flex items-center justify-center gap-1 rounded-full border border-line bg-white px-3.5 text-xs font-semibold text-ink hover:bg-panel text-center"
              >
                <span>{row.cta}</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
