import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/db";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

type Entry = {
  url: string;
  lastModified: Date;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: Entry[] = [
    { url: "", lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: "/shop", lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: "/collections/new-arrivals", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/collections/best-sellers", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/collections/lawn", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/collections/premium", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/collections/2-piece", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/collections/3-piece", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: "/about", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: "/contact", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: "/faq", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: "/policies/shipping", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: "/policies/returns", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: "/policies/privacy", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: "/policies/terms", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: "/track-order", lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];
  const products = await getProducts();
  const productRoutes: Entry[] = products.map((p) => {
    const d = new Date(p.created_at);
    return {
      url: `/products/${p.slug}`,
      lastModified: Number.isNaN(d.getTime()) ? now : d,
      changeFrequency: "weekly",
      priority: 0.8,
    };
  });
  return [...staticRoutes, ...productRoutes].map((route) => ({
    url: `${SITE_URL}${route.url}`,
    lastModified: route.lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
