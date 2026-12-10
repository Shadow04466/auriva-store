import type { Metadata } from "next";
import { getProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/ShopCatalog";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shop All Suits",
  description:
    "Browse AURIVA's complete collection of Pakistani women's 2-piece and 3-piece lawn, cotton, and festive suits.",
};

export const revalidate = 300;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const allProducts = await getProducts();
  // Shop grid only ever shows the first image per product; sending all 3
  // data-URI images per product tripled the page payload.
  const products = allProducts.map((p) => ({
    ...p,
    images: p.images.slice(0, 1),
  }));
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Shop All Suits — AURIVA",
    url: `${SITE_URL}/shop`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: products.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.name,
        url: `${SITE_URL}/products/${p.slug}`,
      })),
    },
  };
  return (
    <>
      <JsonLd data={collectionSchema} />
      <ShopCatalog
        initialProducts={products}
        initialCategory={sp.category || "all"}
        initialSearch={sp.search || ""}
      />
    </>
  );
}
