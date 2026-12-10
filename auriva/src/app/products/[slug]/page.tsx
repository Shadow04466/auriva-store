import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts, getReviewsByProduct, getSettings } from "@/lib/db";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ProductCard } from "@/components/ProductCard";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: `${product.name} (${product.suit_type})`,
    description: `${product.description} Fabric: ${product.shirt_fabric}. Price: PKR ${(
      product.discount_price_pkr ?? product.price_pkr
    ).toLocaleString()}.`,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [reviews, settings, allProducts] = await Promise.all([
    getReviewsByProduct(product.id),
    getSettings(),
    getProducts(),
  ]);
  const related = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4)
    // Related cards only show the first image.
    .map((p) => ({ ...p, images: p.images.slice(0, 1) }));

  const price = product.discount_price_pkr ?? product.price_pkr;
  const imageUrl = product.images[0] ? `${SITE_URL}${product.images[0]}` : undefined;
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: `${SITE_URL}/products/${product.slug}`,
    ...(imageUrl ? { image: imageUrl } : {}),
    sku: product.product_code,
    description: product.description,
    category: product.category_slug,
    material: product.shirt_fabric,
    brand: { "@type": "Brand", name: "AURIVA" },
    itemCondition: "https://schema.org/NewCondition",
    ...(avgRating !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating.toFixed(1),
            reviewCount: reviews.length,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: "PKR",
      price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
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
        name: product.name,
        item: `${SITE_URL}/products/${product.slug}`,
      },
    ],
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-10 sm:py-14">
      <JsonLd data={productSchema} />
      <JsonLd data={breadcrumbSchema} />

      <nav className="text-xs text-[#A39482] tracking-wider uppercase mb-8 flex items-center gap-2">
        <Link href="/" className="hover:text-[#302720]">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#302720]">Shop</Link>
        <span>/</span>
        <span className="text-[#302720]">{product.name}</span>
      </nav>

      <ProductDetailClient product={product} reviews={reviews} settings={settings} />

      <section className="mt-20 pt-14 border-t border-[#D8C5A5]/50">
        <h2 className="font-serif-luxury text-3xl text-[#302720] mb-8">You May Also Love</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-7">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
