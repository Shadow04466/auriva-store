import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts, getReviewsByProduct, getSettings } from "@/lib/db";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ProductCard } from "@/components/ProductCard";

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

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.product_code,
    description: product.description,
    brand: { "@type": "Brand", name: "AURIVA" },
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: product.discount_price_pkr ?? product.price_pkr,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />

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
