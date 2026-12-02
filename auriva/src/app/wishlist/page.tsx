"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
  }, []);

  const saved = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-12 sm:py-16">
      <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720] mb-8">Your Wishlist</h1>
      {saved.length === 0 ? (
        <div className="bg-[#F1E9DC]/50 border border-[#D8C5A5]/50 p-12 text-center">
          <p className="font-serif-luxury text-2xl mb-3">No saved ensembles yet</p>
          <Link href="/shop" className="inline-block px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
