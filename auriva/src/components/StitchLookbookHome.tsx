"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Product, StoreSettings } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";
import { NewsletterForm } from "@/components/NewsletterForm";

type TabFilter = "All" | "3-Piece" | "2-Piece" | "Festive";

export function StitchLookbookHome({
  settings,
  products,
}: {
  settings: StoreSettings;
  products: Product[];
}) {
  const { addToCart } = useStore();
  const [activeTab, setActiveTab] = useState<TabFilter>("All");

  const filteredProducts = useMemo(() => {
    let list = products;
    if (activeTab === "3-Piece") {
      list = products.filter((p) => p.suit_type === "3-Piece");
    } else if (activeTab === "2-Piece") {
      list = products.filter((p) => p.suit_type === "2-Piece");
    } else if (activeTab === "Festive") {
      list = products.filter(
        (p) =>
          p.category_slug === "premium" ||
          p.collection_tag.toLowerCase().includes("festive") ||
          p.season.toLowerCase().includes("festive")
      );
    }
    return list.slice(0, 6);
  }, [products, activeTab]);

  const handleQuickAdd = (p: Product) => {
    const price = p.discount_price_pkr ?? p.price_pkr;
    addToCart(
      {
        product_id: p.id,
        slug: p.slug,
        product_code: p.product_code,
        name: p.name,
        price_pkr: price,
        image: p.images[0] || "/images/prod-mahoor-1.svg",
        suit_type: p.suit_type,
        maxStock: p.stock,
      },
      1
    );
  };

  return (
    <div className="bg-[#F8F5EF] text-[#302720]">
      {/* Full-Bleed Lookbook Hero */}
      <section className="relative w-full h-[540px] lg:h-[640px] overflow-hidden border-b border-[#D8C5A5] bg-[#302720]">
        <img
          src="/images/hero-editorial.svg"
          alt="AURIVA Pakistani Unstitched Edit 2026"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#302720] via-[#302720]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-10 lg:py-16 flex flex-col items-center text-center gap-4">
          <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#F8F5EF]">
            Pakistani Unstitched &amp; Festive · 2026
          </span>
          <h1 className="font-serif-luxury text-4xl sm:text-5xl lg:text-[56px] lg:leading-[62px] text-[#F8F5EF] max-w-3xl">
            {settings.hero_title || "Woven for Quiet Luxury."}
          </h1>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center px-8 py-4 bg-[#302720] text-[#F8F5EF] hover:bg-[#46392f] border border-[#F8F5EF]/30 transition-colors uppercase text-[13px] font-bold tracking-[0.14em] mt-1"
          >
            Explore Season 2026
          </Link>
        </div>
      </section>

      {/* 2-Up Editorial Duo */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <article className="bg-[#F1E9DC] border border-[#D8C5A5] flex flex-col">
            <Link href="/collections/premium" className="aspect-[4/3] overflow-hidden border-b border-[#D8C5A5] block">
              <img
                src="/images/cat-premium.svg"
                alt="Festive Chiffon Edit"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </Link>
            <div className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#A39482]">
                  Occasionwear
                </p>
                <h2 className="font-serif-luxury text-2xl sm:text-[28px] text-[#302720] mt-1">
                  Festive Chiffon Edit
                </h2>
              </div>
              <Link
                href="/collections/premium"
                className="text-[13px] font-bold tracking-[0.12em] uppercase text-[#302720] border-b border-[#302720] pb-1 whitespace-nowrap hover:text-[#A39482]"
              >
                Shop Edit
              </Link>
            </div>
          </article>

          <article className="bg-[#F1E9DC] border border-[#D8C5A5] flex flex-col">
            <Link href="/collections/lawn" className="aspect-[4/3] overflow-hidden border-b border-[#D8C5A5] block">
              <img
                src="/images/cat-lawn.svg"
                alt="Swiss Lawn & Cambric"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </Link>
            <div className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#A39482]">
                  Everyday Craft
                </p>
                <h2 className="font-serif-luxury text-2xl sm:text-[28px] text-[#302720] mt-1">
                  Swiss Lawn &amp; Cambric
                </h2>
              </div>
              <Link
                href="/collections/lawn"
                className="text-[13px] font-bold tracking-[0.12em] uppercase text-[#302720] border-b border-[#302720] pb-1 whitespace-nowrap hover:text-[#A39482]"
              >
                Shop Edit
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* 3-Column Curated Grid */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 pb-12 lg:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8 border-b border-[#D8C5A5] pb-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#A39482]">
              Curated Selection
            </p>
            <h2 className="font-serif-luxury text-3xl lg:text-4xl text-[#302720] mt-1">
              New Arrivals 2026
            </h2>
          </div>

          <div className="flex items-center gap-5">
            {(["All", "3-Piece", "2-Piece", "Festive"] as TabFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`text-[13px] font-bold tracking-[0.12em] uppercase pb-1 transition-colors ${
                  activeTab === tab
                    ? "text-[#302720] border-b-2 border-[#302720]"
                    : "text-[#A39482] hover:text-[#302720]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 items-stretch">
          {filteredProducts.map((p) => {
            const price = p.discount_price_pkr ?? p.price_pkr;
            return (
              <article
                key={p.id}
                className="bg-[#F8F5EF] border border-[#D8C5A5] flex flex-col h-full group"
              >
                <Link
                  href={`/products/${p.slug}`}
                  className="aspect-[3/4] bg-[#F1E9DC] relative overflow-hidden block"
                >
                  <img
                    src={p.images[0] || "/images/prod-mahoor-1.svg"}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  {p.stock <= 0 && (
                    <span className="absolute top-3 left-3 bg-[#302720] text-[#F8F5EF] text-[10px] uppercase tracking-widest px-2.5 py-1">
                      Sold Out
                    </span>
                  )}
                </Link>
                <div className="p-4 flex flex-col gap-1 flex-1">
                  <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#A39482]">
                    {p.suit_type} · {p.color || p.season}
                  </p>
                  <Link href={`/products/${p.slug}`}>
                    <h3 className="font-serif-luxury text-[22px] leading-snug text-[#302720] hover:underline">
                      {p.name}
                    </h3>
                  </Link>
                  <div className="mt-auto pt-2 flex items-baseline gap-2">
                    <p className="text-base font-bold text-[#302720] tabular-nums">
                      PKR {price.toLocaleString()}
                    </p>
                    {p.discount_price_pkr && (
                      <p className="text-xs text-[#A39482] line-through tabular-nums">
                        PKR {p.price_pkr.toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <button
                    type="button"
                    disabled={p.stock <= 0}
                    onClick={() => handleQuickAdd(p)}
                    className="w-full py-2.5 border border-[#302720] text-[#302720] hover:bg-[#302720] hover:text-[#F8F5EF] text-[13px] font-bold tracking-[0.12em] uppercase transition-colors disabled:opacity-40"
                  >
                    {p.stock <= 0 ? "Out of Stock" : "Quick Add"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/shop"
            className="inline-block px-8 py-3.5 border border-[#302720] text-[#302720] hover:bg-[#302720] hover:text-[#F8F5EF] text-xs font-bold tracking-[0.16em] uppercase transition-colors"
          >
            View All Collection
          </Link>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-[#F1E9DC] border-t border-[#D8C5A5] py-14 px-4 sm:px-5 lg:px-6">
        <div className="max-w-xl mx-auto text-center">
          <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#A39482] mb-2">
            The AURIVA Circle
          </p>
          <h2 className="font-serif-luxury text-3xl text-[#302720] mb-3">
            Early Access to New Drops
          </h2>
          <p className="text-sm text-[#302720]/75 mb-6">
            Receive private invitations to seasonal unstitched launches and festive edits across Pakistan.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
