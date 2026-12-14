"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus, ShoppingBag, ZoomIn } from "lucide-react";
import type { Product, Review, StoreSettings } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { trackEvent } from "@/lib/track";
import { trackMetaViewContent } from "@/lib/meta-pixel";
import { trackGaViewItem } from "@/lib/ga";
import { SmartImage } from "./SmartImage";

export function ProductDetailClient({
  product,
  reviews,
  settings,
}: {
  product: Product;
  reviews: Review[];
  settings: StoreSettings;
}) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const router = useRouter();
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [qty, setQty] = useState(1);

  const isWishlisted = wishlist.includes(product.id);
  const displayPrice = product.discount_price_pkr ?? product.price_pkr;

  useEffect(() => {
    // Meta first: internal analytics must never block the pixel event.
    trackMetaViewContent({
      id: product.id,
      product_code: product.product_code,
      name: product.name,
      pricePkr: displayPrice,
    });
    trackGaViewItem({
      id: product.id,
      product_code: product.product_code,
      name: product.name,
      pricePkr: displayPrice,
    });
    trackEvent({
      eventType: "product_view",
      productSlug: product.slug,
      productName: product.name,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  const handleAdd = () => {
    addToCart(
      {
        product_id: product.id,
        slug: product.slug,
        product_code: product.product_code,
        name: product.name,
        price_pkr: displayPrice,
        image: product.images[0] || "/images/prod-mahoor-1.svg",
        suit_type: product.suit_type,
      },
      qty
    );
  };

  const handleBuyNow = () => {
    handleAdd();
    router.push("/checkout");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
      {/* Left: Gallery */}
      <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
        <div className="flex sm:flex-col gap-3 overflow-x-auto">
          {product.images.map((img, idx) => (
            <button
              key={img + idx}
              type="button"
              onClick={() => setSelectedImage(idx)}
              className={`w-20 h-24 shrink-0 border overflow-hidden bg-[#F1E9DC] ${
                selectedImage === idx ? "border-[#302720]" : "border-[#D8C5A5]/50 opacity-70 hover:opacity-100"
              }`}
            >
              <SmartImage
                src={img}
                alt={`${product.name} view ${idx + 1}`}
                width={160}
                height={192}
                className="w-full h-full object-cover object-top"
              />
            </button>
          ))}
        </div>

        <div
          className="relative flex-1 aspect-[3/4] bg-[#F7F3EC] border border-[#D0C4BD] overflow-hidden cursor-zoom-in"
          onClick={() => setZoomed((z) => !z)}
        >
          <SmartImage
            src={product.images[selectedImage] || product.images[0]}
            alt={product.name}
            width={900}
            height={1200}
            priority
            sizes="(max-width: 1024px) 100vw, 58vw"
            className={`w-full h-full object-contain transition-transform duration-500 ${
              zoomed ? "scale-150" : "scale-100 hover:scale-105"
            }`}
          />
          <span className="absolute bottom-3 right-3 bg-[#F8F5EF]/90 px-2.5 py-1 text-[10px] tracking-[0.14em] uppercase flex items-center gap-1 text-[#302720]">
            <ZoomIn className="w-3.5 h-3.5" />
            {zoomed ? "Reset" : "Zoom"}
          </span>
        </div>
      </div>

      {/* Right: Product Info */}
      <div className="lg:col-span-5">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">
          {product.collection_tag} · {product.product_code}
        </p>
        <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720] mb-3">{product.name}</h1>

        <div className="flex items-baseline gap-3 mb-4">
          <span className="text-xl font-semibold text-[#302720]">PKR {displayPrice.toLocaleString()}</span>
          {product.discount_price_pkr && (
            <span className="text-sm text-[#A39482] line-through">PKR {product.price_pkr.toLocaleString()}</span>
          )}
        </div>

        <p className="text-xs tracking-[0.14em] uppercase mb-5 text-[#8C9583]">
          {product.stock > 0 ? "In Stock — Ready for Quality Check & Dispatch" : "Currently Out of Stock"}
        </p>

        <p className="text-sm text-[#302720]/85 leading-relaxed mb-6">{product.description}</p>

        <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs border-y border-[#D8C5A5]/50 py-4 mb-6">
          <div><span className="text-[#A39482] uppercase tracking-wider">Suit Type:</span> {product.suit_type}</div>
          <div><span className="text-[#A39482] uppercase tracking-wider">Season:</span> {product.season}</div>
          <div><span className="text-[#A39482] uppercase tracking-wider">Color:</span> {product.color}</div>
          <div><span className="text-[#A39482] uppercase tracking-wider">Shirt:</span> {product.shirt_fabric}</div>
        </div>

        {/* Quantity & Actions */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center border border-[#D8C5A5] bg-[#F8F5EF]">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="p-3 hover:bg-[#F1E9DC]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-4 text-sm font-medium">{qty}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => q + 1)}
              className="p-3 hover:bg-[#F1E9DC]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={handleAdd}
            className="flex-1 bg-[#302720] text-[#F8F5EF] py-3.5 px-6 text-xs tracking-[0.18em] uppercase flex items-center justify-center gap-2 hover:bg-[#493b31] transition-colors disabled:opacity-50"
          >
            <ShoppingBag className="w-4 h-4" />
            Add to Cart
          </button>

          <button
            type="button"
            aria-label="Save to wishlist"
            onClick={() => {
              toggleWishlist(product.id, {
                product_code: product.product_code,
                name: product.name,
                pricePkr: displayPrice,
              });
              if (!isWishlisted) {
                trackEvent({
                  eventType: "wishlist",
                  productSlug: product.slug,
                  productName: product.name,
                });
              }
            }}
            className="p-3.5 border border-[#D8C5A5] hover:border-[#302720] transition-colors"
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? "fill-current text-[#8C9583]" : ""}`} />
          </button>
        </div>

        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={handleBuyNow}
          className="w-full border border-[#302720] text-[#302720] py-3 text-xs tracking-[0.18em] uppercase hover:bg-[#302720] hover:text-[#F8F5EF] transition-colors mb-8 disabled:opacity-50"
        >
          Buy Now (Cash on Delivery)
        </button>

        {/* Expandable Details */}
        <div className="divide-y divide-[#D8C5A5]/50 border-t border-b border-[#D8C5A5]/50 text-sm">
          <details open className="py-3.5 group">
            <summary className="cursor-pointer font-medium tracking-wide flex justify-between items-center">
              Product Details
              <span className="text-xs text-[#A39482]">+</span>
            </summary>
            <p className="mt-2.5 text-xs text-[#302720]/80 leading-relaxed">
              Code: {product.product_code} · {product.suit_type} · {(product.print_details || "Curated seasonal finish").trim().replace(/\.+$/, "")}.
              {product.embroidery_details ? ` Embroidery: ${product.embroidery_details.trim().replace(/\.+$/, "")}.` : ""}
            </p>
          </details>

          <details className="py-3.5">
            <summary className="cursor-pointer font-medium tracking-wide flex justify-between items-center">
              Fabric &amp; Components
              <span className="text-xs text-[#A39482]">+</span>
            </summary>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#302720]/80">
              <li><strong>Shirt:</strong> {product.shirt_fabric} {product.shirt_dimensions ? `(${product.shirt_dimensions})` : ""}</li>
              <li><strong>Trouser:</strong> {product.trouser_fabric}</li>
              <li><strong>Dupatta:</strong> {product.dupatta_fabric || "Not included"}</li>
            </ul>
          </details>

          <details className="py-3.5">
            <summary className="cursor-pointer font-medium tracking-wide flex justify-between items-center">
              Delivery Information
              <span className="text-xs text-[#A39482]">+</span>
            </summary>
            <p className="mt-2.5 text-xs text-[#302720]/80 leading-relaxed">{settings.shipping_policy_text}</p>
          </details>

          <details className="py-3.5">
            <summary className="cursor-pointer font-medium tracking-wide flex justify-between items-center">
              Return &amp; Exchange Policy
              <span className="text-xs text-[#A39482]">+</span>
            </summary>
            <p className="mt-2.5 text-xs text-[#302720]/80 leading-relaxed">{settings.return_policy_text}</p>
          </details>
        </div>

        {/* Customer Reviews (only shown when real reviews exist) */}
        {reviews.length > 0 && (
          <div className="mt-8 pt-6 border-t border-[#D8C5A5]/50">
            <h2 className="font-serif-luxury text-xl mb-4">Customer Reviews</h2>
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-[#F1E9DC]/50 p-4 border border-[#D8C5A5]/40 text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold">{rev.author_name} ({rev.city})</span>
                    <span>{"★".repeat(rev.rating)}</span>
                  </div>
                  <p className="text-[#302720]/80">{rev.comment}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
