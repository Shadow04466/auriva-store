import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/db";
import { ShopCatalog } from "@/components/ShopCatalog";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

const COLLECTION_META: Record<string, { title: string; subtitle: string }> = {
  "new-arrivals": {
    title: "New Arrivals",
    subtitle: "Freshly curated Pakistani lawn, cotton, and festive ensembles for the new season.",
  },
  "best-sellers": {
    title: "Best Sellers",
    subtitle: "Our most admired 2-piece and 3-piece designs across Pakistan.",
  },
  lawn: {
    title: "Lawn Collection",
    subtitle: "Breathable, finely woven Pakistani lawn crafted for effortless summer grace.",
  },
  premium: {
    title: "Premium Collection",
    subtitle: "Elevated embroidered chiffon, jacquard, and silk-blend edits.",
  },
  "3-piece": {
    title: "3-Piece Collection",
    subtitle: "Complete 3-piece suits with shirt, trouser, and coordinated dupatta.",
  },
  "2-piece": {
    title: "2-Piece Collection",
    subtitle: "Minimalist 2-piece shirt and trouser ensembles for everyday refinement.",
  },
};

export const revalidate = 300;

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
  const allProducts = await getProducts();
  // Shop grid only ever shows the first image per product.
  const products = allProducts.map((p) => ({
    ...p,
    images: p.images.slice(0, 1),
  }));
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${meta.title} — AURIVA`,
    url: `${SITE_URL}/collections/${slug}`,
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
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
      {
        "@type": "ListItem",
        position: 3,
        name: meta.title,
        item: `${SITE_URL}/collections/${slug}`,
      },
    ],
  };
  return (
    <>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />
      <ShopCatalog
        initialProducts={products}
        initialCategory={slug}
        title={meta.title}
        subtitle={meta.subtitle}
      />
    </>
  );
}
