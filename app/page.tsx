import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MessageCircle, ShieldCheck, Truck, FileCheck2, ChevronDown } from "lucide-react";
import { getCatalogData } from "@/lib/data";
import { RK_WORK_INFO } from "@/lib/store-info";
import { buildWhatsAppUrl } from "@/lib/fiscal";
import { ProductCard } from "@/components/ProductCard";

const CATEGORY_TILES = [
  { slug: "ordinateurs-serveurs", label: "Ordinateurs", image: "/images/products/rk-20550.jpg" },
  { slug: "ecran-multimedia", label: "Écrans", image: "/images/products/rk-13568.jpg" },
  { slug: "telephone-fix", label: "Téléphonie", image: "/images/products/rk-20164.jpg" },
  { slug: "camera-de-securite", label: "Caméras", image: "/images/products/rk-20281.jpg" },
  { slug: "reseaux-connectivite", label: "Réseau", image: "/images/products/rk-18059.jpg" },
  { slug: "onduleurs", label: "Onduleurs", image: "/images/products/rk-18687.jpg" },
  { slug: "impression-consommables", label: "Impression", image: "/images/products/rk-17090.jpg" },
  { slug: "accessoires-informatiques", label: "Accessoires", image: "/images/products/rk-12741.jpg" },
] as const;

const FEATURED_BRANDS = ["Lenovo", "Grandstream", "Asus", "TP-Link", "APC", "HP", "Epson", "Dell"];

const quoteUrl = buildWhatsAppUrl(
  "Bonjour RK Work, je souhaite recevoir un devis.",
  RK_WORK_INFO.whatsappDigits
);

const primaryButton =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full liquid-glass-tinted px-7 text-base font-semibold text-white";
const secondaryButton =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full liquid-glass-pill px-7 text-base font-semibold text-ink";

const GUIDE_STEPS = [
  {
    step: "01",
    title: "Choisissez votre matériel",
    desc: "356 références pro en stock réel, prix nets affichés.",
    href: "#rayons",
    cta: "Parcourir les rayons",
  },
  {
    step: "02",
    title: "Commandez ou chiffrez",
    desc: "Panier express ou devis officiel avec ICE & TVA 20 %.",
    href: "#devis",
    cta: "Demander un devis",
  },
  {
    step: "03",
    title: "Retrait 1h ou livraison",
    desc: "Enlèvement immédiat à El Jadida ou expédition Maroc.",
    href: "#magasin",
    cta: "Voir le magasin",
  },
] as const;

export default function HomePage() {
  const { products } = getCatalogData();
  const featured = FEATURED_BRANDS.map((brand) =>
    products.find((p) => p.brand === brand && p.stockQty > 0)
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://rk-work-demo.vercel.app";
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "ComputerStore",
    name: RK_WORK_INFO.brandName,
    legalName: RK_WORK_INFO.legalName,
    url: siteUrl,
    image: `${siteUrl}/images/site/hero-rk-work.jpg`,
    telephone: RK_WORK_INFO.phoneGsmTel,
    email: RK_WORK_INFO.email,
    priceRange: "MAD",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Av. Al Moujahid Al Ayachi (35 Lotiss. Labatiya)",
      addressLocality: "El Jadida",
      postalCode: "24000",
      addressCountry: "MA",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "18:30",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Saturday"],
        opens: "09:00",
        closes: "12:30",
      },
    ],
  };
  const guideSteps = GUIDE_STEPS.map((item) =>
    item.step === "01"
      ? { ...item, desc: `${products.length} références pro en stock réel, prix nets affichés.` }
      : item
  );

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
      />
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6">
        <div className="relative min-h-[540px] overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-xl sm:min-h-[600px] sm:rounded-[36px] lg:min-h-[640px]">
          {/* Living gradient color blurs */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="animate-glow-drift absolute -left-20 -top-20 h-80 w-80 rounded-full bg-emerald-400/20 blur-[95px]" />
            <div className="animate-glow-drift absolute -right-20 top-10 h-80 w-80 rounded-full bg-sky-400/20 blur-[95px]" />
            <div className="absolute bottom-0 left-1/2 h-72 w-96 -translate-x-1/2 rounded-full bg-indigo-400/15 blur-[100px]" />
          </div>

          {/* Left & Right blurred iPhones for depth of field */}
          <div
            className="pointer-events-none absolute -left-6 top-1/2 hidden -translate-y-1/2 select-none sm:block md:-left-2 lg:left-6"
            aria-hidden="true"
          >
            <div className="animate-iphone-left w-36 opacity-80 blur-[3px] md:w-44 md:blur-[4px] lg:w-52">
              <Image
                src="/images/site/hero-iphone-white.jpg"
                alt=""
                width={420}
                height={600}
                priority
                className="h-auto w-full object-contain mix-blend-multiply"
              />
            </div>
          </div>

          <div
            className="pointer-events-none absolute -right-6 top-1/2 hidden -translate-y-1/2 select-none sm:block md:-right-2 lg:right-6"
            aria-hidden="true"
          >
            <div className="animate-iphone-right w-36 opacity-80 blur-[3px] md:w-44 md:blur-[4px] lg:w-52">
              <Image
                src="/images/site/hero-iphone-white.jpg"
                alt=""
                width={420}
                height={600}
                priority
                className="h-auto w-full -scale-x-100 object-contain mix-blend-multiply"
              />
            </div>
          </div>

          {/* Animated MacBook PC centered in the background */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 select-none"
            aria-hidden="true"
          >
            <div className="w-full max-w-[680px] opacity-35 sm:opacity-45 lg:max-w-[780px]">
              <div className="animate-macbook-float">
                <Image
                  src="/images/site/hero-macbook-white.jpg"
                  alt=""
                  width={1200}
                  height={675}
                  priority
                  className="h-auto w-full object-contain mix-blend-multiply"
                />
              </div>
              <div className="animate-macbook-shadow mx-auto -mt-3 h-4 w-3/4 rounded-full bg-slate-900/15 blur-xl" />
            </div>
          </div>

          {/* Soft radial white aura behind centered text for crisp contrast */}
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.88)_0%,rgba(255,255,255,0.45)_55%,transparent_100%)]"
            aria-hidden="true"
          />

          {/* Overlaid Hero Text & Liquid Glass Controls */}
          <div className="relative z-10 flex min-h-[540px] flex-col items-center justify-between p-6 text-center sm:min-h-[600px] sm:p-10 lg:min-h-[640px] lg:p-14">
            <div className="my-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide text-ink liquid-glass-pill">
                <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                En stock à El Jadida · {products.length} références prêtes à livrer
              </span>
              <h1 className="mt-5 text-[2.25rem] font-bold leading-[1.04] tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl">
                Équipez vos bureaux sans attendre.
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-body sm:text-lg">
                Ordinateurs pro, téléphonie IP, caméras et onduleurs en stock réel à El Jadida.
                Retrait express au comptoir ou devis B2B en 15 minutes.
              </p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/boutique" className={primaryButton}>
                  Explorer le catalogue
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <a
                  href={quoteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={secondaryButton}
                >
                  <MessageCircle className="h-5 w-5 text-brand" />
                  Devis WhatsApp immédiat
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-body sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand" />
                  Garantie constructeur
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileCheck2 className="h-4 w-4 text-brand" />
                  Facturation ICE &amp; TVA 20 %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-brand" />
                  Retrait 1h · Livraison Maroc
                </span>
              </div>
            </div>

            <div className="mt-6 flex w-full items-center justify-center border-t border-slate-200/70 pt-4">
              <a
                href="#guide"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-sm font-medium text-ink liquid-glass-pill"
              >
                Comment commander
                <ChevronDown className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="guide" className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-8 pt-2 sm:px-6 lg:px-8" aria-label="Parcours client">
        <div className="grid gap-3 md:grid-cols-3 sm:gap-4">
          {guideSteps.map((item) => (
            <a
              key={item.step}
              href={item.href}
              className="group flex min-h-[44px] items-start gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-sm font-bold text-white shadow-sm tabular-nums">
                {item.step}
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold text-ink">{item.title}</p>
                <p className="mt-1 text-sm leading-snug text-body">{item.desc}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:underline">
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="rayons">
        <h2 id="rayons" className="scroll-mt-24 text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
          Nos rayons
        </h2>
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
          {CATEGORY_TILES.map((tile) => (
            <li key={tile.slug}>
              <Link
                href={`/boutique?cat=${tile.slug}`}
                className="group block rounded-3xl border border-slate-200/80 bg-white/85 p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-6"
              >
                <Image
                  src={tile.image}
                  alt=""
                  width={320}
                  height={320}
                  className="aspect-[4/3] w-full object-contain mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.05]"
                />
                <span className="mt-3 block text-center text-base font-semibold text-ink">
                  {tile.label}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="selection">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="selection" className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
            Notre sélection
          </h2>
          <Link
            href="/boutique"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-brand liquid-glass-pill"
          >
            Tous les produits
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {featured.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="devis">
        <div className="grid gap-8 rounded-[28px] bg-gradient-to-br from-[#0e341a] via-[#10351b] to-[#081e10] px-6 py-12 text-white shadow-xl sm:rounded-[36px] sm:px-12 lg:grid-cols-2 lg:items-center lg:py-16">
          <h2 id="devis" className="scroll-mt-24 text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
            Devis pour entreprises et administrations
          </h2>
          <div>
            <p className="max-w-md text-lg leading-relaxed text-white/85">
              Commandez directement en ligne ou envoyez votre liste de matériel sur WhatsApp.
              Préparation express, retrait immédiat au magasin d&apos;El Jadida ou livraison partout au Maroc.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href={quoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-ink shadow-md transition-transform hover:-translate-y-0.5 hover:bg-brand-soft"
              >
                <MessageCircle className="h-5 w-5" />
                Écrire sur WhatsApp
              </a>
              <a
                href={`tel:${RK_WORK_INFO.phoneGsmTel}`}
                className="inline-flex min-h-[52px] items-center justify-center rounded-full px-7 font-semibold text-white tabular-nums liquid-glass-clear"
              >
                {RK_WORK_INFO.phoneGsm}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-2 lg:px-8" aria-labelledby="magasin">
        <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <h2 id="magasin" className="scroll-mt-24 text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
            Le magasin à El Jadida
          </h2>
          <dl className="mt-7 space-y-5 text-base">
            <div>
              <dt className="font-semibold text-ink">Adresse</dt>
              <dd className="mt-1 text-body">{RK_WORK_INFO.storeAddress}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Horaires</dt>
              <dd className="mt-1 text-body">Lundi au vendredi : 9h00 à 12h30 et 14h30 à 18h30</dd>
              <dd className="text-body">Samedi : 9h00 à 12h30</dd>
            </div>
          </dl>
          <a href={RK_WORK_INFO.googleMapsUrl} target="_blank" rel="noopener noreferrer" className={`mt-8 ${secondaryButton}`}>
            Voir l’itinéraire
          </a>
        </div>
        <iframe
          title="Plan du magasin RK Work à El Jadida"
          src={RK_WORK_INFO.mapEmbedUrl}
          loading="lazy"
          className="h-80 w-full rounded-[28px] border border-white/70 bg-panel shadow-lg lg:h-full lg:min-h-[340px]"
        />
      </section>
    </div>
  );
}
