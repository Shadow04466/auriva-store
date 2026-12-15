"use client";

// Meta Pixel events: commerce (ViewContent / AddToCart / AddToWishlist /
// InitiateCheckout / Purchase), SPA PageViews, and NavClick custom events
// so navigation clicks are separable from Meta's automatic
// SubscribedButtonClick. The base pixel + first PageView live in
// src/app/layout.tsx.
// Every helper no-ops safely if fbq is blocked or absent.
// No customer PII is ever sent in event parameters.

type FbqFn = (
  command: "track" | "trackCustom",
  eventName: string,
  params?: Record<string, unknown>
) => void;

declare global {
  interface Window {
    fbq?: FbqFn;
  }
}

export interface MetaContentItem {
  id: string;
  quantity: number;
  item_price: number;
}

// Events go straight to fbq. The inline stub in layout.tsx queues calls
// natively until fbevents.js loads, preserving order after init — that is
// Meta's designed path, so no home-grown queue is needed.
//
// Do NOT gate on fbq.callMethod: the current fbevents.js replaces
// window.fbq with its own function and never exposes callMethod on it, so
// a callMethod check stays false forever. A previous version held events
// in its own queue until callMethod appeared, with a 10s fallback flush;
// mount-time ViewContent was lost whenever the visitor left or reloaded
// within those 10s, while click events (AddToCart etc.) survived because
// SPA navigation kept the timer alive. Result: ViewContent = 0 in Events
// Manager for a week while every other event arrived, and the catalog
// match rate stayed at 0% (diagnosed 2026-12-15).
function trackMetaEvent(
  eventName: string,
  params: Record<string, unknown>,
  command: "track" | "trackCustom" = "track"
) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  try {
    window.fbq(command, eventName, params);
  } catch {
    // Pixel blocked/absent — never break the storefront for analytics.
  }
}

// Prefer the AUR- product code as the content id; fall back to the numeric
// product id for listings that have no code on the site.
export function metaContentId(productCode: string | null | undefined, productId: number): string {
  const code = (productCode ?? "").trim();
  return code ? code : String(productId);
}

export function trackMetaViewContent(product: {
  id: number;
  product_code: string;
  name: string;
  pricePkr: number;
}) {
  trackMetaEvent("ViewContent", {
    content_ids: [metaContentId(product.product_code, product.id)],
    content_name: product.name,
    content_type: "product",
    contents: [
      {
        id: metaContentId(product.product_code, product.id),
        quantity: 1,
        item_price: product.pricePkr,
      },
    ],
    value: product.pricePkr,
    currency: "PKR",
  });
}

export function trackMetaAddToCart(item: {
  product_id: number;
  product_code: string;
  name: string;
  price_pkr: number;
  quantity: number;
}) {
  trackMetaEvent("AddToCart", {
    content_ids: [metaContentId(item.product_code, item.product_id)],
    content_name: item.name,
    content_type: "product",
    contents: [
      {
        id: metaContentId(item.product_code, item.product_id),
        quantity: item.quantity,
        item_price: item.price_pkr,
      },
    ],
    value: item.price_pkr * item.quantity,
    currency: "PKR",
  });
}

export function trackMetaInitiateCheckout(cart: {
  product_id: number;
  product_code: string;
  price_pkr: number;
  quantity: number;
}[]) {
  if (!cart.length) return;
  trackMetaEvent("InitiateCheckout", {
    content_ids: cart.map((i) => metaContentId(i.product_code, i.product_id)),
    content_type: "product",
    contents: cart.map((i) => ({
      id: metaContentId(i.product_code, i.product_id),
      quantity: i.quantity,
      item_price: i.price_pkr,
    })),
    num_items: cart.reduce((sum, i) => sum + i.quantity, 0),
    value: cart.reduce((sum, i) => sum + i.price_pkr * i.quantity, 0),
    currency: "PKR",
  });
}

export function trackMetaPurchase(order: {
  order_number: string;
  total_pkr: number;
  items?: {
    product_id: number;
    product_code: string;
    price_pkr: number;
    quantity: number;
  }[];
}) {
  // Dedupe by order number so a re-render/refresh can never double-fire.
  try {
    const key = `auriva_meta_purchase_${order.order_number}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // sessionStorage unavailable — still fire once from the success handler.
  }
  const items = order.items ?? [];
  trackMetaEvent("Purchase", {
    content_ids: items.map((i) => metaContentId(i.product_code, i.product_id)),
    content_type: "product",
    contents: items.map((i) => ({
      id: metaContentId(i.product_code, i.product_id),
      quantity: i.quantity,
      item_price: i.price_pkr,
    })),
    num_items: items.reduce((sum, i) => sum + i.quantity, 0),
    value: order.total_pkr,
    currency: "PKR",
  });
}

// SPA route changes: the base code fires PageView once on first load, so
// client-side navigation (Shop -> suit -> checkout) needs its own PageView
// per route or Meta cannot tell which pages were visited. The caller
// (StorefrontShell) skips the initial route to avoid double-counting.
export function trackMetaPageView(pathname: string) {
  trackMetaEvent("PageView", { page_path: pathname });
}

// Navigation clicks (Shop / New Arrivals / Festive Edit / collections).
// Without this, Meta's automatic SubscribedButtonClick lumps every button
// and link click together with no label. NavClick carries the label and
// destination so audiences can be grouped by section visited.
export function trackMetaNavClick(nav: {
  label: string;
  destination: string;
  source: string;
}) {
  trackMetaEvent(
    "NavClick",
    {
      nav_item: nav.label,
      content_name: nav.label,
      content_category: "navigation",
      destination: nav.destination,
      source: nav.source,
      page_path: typeof window !== "undefined" ? window.location.pathname : undefined,
    },
    "trackCustom"
  );
}

// Favourite / wishlist adds get Meta's standard AddToWishlist event (with
// product code + price) instead of only the automatic
// SubscribedButtonClick, so wishlist savers can be grouped and retargeted
// separately from buyers. Removals use a custom event so they never
// inflate AddToWishlist.
export function trackMetaWishlist(
  product: {
    id: number;
    product_code: string;
    name: string;
    pricePkr: number;
  },
  added: boolean
) {
  const params = {
    content_ids: [metaContentId(product.product_code, product.id)],
    content_name: product.name,
    content_type: "product",
    value: product.pricePkr,
    currency: "PKR",
  };
  if (added) {
    trackMetaEvent("AddToWishlist", params);
  } else {
    trackMetaEvent("RemoveFromWishlist", params, "trackCustom");
  }
}

// Removing a suit from the bag. Meta has no standard RemoveFromCart event,
// so this is a custom event with the same parameters as AddToCart — it lets
// cart-removers be grouped separately (e.g. retarget AddToCart minus
// RemoveFromCart minus Purchase). Fired from the central removeFromCart in
// StoreProvider, which also covers quantity-minus down to zero. It is NOT
// fired by clearCart after a successful order.
export function trackMetaRemoveFromCart(item: {
  product_id: number;
  product_code: string;
  name: string;
  price_pkr: number;
  quantity: number;
}) {
  trackMetaEvent(
    "RemoveFromCart",
    {
      content_ids: [metaContentId(item.product_code, item.product_id)],
      content_name: item.name,
      content_type: "product",
      contents: [
        {
          id: metaContentId(item.product_code, item.product_id),
          quantity: item.quantity,
          item_price: item.price_pkr,
        },
      ],
      value: item.price_pkr * item.quantity,
      currency: "PKR",
    },
    "trackCustom"
  );
}
