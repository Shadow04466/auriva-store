"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { trackGaSearch, trackGaViewItemList } from "@/lib/ga";

export function ShopCatalog({
  initialProducts,
  initialCategory = "all",
  initialSearch = "",
  title = "All Collections",
  subtitle = "Thoughtfully curated Pakistani 2-piece and 3-piece ensembles.",
}: {
  initialProducts: Product[];
  initialCategory?: string;
  initialSearch?: string;
  title?: string;
  subtitle?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [suitType, setSuitType] = useState("all");
  const [maxPrice, setMaxPrice] = useState(10000);
  const [sort, setSort] = useState("newest");

  // GA4 view_item_list once per listing page view (shop / collection).
  const viewItemListFired = useRef(false);
  useEffect(() => {
    if (viewItemListFired.current) return;
    viewItemListFired.current = true;
    trackGaViewItemList(
      title,
      initialProducts.map((p) => ({
        id: p.id,
        product_code: p.product_code,
        name: p.name,
        pricePkr: p.discount_price_pkr ?? p.price_pkr,
      }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // GA4 search for terms typed into the in-page filter, debounced.
  // Terms arriving via ?search= are already captured by Enhanced
  // measurement site search, so skip the initial value to avoid doubles.
  const searchTouched = useRef(false);
  useEffect(() => {
    if (!searchTouched.current) {
      searchTouched.current = true;
      return;
    }
    const term = search.trim();
    if (!term) return;
    const timer = setTimeout(() => trackGaSearch(term), 800);
    return () => clearTimeout(timer);
  }, [search]);

  const filtered = useMemo(() => {
    let list = [...initialProducts];
    if (category !== "all") {
      if (category === "new-arrivals") list = list.filter((p) => p.is_new_arrival);
      else if (category === "best-sellers") list = list.filter((p) => p.is_best_seller);
      else if (category === "sale") list = list.filter((p) => p.discount_price_pkr !== null && p.discount_price_pkr < p.price_pkr);
      else if (category === "2-piece") list = list.filter((p) => p.suit_type === "2-Piece");
      else if (category === "3-piece") list = list.filter((p) => p.suit_type === "3-Piece");
      else list = list.filter((p) => p.category_slug === category);
    }
    if (suitType !== "all") {
      list = list.filter((p) => p.suit_type === suitType);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.product_code.toLowerCase().includes(q) ||
          p.shirt_fabric.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q)
      );
    }
    list = list.filter((p) => (p.discount_price_pkr ?? p.price_pkr) <= maxPrice);
    if (sort === "price-asc") {
      list.sort((a, b) => (a.discount_price_pkr ?? a.price_pkr) - (b.discount_price_pkr ?? b.price_pkr));
    } else if (sort === "price-desc") {
      list.sort((a, b) => (b.discount_price_pkr ?? b.price_pkr) - (a.discount_price_pkr ?? a.price_pkr));
    }
    return list;
  }, [initialProducts, category, suitType, search, maxPrice, sort]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-12 sm:py-16">
      <div className="border-b border-[#D8C5A5]/50 pb-8 mb-8">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">AURIVA Edit</p>
        <h1 className="font-serif-luxury text-3xl sm:text-5xl text-[#302720] mb-3">{title}</h1>
        <p className="text-sm text-[#302720]/75 max-w-2xl">{subtitle}</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-10 bg-[#F1E9DC]/60 p-4 border border-[#D8C5A5]/40">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search suit, fabric, code..."
          className="bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2 text-xs text-[#302720] focus:outline-none focus:border-[#302720]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2 text-xs text-[#302720]"
        >
          <option value="all">All Collections</option>
          <option value="new-arrivals">New Arrivals</option>
          <option value="best-sellers">Best Sellers</option>
          <option value="sale">On Sale</option>
          <option value="lawn">Lawn Collection</option>
          <option value="premium">Premium Collection</option>
          <option value="3-piece">3-Piece Collection</option>
          <option value="2-piece">2-Piece Collection</option>
        </select>
        <select
          value={suitType}
          onChange={(e) => setSuitType(e.target.value)}
          className="bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2 text-xs text-[#302720]"
        >
          <option value="all">All Suit Types</option>
          <option value="3-Piece">3-Piece Luxury</option>
          <option value="2-Piece">2-Piece Luxury</option>
        </select>
        <div className="flex items-center gap-2 bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2 text-xs">
          <span className="text-[#A39482] whitespace-nowrap">Max PKR {maxPrice.toLocaleString()}</span>
          <input
            type="range"
            min={2000}
            max={10000}
            step={500}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full accent-[#302720]"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2 text-xs text-[#302720]"
        >
          <option value="newest">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 border border-[#D8C5A5]/40 bg-[#F1E9DC]/30">
          <p className="font-serif-luxury text-2xl text-[#302720] mb-2">No matching ensembles found</p>
          <p className="text-xs text-[#A39482]">Try adjusting your filters or search keyword.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} preferBadge={category === "best-sellers" ? "best" : "new"} listName={title} />
          ))}
        </div>
      )}
    </div>
  );
}
