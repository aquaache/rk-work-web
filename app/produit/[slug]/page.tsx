import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogData } from "@/lib/data";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getCatalogData().products.map((p) => ({ slug: p.slug }));
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://rk-work-demo.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { products } = getCatalogData();
  const product = products.find((p) => p.slug === slug);
  if (!product) return { title: "Produit introuvable" };
  const description = `${product.name} (${product.sku}), marque ${product.brand}, disponible chez RK Work à El Jadida avec retrait magasin ou livraison Maroc.`;
  return {
    title: product.name,
    description,
    alternates: {
      canonical: `/produit/${product.slug}`,
    },
    openGraph: {
      title: product.name,
      description,
      url: `/produit/${product.slug}`,
      type: "website",
      images: [{ url: product.image, alt: product.name }],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products } = getCatalogData();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    image: product.image.startsWith("http") ? product.image : `${SITE_URL}${product.image}`,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/produit/${product.slug}`,
      priceCurrency: "MAD",
      price: product.priceTTC,
      availability:
        product.stockQty > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/PreOrder",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Boutique", item: `${SITE_URL}/boutique` },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: `${SITE_URL}/produit/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
