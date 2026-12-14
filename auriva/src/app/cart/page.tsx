"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { trackGaViewCart } from "@/lib/ga";

export default function CartPage() {
  const { cart, updateQty, removeFromCart, cartSubtotal } = useStore();
  const [coupon, setCoupon] = useState("");
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);
  const [defaultShipping, setDefaultShipping] = useState(250);
  const [freeThreshold, setFreeThreshold] = useState(6000);
  const viewCartFired = useRef(false);

  // GA4 view_cart once, when the bag first shows items (cart hydrates
  // from localStorage after mount).
  useEffect(() => {
    if (viewCartFired.current || cart.length === 0) return;
    viewCartFired.current = true;
    trackGaViewCart(cart);
  }, [cart]);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setDefaultShipping(Number(d.settings.default_shipping_pkr ?? 250));
          setFreeThreshold(Number(d.settings.free_shipping_threshold_pkr ?? 6000));
        }
      })
      .catch(() => {});
  }, []);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: coupon,
        items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
      }),
    });
    const data = await res.json();
    setCouponMsg(data.message);
    setDiscount(data.valid ? data.discountPkr : 0);
  };

  const estimatedShipping = cartSubtotal >= freeThreshold || cartSubtotal === 0 ? 0 : defaultShipping;
  const total = Math.max(0, cartSubtotal - discount + estimatedShipping);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-12 sm:py-16">
      <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720] mb-8">Your Shopping Bag</h1>

      {cart.length === 0 ? (
        <div className="bg-[#F1E9DC]/50 border border-[#D8C5A5]/50 p-12 text-center">
          <p className="font-serif-luxury text-2xl mb-3">Your bag is currently empty</p>
          <p className="text-xs text-[#A39482] mb-6">Explore our 2-piece and 3-piece collections.</p>
          <Link
            href="/shop"
            className="inline-block px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 divide-y divide-[#D8C5A5]/50 border-t border-b border-[#D8C5A5]/50">
            {cart.map((item) => (
              <div key={item.product_id} className="py-5 flex gap-4 sm:gap-6 items-center">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-26 object-cover bg-[#F1E9DC] shrink-0"
                />
                <div className="flex-1">
                  <p className="text-[10px] tracking-[0.16em] uppercase text-[#A39482]">{item.product_code}</p>
                  <Link href={`/products/${item.slug}`} className="font-serif-luxury text-lg text-[#302720] hover:underline">
                    {item.name}
                  </Link>
                  <p className="text-xs text-[#302720]/75 mt-0.5">PKR {item.price_pkr.toLocaleString()}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex items-center border border-[#D8C5A5]">
                      <button
                        type="button"
                        onClick={() => updateQty(item.product_id, item.quantity - 1)}
                        className="p-1.5 hover:bg-[#F1E9DC]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.product_id, item.quantity + 1)}
                        className="p-1.5 hover:bg-[#F1E9DC]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id)}
                      className="text-xs text-[#A39482] hover:text-[#302720] flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
                <div className="text-sm font-semibold text-[#302720]">
                  PKR {(item.price_pkr * item.quantity).toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-[#F1E9DC]/70 p-6 border border-[#D8C5A5]/50 h-fit">
            <h2 className="font-serif-luxury text-2xl mb-5">Order Summary</h2>
            <form onSubmit={applyCoupon} className="flex gap-2 mb-4">
              <input
                type="text"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="Coupon code (e.g. AURIVA10)"
                className="flex-1 bg-[#F8F5EF] border border-[#D8C5A5] px-3 py-2 text-xs"
              />
              <button type="submit" className="px-4 py-2 bg-[#302720] text-[#F8F5EF] text-[11px] uppercase tracking-wider">
                Apply
              </button>
            </form>
            {couponMsg && <p className="text-xs text-[#8C9583] mb-4">{couponMsg}</p>}

            <div className="space-y-2.5 text-sm border-t border-[#D8C5A5]/50 pt-4 mb-6">
              <div className="flex justify-between">
                <span className="text-[#302720]/75">Subtotal</span>
                <span>PKR {cartSubtotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#8C9583]">
                  <span>Discount</span>
                  <span>-PKR {discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#302720]/75">Estimated Delivery</span>
                <span>{estimatedShipping === 0 ? "Complimentary" : `PKR ${estimatedShipping}`}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#D8C5A5]/50">
                <span>Total</span>
                <span>PKR {total.toLocaleString()}</span>
              </div>
            </div>

            <Link
              href={`/checkout${discount > 0 ? `?coupon=${encodeURIComponent(coupon)}` : ""}`}
              className="block w-full text-center bg-[#302720] text-[#F8F5EF] py-3.5 text-xs tracking-[0.18em] uppercase hover:bg-[#493b31]"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
