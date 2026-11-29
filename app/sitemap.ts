import type { MetadataRoute } from "next";
import { getCatalogData } from "@/lib/data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://rk-work-demo.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const { products } = getCatalogData();
  const now = new Date().toISOString();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now },
    { url: `${SITE_URL}/boutique`, lastModified: now },
    { url: `${SITE_URL}/a-propos`, lastModified: now },
    { url: `${SITE_URL}/contact`, lastModified: now },
    { url: `${SITE_URL}/retours-livraison`, lastModified: now },
    { url: `${SITE_URL}/cgv`, lastModified: now },
    { url: `${SITE_URL}/mentions-legales`, lastModified: now },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${SITE_URL}/produit/${product.slug}`,
    lastModified: now,
  }));

  return [...staticRoutes, ...productRoutes];
}
