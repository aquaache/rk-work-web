import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogData } from "@/lib/data";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getCatalogData().products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { products } = getCatalogData();
  const product = products.find((p) => p.slug === slug);
  if (!product) return { title: "Produit introuvable" };
  return {
    title: product.name,
    description: `${product.name} (${product.sku}) — ${product.brand} chez RK Work El Jadida.`,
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

  return <ProductDetailClient product={product} />;
}
