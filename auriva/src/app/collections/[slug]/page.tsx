import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/ShopCatalog";

const COLLECTION_META: Record<string, { title: string; subtitle: string }> = {
  "new-arrivals": {
    title: "New Arrivals",
    subtitle: "Freshly curated Pakistani unstitched lawn, cotton, and festive ensembles for the new season.",
  },
  "best-sellers": {
    title: "Best Sellers",
    subtitle: "Our most admired unstitched 2-piece and 3-piece designs across Pakistan.",
  },
  lawn: {
    title: "Lawn Collection",
    subtitle: "Breathable, finely woven Pakistani lawn crafted for effortless summer grace.",
  },
  premium: {
    title: "Premium Collection",
    subtitle: "Elevated embroidered chiffon, jacquard, and silk-blend unstitched edits.",
  },
  "3-piece": {
    title: "3-Piece Collection",
    subtitle: "Complete unstitched 3-piece suits with shirt, trouser, and coordinated dupatta.",
  },
  "2-piece": {
    title: "2-Piece Collection",
    subtitle: "Minimalist unstitched 2-piece shirt and trouser ensembles for everyday refinement.",
  },
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const meta = COLLECTION_META[slug];
  if (!meta) return { title: "Collection" };
  return {
    title: meta.title,
    description: meta.subtitle,
  };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = COLLECTION_META[slug];
  if (!meta) notFound();
  const products = await getProducts();
  return (
    <ShopCatalog
      initialProducts={products}
      initialCategory={slug}
      title={meta.title}
      subtitle={meta.subtitle}
    />
  );
}
