import React from "react";
import { getProducts, getSettings } from "@/lib/db";
import { StitchLookbookHome } from "@/components/StitchLookbookHome";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";
import type { Product } from "@/lib/types";

// ISR: homepage HTML is cached on the CDN for 5 minutes instead of being
// rebuilt + DB-queried on every visit (was force-dynamic). Prices/stock
// refresh within 5 minutes of a change.
export const revalidate = 300;

export default async function HomePage() {
  const [settings, allProducts] = await Promise.all([
    getSettings(),
    getProducts(),
  ]);

  // Homepage only shows 6 products per tab and only their first image, but
  // getProducts() returns all 20 products x 3 data-URI images each.
  // Sending all of that to the client was most of the 16.8 MB page.
  // Send, per tab, the 6 products that tab can actually show (deduplicated),
  // each with only its first image — stripped here, on the server.
  const byTab: Product[][] = [
    allProducts.slice(0, 6),
    allProducts.filter((p) => p.suit_type === "3-Piece").slice(0, 6),
    allProducts.filter((p) => p.suit_type === "2-Piece").slice(0, 6),
    allProducts
      .filter(
        (p) =>
          p.category_slug === "premium" ||
          p.collection_tag.toLowerCase().includes("festive") ||
          p.season.toLowerCase().includes("festive")
      )
      .slice(0, 6),
    allProducts
      .filter(
        (p) => p.discount_price_pkr !== null && p.discount_price_pkr < p.price_pkr
      )
      .slice(0, 6),
  ];
  const seen = new Set<number>();
  const products = byTab
    .flat()
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .map((p) => ({ ...p, images: p.images.slice(0, 1) }));

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Featured AURIVA Suits",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      url: `${SITE_URL}/products/${p.slug}`,
    })),
  };

  return (
    <>
      <JsonLd data={itemListSchema} />
      <StitchLookbookHome settings={settings} products={products} />
    </>
  );
}
