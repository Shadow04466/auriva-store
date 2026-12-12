"use client";

// Meta Pixel events: commerce (ViewContent / AddToCart / AddToWishlist /
// InitiateCheckout / Purchase), SPA PageViews, and NavClick custom events
// so navigation clicks are separable from Meta's automatic
// SubscribedButtonClick. The base pixel + first PageView live in
// src/app/layout.tsx.
// Every helper no-ops safely if fbq is blocked or absent.
// No customer PII is ever sent in event parameters.

type FbqFn = ((
  command: "track" | "trackCustom",
  eventName: string,
  params?: Record<string, unknown>
) => void) & {
  // Present only once fbevents.js has loaded and taken over from the stub.
  callMethod?: unknown;
};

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

// Events are held in our own queue until fbevents.js has actually loaded
// (fbq.callMethod exists), not merely until the inline stub defines fbq.
// Calls pushed into the stub queue before fbevents loads can be drained
// without the session attribution Meta applies at load time (observed
// 2026-12-12: ViewContent fired into the stub ~0.3s after init never
// appeared in Events Manager Test events, while post-load events did).
// If fbevents never loads (blocked), flush into the stub after ~10s so
// the events are at least queued exactly as before, never lost silently.
const pendingEvents: {
  command: "track" | "trackCustom";
  eventName: string;
  params: Record<string, unknown>;
}[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushAttempts = 0;

function pixelLive(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.fbq === "function" &&
    typeof window.fbq.callMethod === "function"
  );
}

function flushPendingEvents(force = false) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  if (!force && !pixelLive()) return;
  while (pendingEvents.length) {
    const next = pendingEvents.shift()!;
    try {
      window.fbq(next.command, next.eventName, next.params);
    } catch {
      // Pixel blocked/absent — never break the storefront for analytics.
    }
  }
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }
  flushAttempts = 0;
}

function trackMetaEvent(
  eventName: string,
  params: Record<string, unknown>,
  command: "track" | "trackCustom" = "track"
) {
  if (typeof window === "undefined") return;
  pendingEvents.push({ command, eventName, params });
  flushPendingEvents();
  if (pendingEvents.length && !flushTimer) {
    flushTimer = setInterval(() => {
      flushAttempts += 1;
      if (flushAttempts >= 40) {
        // fbevents never took over (blocked/slow) — hand the queue to the
        // fbq stub as a last resort, or drop it if fbq is absent entirely.
        flushPendingEvents(true);
        if (flushTimer) {
          clearInterval(flushTimer);
          flushTimer = null;
        }
        pendingEvents.length = 0;
        flushAttempts = 0;
        return;
      }
      flushPendingEvents();
    }, 250);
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
