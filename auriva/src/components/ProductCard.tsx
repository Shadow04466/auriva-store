"use client";

import React from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { SmartImage } from "./SmartImage";
import { trackGaSelectItem } from "@/lib/ga";

export function ProductCard({
  product,
  preferBadge = "new",
  listName,
}: {
  product: Product;
  preferBadge?: "best" | "new";
  listName?: string;
}) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const displayPrice = product.discount_price_pkr ?? product.price_pkr;

  const handleSelect = () =>
    trackGaSelectItem(
      {
        id: product.id,
        product_code: product.product_code,
        name: product.name,
        pricePkr: displayPrice,
      },
      listName
    );

  const badge =
    preferBadge === "best"
      ? product.is_best_seller
        ? "Best Seller"
        : product.is_new_arrival
        ? "New Arrival"
        : null
      : product.is_new_arrival
      ? "New Arrival"
      : product.is_best_seller
      ? "Best Seller"
      : null;

  return (
    <div className="group flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#F1E9DC] mb-3.5">
        <Link href={`/products/${product.slug}`} onClick={handleSelect} className="block w-full h-full">
          <SmartImage
            src={product.images[0] || "/images/prod-mahoor-1.svg"}
            alt={`${product.name} - ${product.suit_type} Pakistani suit`}
            width={600}
            height={800}
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        {product.stock <= 0 ? (
          <span className="absolute top-3 left-3 bg-[#16100C] text-white px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] uppercase">
            Sold
          </span>
        ) : product.discount_price_pkr !== null && product.discount_price_pkr < product.price_pkr ? (
          <span className="absolute top-3 left-3 bg-[#182A1D] text-white px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] uppercase">
            Sale
          </span>
        ) : badge ? (
          <span className="absolute top-3 left-3 bg-[#F8F5EF]/95 text-[#302720] px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase">
            {badge}
          </span>
        ) : null}

        <button
          type="button"
          aria-label="Toggle Wishlist"
          onClick={() =>
            toggleWishlist(product.id, {
              product_code: product.product_code,
              name: product.name,
              pricePkr: displayPrice,
            })
          }
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#F8F5EF]/90 flex items-center justify-center text-[#302720] hover:bg-[#302720] hover:text-[#F8F5EF] transition-colors"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current text-[#8C9583]" : ""}`} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={() =>
            addToCart({
              product_id: product.id,
              slug: product.slug,
              product_code: product.product_code,
              name: product.name,
              price_pkr: displayPrice,
              image: product.images[0] || "/images/prod-mahoor-1.svg",
              suit_type: product.suit_type,
              maxStock: product.stock,
            })
          }
          className="absolute bottom-3 left-3 right-3 bg-[#302720]/95 text-[#F8F5EF] py-2.5 text-[11px] tracking-[0.16em] uppercase flex items-center justify-center gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity disabled:opacity-50"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          {product.stock > 0 ? "Quick Add" : "Out of Stock"}
        </button>
      </div>

      <div className="flex-1 flex flex-col">
        <p className="text-[10px] tracking-[0.16em] uppercase text-[#A39482] mb-1">
          {product.suit_type} · {product.color}
        </p>
        <Link
          href={`/products/${product.slug}`}
          onClick={handleSelect}
          className="font-serif-luxury text-lg text-[#302720] hover:text-[#A39482] transition-colors leading-snug"
        >
          {product.name}
        </Link>
        <div className="mt-1.5 flex items-center gap-2.5 text-sm">
          <span className="font-medium text-[#302720]">PKR {displayPrice.toLocaleString()}</span>
          {product.discount_price_pkr && (
            <span className="text-xs text-[#A39482] line-through">
              PKR {product.price_pkr.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
