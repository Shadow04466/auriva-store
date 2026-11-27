import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticRoutes = [
    "",
    "/shop",
    "/collections/new-arrivals",
    "/collections/best-sellers",
    "/collections/lawn",
    "/collections/premium",
    "/collections/2-piece",
    "/collections/3-piece",
    "/about",
    "/contact",
    "/faq",
    "/policies/shipping",
    "/policies/returns",
    "/policies/privacy",
    "/policies/terms",
    "/track-order",
  ];
  const productRoutes = getProducts().map((p) => `/products/${p.slug}`);
  return [...staticRoutes, ...productRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));
}
