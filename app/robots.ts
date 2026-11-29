import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://rk-work-demo.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/management", "/admin", "/pos", "/erp", "/audit"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
