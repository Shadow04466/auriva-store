import React from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, Truck, RefreshCw } from "lucide-react";
import { getCategories, getProducts, getSettings } from "@/lib/db";
import { ProductCard } from "@/components/ProductCard";
import { NewsletterForm } from "@/components/NewsletterForm";
import { StitchLookbookHome } from "@/components/StitchLookbookHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, categories, allProducts] = await Promise.all([
    getSettings(),
    getCategories(),
    getProducts(),
  ]);

  if (settings.store_theme === "stitch-lookbook" || settings.store_theme === "stitch-dark") {
    return <StitchLookbookHome settings={settings} products={allProducts} />;
  }
  const newArrivals = allProducts.filter((p) => p.is_new_arrival).slice(0, 4);
  const newIds = new Set(newArrivals.map((p) => p.id));
  const uniqueBest = allProducts.filter((p) => p.is_best_seller && !newIds.has(p.id));
  const remaining = allProducts.filter((p) => !newIds.has(p.id) && !uniqueBest.some((b) => b.id === p.id));
  const bestSellers = [...uniqueBest, ...remaining].slice(0, 4);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#F1E9DC] overflow-hidden">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 min-h-[78vh]">
          <div className="lg:col-span-6 flex flex-col justify-center px-6 sm:px-10 lg:px-14 py-14 lg:py-20 animate-fade-soft">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#A39482] mb-4">
              Pakistani Edit · 2026
            </p>
            <h1 className="font-serif-luxury text-4xl sm:text-5xl lg:text-6xl text-[#302720] leading-[1.1] mb-6">
              {settings.hero_title}
            </h1>
            <p className="text-sm sm:text-base text-[#302720]/80 leading-relaxed max-w-lg mb-8">
              {settings.hero_subtitle}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/shop"
                className="px-7 py-3.5 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase hover:bg-[#46392f] transition-colors"
              >
                Explore Collection
              </Link>
              <Link
                href="/collections/new-arrivals"
                className="px-7 py-3.5 border border-[#302720] text-[#302720] text-xs tracking-[0.18em] uppercase hover:bg-[#302720] hover:text-[#F8F5EF] transition-colors"
              >
                Shop New Arrivals
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[380px] lg:min-h-full bg-[#EAE0D0]">
            <img
              src="/images/hero-editorial.svg"
              alt="AURIVA Pakistani Women's Editorial"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Subtle Trust Bar */}
      <section className="border-b border-[#D8C5A5]/40 bg-[#F8F5EF] py-5 px-4">
        <div className="max-w-[1600px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-[#302720]/85">
          <div className="flex items-center justify-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#8C9583] shrink-0" strokeWidth={1.5} />
            <span className="tracking-wide">Quality-Checked Fabrics</span>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <Truck className="w-4 h-4 text-[#8C9583] shrink-0" strokeWidth={1.5} />
            <span className="tracking-wide">Nationwide COD Delivery</span>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <RefreshCw className="w-4 h-4 text-[#8C9583] shrink-0" strokeWidth={1.5} />
            <span className="tracking-wide">7-Day Easy Exchange</span>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#8C9583] shrink-0" strokeWidth={1.5} />
            <span className="tracking-wide">Secure Local Checkout</span>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-16 sm:py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Curated Edits</p>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720]">Featured Categories</h2>
          </div>
          <Link href="/shop" className="text-xs tracking-[0.16em] uppercase border-b border-[#302720] pb-1">
            View All
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/collections/${cat.slug}`}
              className="group relative aspect-[3/4] overflow-hidden bg-[#F1E9DC]"
            >
              <img
                src={cat.image_url}
                alt={cat.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#302720]/70 via-transparent to-transparent flex items-end p-4">
                <span className="font-serif-luxury text-lg text-[#F8F5EF] tracking-wide">{cat.name}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-12 sm:py-16">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Season 2026</p>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720]">New Arrivals</h2>
          </div>
          <Link
            href="/collections/new-arrivals"
            className="text-xs tracking-[0.16em] uppercase border-b border-[#302720] pb-1"
          >
            Shop New Arrivals
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Brand Story Section */}
      <section className="bg-[#F1E9DC] my-10">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 aspect-[4/3] lg:aspect-[5/4] overflow-hidden">
            <img
              src="/images/story-editorial.svg"
              alt="AURIVA Pakistani Heritage and Craftsmanship"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="lg:col-span-6 px-6 sm:px-12 lg:px-16 py-14">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482] mb-3">Our Heritage</p>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720] leading-snug mb-5">
              Fashion Rooted in Tradition. Designed for Today.
            </h2>
            <p className="text-sm sm:text-base text-[#302720]/80 leading-relaxed mb-8">
              AURIVA celebrates the timeless beauty of Pakistani fashion. From delicate prints to thoughtfully selected fabrics, every collection is created to bring elegance, comfort, and individuality into your wardrobe.
            </p>
            <Link
              href="/about"
              className="inline-block px-7 py-3 border border-[#302720] text-[#302720] text-xs tracking-[0.18em] uppercase hover:bg-[#302720] hover:text-[#F8F5EF] transition-colors"
            >
              Discover Our Story
            </Link>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-14 sm:py-18">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Most Loved</p>
            <h2 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720]">Best Sellers</h2>
          </div>
          <Link
            href="/collections/best-sellers"
            className="text-xs tracking-[0.16em] uppercase border-b border-[#302720] pb-1"
          >
            View Best Sellers
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} preferBadge="best" />
          ))}
        </div>
      </section>

      {/* Campaign Banner */}
      <section className="relative bg-[#302720] text-[#F8F5EF] py-20 sm:py-28 px-4 text-center overflow-hidden">
        <img
          src="/images/campaign-editorial.svg"
          alt="AURIVA Campaign Banner"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
          loading="lazy"
        />
        <div className="relative z-10 max-w-2xl mx-auto">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#D8C5A5] mb-3">
            Where Tradition Meets Timeless Elegance
          </p>
          <h2 className="font-serif-luxury text-3xl sm:text-5xl mb-7">{settings.campaign_title}</h2>
          <Link
            href="/shop"
            className="inline-block px-8 py-3.5 bg-[#F8F5EF] text-[#302720] text-xs tracking-[0.18em] uppercase hover:bg-[#D8C5A5] transition-colors"
          >
            Shop the Collection
          </Link>
        </div>
      </section>

      {/* Instagram Section */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-16 sm:py-20">
        <div className="text-center mb-10">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">@aurivaofficial</p>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720]">Styled with AURIVA</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {["/images/ig-1.svg", "/images/ig-2.svg", "/images/ig-3.svg", "/images/ig-4.svg"].map((img, i) => (
            <a
              key={img}
              href="https://instagram.com/aurivaofficial"
              target="_blank"
              rel="noopener noreferrer"
              className="group aspect-square overflow-hidden bg-[#F1E9DC]"
            >
              <img
                src={img}
                alt={`Styled with AURIVA ${i + 1}`}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
            </a>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-[#F1E9DC] py-16 sm:py-20 px-4 text-center border-t border-[#D8C5A5]/40">
        <div className="max-w-xl mx-auto">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Private Access</p>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720] mb-3">Join the AURIVA Circle</h2>
          <p className="text-sm text-[#302720]/75 mb-7">
            Be the first to discover new collections, exclusive offers, and timeless fashion inspiration.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
