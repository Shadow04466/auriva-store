"use client";

// Meta Pixel commerce events (ViewContent / AddToCart / InitiateCheckout /
// Purchase). The base pixel + PageView live in src/app/layout.tsx.
// Every helper no-ops safely if fbq is blocked or absent.
// No customer PII is ever sent in event parameters.

type FbqFn = (
  command: "track",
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

function trackMetaEvent(eventName: string, params: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.fbq === "function") {
      window.fbq("track", eventName, params);
    }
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
