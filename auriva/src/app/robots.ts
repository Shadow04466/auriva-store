import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// NOTE: public/robots.txt is the file crawlers actually read (static files
// in public/ take precedence over this route). Keep both files in sync.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/cart",
        "/checkout",
        "/account",
        "/wishlist",
        "/search",
        "/password",
        "/en/",
        "/*.woff2$",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
