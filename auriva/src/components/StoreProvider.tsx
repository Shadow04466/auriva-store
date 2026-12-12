"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { trackEvent } from "@/lib/track";
import { trackMetaAddToCart } from "@/lib/meta-pixel";

export interface CartItem {
  product_id: number;
  slug: string;
  product_code: string;
  name: string;
  price_pkr: number;
  image: string;
  suit_type: string;
  quantity: number;
  maxStock?: number;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: number[];
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productId: number, qty: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: number) => void;
  cartCount: number;
  cartSubtotal: number;
  toast: string | null;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("auriva_cart");
      const savedWish = localStorage.getItem("auriva_wishlist");
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedWish) setWishlist(JSON.parse(savedWish));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("auriva_cart", JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("auriva_wishlist", JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  const addToCart = (item: Omit<CartItem, "quantity">, qty = 1) => {
    let hitLimit = false;
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === item.product_id);
      const limit = item.maxStock ?? existing?.maxStock;
      if (existing) {
        const nextQty = existing.quantity + qty;
        if (limit !== undefined && nextQty > limit) {
          hitLimit = true;
          return prev.map((i) =>
            i.product_id === item.product_id ? { ...i, quantity: limit, maxStock: limit } : i
          );
        }
        return prev.map((i) =>
          i.product_id === item.product_id ? { ...i, quantity: nextQty, maxStock: limit ?? i.maxStock } : i
        );
      }
      const clampedQty = limit !== undefined ? Math.min(qty, limit) : qty;
      if (limit !== undefined && qty > limit) hitLimit = true;
      return [...prev, { ...item, quantity: clampedQty }];
    });
    showToast(hitLimit ? `Max available stock reached for ${item.name}` : `${item.name} added to your bag`);
    if (!hitLimit) {
      trackEvent({
        eventType: "add_to_cart",
        productSlug: item.slug,
        productName: item.name,
      });
      trackMetaAddToCart({
        product_id: item.product_id,
        product_code: item.product_code,
        name: item.name,
        price_pkr: item.price_pkr,
        quantity: qty,
      });
    }
  };

  const updateQty = (productId: number, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((i) => {
        if (i.product_id !== productId) return i;
        const clamped = i.maxStock !== undefined ? Math.min(qty, i.maxStock) : qty;
        if (i.maxStock !== undefined && qty > i.maxStock) {
          showToast(`Only ${i.maxStock} available in stock`);
        }
        return { ...i, quantity: clamped };
      })
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (productId: number) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? "Removed from Wishlist" : "Saved to Wishlist");
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.price_pkr * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        cartCount,
        cartSubtotal,
        toast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 bg-[#302720] text-[#F8F5EF] px-5 py-3 text-xs tracking-wider uppercase shadow-lg border border-[#D8C5A5]/40 animate-fade-soft">
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
