import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MessageCircle } from "lucide-react";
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
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-brand px-7 text-base font-semibold text-white transition-colors hover:bg-brand-hover";
const secondaryButton =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-line px-7 text-base font-semibold transition-colors hover:border-ink";

export default function HomePage() {
  const { products } = getCatalogData();
  const featured = FEATURED_BRANDS.map((brand) =>
    products.find((p) => p.brand === brand && p.stockQty > 0)
  ).filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div>
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:pb-20 lg:pt-16">
        <div>
          <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
            Votre matériel informatique à El Jadida
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-body">
            Ordinateurs, téléphonie, caméras et réseau pour les entreprises, les administrations et
            les particuliers.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/boutique" className={primaryButton}>
              Voir les produits
              <ArrowRight className="h-5 w-5" />
            </Link>
            <a href={quoteUrl} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
              <MessageCircle className="h-5 w-5" />
              Demander un devis
            </a>
          </div>
        </div>

        <div className="grid grid-cols-5 grid-rows-2 gap-3 sm:gap-4">
          <Link
            href="/boutique?cat=ordinateurs-serveurs"
            className="col-span-3 row-span-2 flex items-center rounded-3xl bg-panel p-4 sm:p-8"
            aria-label="Voir les ordinateurs"
          >
            <Image src="/images/products/rk-9334.webp" alt="Ordinateur portable Asus ExpertBook" width={700} height={700} priority className="w-full mix-blend-multiply" />
          </Link>
          <Link href="/boutique?cat=telephone-fix" className="col-span-2 aspect-square rounded-3xl bg-panel p-4 sm:p-6" aria-label="Voir la téléphonie">
            <Image src="/images/products/rk-20164.jpg" alt="Téléphone IP Grandstream" width={400} height={400} priority className="h-full w-full object-contain mix-blend-multiply" />
          </Link>
          <Link href="/boutique?cat=camera-de-securite" className="col-span-2 aspect-square rounded-3xl bg-panel p-4 sm:p-6" aria-label="Voir les caméras">
            <Image src="/images/products/rk-20281.jpg" alt="Caméra de surveillance Holowits" width={400} height={400} priority className="h-full w-full object-contain mix-blend-multiply" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="rayons">
        <h2 id="rayons" className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
          Nos rayons
        </h2>
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
          {CATEGORY_TILES.map((tile) => (
            <li key={tile.slug}>
              <Link href={`/boutique?cat=${tile.slug}`} className="group block rounded-2xl bg-panel p-4 sm:p-6">
                <Image src={tile.image} alt="" width={320} height={320} className="aspect-[4/3] w-full object-contain mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-[1.05]" />
                <span className="mt-3 block text-center text-base font-semibold">{tile.label}</span>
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
          <Link href="/boutique" className="inline-flex min-h-[44px] items-center gap-1.5 text-base font-semibold text-brand hover:underline">
            Tous les produits
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="devis">
        <div className="grid gap-8 rounded-3xl bg-[#10351b] px-6 py-12 text-white sm:px-12 lg:grid-cols-2 lg:items-center lg:py-16">
          <h2 id="devis" className="text-3xl font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
            Devis pour entreprises et administrations
          </h2>
          <div>
            <p className="max-w-md text-lg leading-relaxed text-white/85">
              Commandez directement en ligne ou envoyez votre liste de matériel sur WhatsApp.
              Préparation express, retrait immédiat au magasin d'El Jadida ou livraison partout au Maroc.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href={quoteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-ink hover:bg-brand-soft">
                <MessageCircle className="h-5 w-5" />
                Écrire sur WhatsApp
              </a>
              <a href={`tel:${RK_WORK_INFO.phoneGsmTel}`} className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-white/40 px-7 font-semibold tabular-nums hover:border-white">
                {RK_WORK_INFO.phoneGsm}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-2 lg:px-8" aria-labelledby="magasin">
        <div>
          <h2 id="magasin" className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
            Le magasin à El Jadida
          </h2>
          <dl className="mt-7 space-y-5 text-base">
            <div>
              <dt className="font-semibold">Adresse</dt>
              <dd className="mt-1 text-body">{RK_WORK_INFO.storeAddress}</dd>
            </div>
            <div>
              <dt className="font-semibold">Horaires</dt>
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
          className="h-80 w-full rounded-3xl border-0 bg-panel lg:h-full lg:min-h-[320px]"
        />
      </section>
    </div>
  );
}
