"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { trackEvent } from "@/lib/track";
import {
  trackMetaAddToCart,
  trackMetaRemoveFromCart,
  trackMetaWishlist,
} from "@/lib/meta-pixel";
import {
  trackGaAddToCart,
  trackGaRemoveFromCart,
  trackGaWishlist,
} from "@/lib/ga";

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
  toggleWishlist: (
    productId: number,
    product?: { product_code: string; name: string; pricePkr: number }
  ) => void;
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
    // Decide the stock limit synchronously from current cart state — reading
    // a flag set inside the setCart updater is unreliable (updaters may run
    // after this function returns), which could skip or double-fire tracking.
    const existing = cart.find((i) => i.product_id === item.product_id);
    const limit = item.maxStock ?? existing?.maxStock;
    const hitLimit =
      limit !== undefined && (existing ? existing.quantity + qty > limit : qty > limit);
    setCart((prev) => {
      const prevExisting = prev.find((i) => i.product_id === item.product_id);
      const prevLimit = item.maxStock ?? prevExisting?.maxStock;
      if (prevExisting) {
        const nextQty = prevExisting.quantity + qty;
        if (prevLimit !== undefined && nextQty > prevLimit) {
          return prev.map((i) =>
            i.product_id === item.product_id ? { ...i, quantity: prevLimit, maxStock: prevLimit } : i
          );
        }
        return prev.map((i) =>
          i.product_id === item.product_id ? { ...i, quantity: nextQty, maxStock: prevLimit ?? i.maxStock } : i
        );
      }
      const clampedQty = prevLimit !== undefined ? Math.min(qty, prevLimit) : qty;
      return [...prev, { ...item, quantity: clampedQty }];
    });
    showToast(hitLimit ? `Max available stock reached for ${item.name}` : `${item.name} added to your bag`);
    // Always fire AddToCart on an add click, even when the item is already
    // in the bag at its stock limit. Every live design is stock=1, so the
    // old hitLimit gate suppressed the event in the normal repeat-click /
    // already-in-cart state and AddToCart was effectively unobservable
    // (proven by execution 2026-12-12). The clamp/toast above still apply.
    // Meta first: internal analytics must never block the pixel event.
    trackMetaAddToCart({
      product_id: item.product_id,
      product_code: item.product_code,
      name: item.name,
      price_pkr: item.price_pkr,
      quantity: qty,
    });
    trackGaAddToCart({
      product_id: item.product_id,
      product_code: item.product_code,
      name: item.name,
      price_pkr: item.price_pkr,
      quantity: qty,
    });
    trackEvent({
      eventType: "add_to_cart",
      productSlug: item.slug,
      productName: item.name,
    });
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
    // Capture the item before removal so the pixel event carries its code,
    // name and value. Also covers quantity-minus down to zero, which
    // routes through here via updateQty.
    const item = cart.find((i) => i.product_id === productId);
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
    if (item) {
      trackMetaRemoveFromCart({
        product_id: item.product_id,
        product_code: item.product_code,
        name: item.name,
        price_pkr: item.price_pkr,
        quantity: item.quantity,
      });
      trackGaRemoveFromCart({
        product_id: item.product_id,
        product_code: item.product_code,
        name: item.name,
        price_pkr: item.price_pkr,
        quantity: item.quantity,
      });
    }
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (
    productId: number,
    product?: { product_code: string; name: string; pricePkr: number }
  ) => {
    // Decide add-vs-remove synchronously from current state; side effects
    // (toast, pixel) must not run inside the state updater.
    const exists = wishlist.includes(productId);
    setWishlist((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(exists ? "Removed from Wishlist" : "Saved to Wishlist");
    // Separate Meta event for favourites: AddToWishlist on save,
    // RemoveFromWishlist on unsave — never the generic button-click event.
    trackMetaWishlist(
      {
        id: productId,
        product_code: product?.product_code ?? "",
        name: product?.name ?? "",
        pricePkr: product?.pricePkr ?? 0,
      },
      !exists
    );
    trackGaWishlist(
      {
        id: productId,
        product_code: product?.product_code ?? "",
        name: product?.name ?? "",
        pricePkr: product?.pricePkr ?? 0,
      },
      !exists
    );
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
