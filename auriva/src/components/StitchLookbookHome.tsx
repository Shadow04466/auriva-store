"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Product, StoreSettings } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";
import { NewsletterForm } from "@/components/NewsletterForm";

type TabFilter = "All" | "3-Piece" | "2-Piece" | "Festive";

const STITCH_HERO_IMG =
  "https://lh3.googleusercontent.com/aida/ALJJyrBKi65vfmBexSc2H0lCPxhc6n-fzNPgSlOopsIgwPhxsXaWHVYAY7eIdx4n7DNP11jNJ0Qx5vyzDuJH6T-ZsPUzX3p1ghvl1s_lVTXS_aTW4HU7G_BEcFgY3znXzxW5zrwpGgq4licRWXjLuvQC7rXtPBrEDcEi_qE1nMQ1KFhJxV_L5Z8-ExGqGTsxyNNSyiF44GtXIaGngmzWJWsYe2q7bu3EcEyQ2ZD6nbRERjx_CLNF-_inrKZ9";
const STITCH_FESTIVE_IMG =
  "https://lh3.googleusercontent.com/aida/ALJJyrCt1W9Py3SCImnONVlAfLjVM6nkCtdIZFnvKtoPl3sMIWEKVQvdA3ERroIQEgwJ0Y8zldw7AW6b5P4tUND57OjUg_VaGR0ldA4kea1TKqj6Xr648tiUZPnYk0B5IQxaqLjnAPmSFdaeGE8eGz7xb9JUBJfFbWn91ML9xEy-d_gU_Fr-UeWN2pcC6w8bvWJjgKXWR2uCnInoRrgMBqvTNyLdKaCqDi1S2GbC8B1dav18dD0qXzaaj4YbZ8zY9A";
const STITCH_LAWN_IMG =
  "https://lh3.googleusercontent.com/aida/ALJJyrCnJQwsxLvGYUkYZnWm4crZlPdCVphjB8VPHt4an0TXqKMpPfBLvQ0tK2eoyIOysLybGY3xWQ5WdLP3vw2a_5M_9TP05ENInU7drSbEeDVRS9ztjWdZThQvTq97Pv32vwLyigZiqbbK6rAMX1aWnszpbLN-LKMz2pJ9tRbP-FcBmDFu950G0s4WwVBmUUWVi1m0L3oRVlbXMjjZLf0ZGHMlQaHfpRdPE8wyk9dRWenJW4xxz48YV4ts";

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
    <div className="bg-[#FDF9F2] text-[#1C1C18]">
      {/* Full-Bleed Lookbook Hero */}
      <section className="relative w-full h-[540px] lg:h-[640px] overflow-hidden border-b border-[#D0C4BD] bg-[#2C2520]">
        <img
          src={STITCH_HERO_IMG}
          onError={(e) => {
            e.currentTarget.src = "/images/hero-editorial.svg";
          }}
          alt="AURIVA Pakistani Unstitched Edit 2026"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#16100C] via-[#16100C]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-16 flex flex-col items-center text-center gap-4">
          <span className="text-[11px] font-bold tracking-[1.4px] uppercase text-white">
            Pakistani Unstitched &amp; Festive · 2026
          </span>
          <h1 className="font-serif-luxury text-[32px] leading-[38px] lg:text-[56px] lg:leading-[62px] tracking-[-0.5px] text-white max-w-3xl">
            {settings.hero_title || "Woven for Quiet Luxury."}
          </h1>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center px-8 py-4 bg-[#2C2520] text-[#F5F1EA] hover:bg-[#16100C] border border-white/30 rounded-none transition-colors uppercase text-[13px] font-bold tracking-[1.2px] mt-1"
          >
            Explore Season 2026
          </Link>
        </div>
      </section>

      {/* 2-Up Editorial Duo */}
      <section id="featured-duo" className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <article className="bg-[#F7F3EC] border border-[#D0C4BD] flex flex-col">
            <Link href="/collections/premium" className="aspect-[4/3] overflow-hidden border-b border-[#D0C4BD] block">
              <img
                src={STITCH_FESTIVE_IMG}
                onError={(e) => {
                  e.currentTarget.src = "/images/cat-premium.svg";
                }}
                alt="Festive Chiffon Edit"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </Link>
            <div className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[1.4px] uppercase text-[#6C5C48]">
                  Occasionwear
                </p>
                <h2 className="font-serif-luxury text-[28px] leading-[34px] text-[#1C1C18] mt-1">
                  Festive Chiffon Edit
                </h2>
              </div>
              <Link
                href="/collections/premium"
                className="text-[13px] font-bold tracking-[1.2px] uppercase text-[#1C1C18] border-b border-[#16100C] pb-1 whitespace-nowrap hover:text-[#6C5C48]"
              >
                Shop Edit
              </Link>
            </div>
          </article>

          <article className="bg-[#F7F3EC] border border-[#D0C4BD] flex flex-col">
            <Link href="/collections/lawn" className="aspect-[4/3] overflow-hidden border-b border-[#D0C4BD] block">
              <img
                src={STITCH_LAWN_IMG}
                onError={(e) => {
                  e.currentTarget.src = "/images/cat-lawn.svg";
                }}
                alt="Swiss Lawn & Cambric"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </Link>
            <div className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[1.4px] uppercase text-[#6C5C48]">
                  Everyday Craft
                </p>
                <h2 className="font-serif-luxury text-[28px] leading-[34px] text-[#1C1C18] mt-1">
                  Swiss Lawn &amp; Cambric
                </h2>
              </div>
              <Link
                href="/collections/lawn"
                className="text-[13px] font-bold tracking-[1.2px] uppercase text-[#1C1C18] border-b border-[#16100C] pb-1 whitespace-nowrap hover:text-[#6C5C48]"
              >
                Shop Edit
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* 3-Column Curated Grid */}
      <section id="lookbook-grid" className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 pb-10 lg:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8 border-b border-[#D0C4BD] pb-4">
          <div>
            <p className="text-[11px] font-bold tracking-[1.4px] uppercase text-[#6C5C48]">
              Curated Selection
            </p>
            <h2 className="font-serif-luxury text-[26px] lg:text-[36px] lg:leading-[44px] text-[#1C1C18] mt-1">
              New Arrivals 2026
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {(["All", "3-Piece", "2-Piece", "Festive"] as TabFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`text-[13px] font-bold tracking-[1.2px] uppercase pb-1 transition-colors ${
                  activeTab === tab
                    ? "text-[#1C1C18] border-b-2 border-[#16100C]"
                    : "text-[#4D4540] hover:text-[#1C1C18]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {filteredProducts.map((p) => {
            const price = p.discount_price_pkr ?? p.price_pkr;
            return (
              <article
                key={p.id}
                className="bg-white border border-[#D0C4BD] flex flex-col h-full group"
              >
                <Link
                  href={`/products/${p.slug}`}
                  className="aspect-[3/4] bg-[#F7F3EC] relative overflow-hidden block"
                >
                  <img
                    src={p.images[0] || "/images/prod-mahoor-1.svg"}
                    alt={p.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                  />
                  {p.stock <= 0 && (
                    <span className="absolute top-3 left-3 bg-[#2C2520] text-[#F5F1EA] text-[10px] uppercase tracking-widest px-2.5 py-1">
                      Sold Out
                    </span>
                  )}
                </Link>
                <div className="p-4 flex flex-col gap-1 flex-1">
                  <p className="text-[11px] font-bold tracking-[1.4px] uppercase text-[#6C5C48]">
                    {p.suit_type} · {p.color || p.season}
                  </p>
                  <Link href={`/products/${p.slug}`}>
                    <h3 className="font-serif-luxury text-[22px] leading-[28px] text-[#1C1C18] hover:underline">
                      {p.name}
                    </h3>
                  </Link>
                  <div className="mt-auto pt-2 flex items-baseline gap-2">
                    <p className="text-[16px] font-bold text-[#1C1C18] tabular-nums">
                      PKR {price.toLocaleString()}
                    </p>
                    {p.discount_price_pkr && (
                      <p className="text-xs text-[#6C5C48] line-through tabular-nums">
                        PKR {p.price_pkr.toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                <footer className="px-4 pb-4">
                  <button
                    type="button"
                    disabled={p.stock <= 0}
                    onClick={() => handleQuickAdd(p)}
                    className="w-full py-2 border border-[#16100C] text-[#1C1C18] hover:bg-[#2C2520] hover:text-[#F5F1EA] text-[13px] font-bold tracking-[1.2px] uppercase transition-colors disabled:opacity-40"
                  >
                    {p.stock <= 0 ? "Out of Stock" : "Quick Add"}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/shop"
            className="inline-block px-8 py-3.5 border border-[#16100C] text-[#1C1C18] hover:bg-[#2C2520] hover:text-[#F5F1EA] text-[13px] font-bold tracking-[1.2px] uppercase transition-colors"
          >
            View All Collection
          </Link>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-[#F1EDE6] border-t border-[#D0C4BD] py-14 px-4 sm:px-6 lg:px-12">
        <div className="max-w-xl mx-auto text-center">
          <p className="text-[11px] font-bold tracking-[1.4px] uppercase text-[#6C5C48] mb-2">
            The AURIVA Circle
          </p>
          <h2 className="font-serif-luxury text-3xl text-[#1C1C18] mb-3">
            Early Access to New Drops
          </h2>
          <p className="text-sm text-[#4D4540] mb-6">
            Receive private invitations to seasonal unstitched launches and festive edits across Pakistan.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
