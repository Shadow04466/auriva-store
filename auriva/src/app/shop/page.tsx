import type { Metadata } from "next";
import { getProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/ShopCatalog";

export const metadata: Metadata = {
  title: "Shop All Unstitched Suits",
  description:
    "Browse AURIVA's complete collection of Pakistani women's unstitched 2-piece and 3-piece lawn, cotton, and festive suits.",
};

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const products = await getProducts();
  return (
    <ShopCatalog
      initialProducts={products}
      initialCategory={sp.category || "all"}
      initialSearch={sp.search || ""}
    />
  );
}
