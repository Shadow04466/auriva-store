"use client";

// Google Analytics 4 events, mirroring the Meta Pixel events in
// src/lib/meta-pixel.ts at the same call sites so both systems stay
// consistent. The base gtag.js tag (G-PF7SENMZQY) lives in
// src/app/layout.tsx with Enhanced measurement ON, which already
// auto-tracks page_view, scroll, outbound clicks and site search —
// those are deliberately NOT duplicated here.
// Standard GA4 event names are used wherever they exist so the
// built-in ecommerce reports work; custom names only for nav_click
// and whatsapp_click, which have no GA4 standard.
// Every helper no-ops safely if gtag is blocked or absent.
// No customer PII is ever sent in event parameters.

type GtagFn = (
  command: "event",
  eventName: string,
  params?: Record<string, unknown>
) => void;

declare global {
  interface Window {
    gtag?: GtagFn;
    dataLayer?: unknown[];
  }
}

export interface GaItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  item_list_name?: string;
  index?: number;
}

// Same id rule as Meta: prefer the AUR- product code, fall back to the
// numeric product id for listings with no code on the site.
function gaItemId(productCode: string | null | undefined, productId: number): string {
  const code = (productCode ?? "").trim();
  return code ? code : String(productId);
}

function trackGaEvent(eventName: string, params: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    } else if (Array.isArray(window.dataLayer)) {
      // gtag.js not loaded yet but the dataLayer queue exists (the inline
      // init in layout.tsx defines it) — queue in gtag's own format so
      // the event is processed when the script arrives.
      window.dataLayer.push(["event", eventName, params]);
    }
  } catch {
    // Analytics blocked/absent — never break the storefront for tracking.
  }
}

interface GaProductInput {
  id: number;
  product_code: string;
  name: string;
  pricePkr: number;
}

function toItem(product: GaProductInput, quantity = 1): GaItem {
  return {
    item_id: gaItemId(product.product_code, product.id),
    item_name: product.name,
    price: product.pricePkr,
    quantity,
  };
}

// Product detail page view (mirrors Meta ViewContent).
export function trackGaViewItem(product: GaProductInput) {
  trackGaEvent("view_item", {
    currency: "PKR",
    value: product.pricePkr,
    items: [toItem(product)],
  });
}

interface GaCartItemInput {
  product_id: number;
  product_code: string;
  name: string;
  price_pkr: number;
  quantity: number;
}

function cartItemToGa(item: GaCartItemInput): GaItem {
  return {
    item_id: gaItemId(item.product_code, item.product_id),
    item_name: item.name,
    price: item.price_pkr,
    quantity: item.quantity,
  };
}

function cartValue(cart: GaCartItemInput[]): number {
  return cart.reduce((sum, i) => sum + i.price_pkr * i.quantity, 0);
}

// Every add-to-bag click, even at the stock limit (mirrors Meta
// AddToCart semantics in StoreProvider).
export function trackGaAddToCart(item: GaCartItemInput) {
  trackGaEvent("add_to_cart", {
    currency: "PKR",
    value: item.price_pkr * item.quantity,
    items: [cartItemToGa(item)],
  });
}

// Removing a suit from the bag, including quantity-minus down to zero.
// NOT fired by clearCart after a successful order (same guard as Meta).
export function trackGaRemoveFromCart(item: GaCartItemInput) {
  trackGaEvent("remove_from_cart", {
    currency: "PKR",
    value: item.price_pkr * item.quantity,
    items: [cartItemToGa(item)],
  });
}

// Favourite save/unsave. GA4's standard name is add_to_wishlist, which
// is what appears in the built-in reports; removals use the matching
// remove_from_wishlist so they never inflate the add count.
export function trackGaWishlist(product: GaProductInput, added: boolean) {
  trackGaEvent(added ? "add_to_wishlist" : "remove_from_wishlist", {
    currency: "PKR",
    value: product.pricePkr,
    items: [toItem(product)],
  });
}

// Shopping bag page viewed with items in it.
export function trackGaViewCart(cart: GaCartItemInput[]) {
  if (!cart.length) return;
  trackGaEvent("view_cart", {
    currency: "PKR",
    value: cartValue(cart),
    items: cart.map(cartItemToGa),
  });
}

// Checkout first shows a non-empty cart (mirrors Meta InitiateCheckout).
export function trackGaBeginCheckout(cart: GaCartItemInput[]) {
  if (!cart.length) return;
  trackGaEvent("begin_checkout", {
    currency: "PKR",
    value: cartValue(cart),
    items: cart.map(cartItemToGa),
  });
}

// Order placed. Deduped by transaction_id so a re-render/refresh can
// never double-count revenue (same guard as Meta Purchase).
export function trackGaPurchase(order: {
  order_number: string;
  total_pkr: number;
  shipping_pkr?: number;
  items?: {
    product_id: number;
    product_code: string;
    product_name?: string;
    price_pkr: number;
    quantity: number;
  }[];
}) {
  try {
    const key = `auriva_ga_purchase_${order.order_number}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // sessionStorage unavailable — still fire once from the success handler.
  }
  const items = order.items ?? [];
  trackGaEvent("purchase", {
    transaction_id: order.order_number,
    currency: "PKR",
    value: order.total_pkr,
    ...(typeof order.shipping_pkr === "number"
      ? { shipping: order.shipping_pkr }
      : {}),
    items: items.map((i) => ({
      item_id: gaItemId(i.product_code, i.product_id),
      item_name: i.product_name ?? "",
      price: i.price_pkr,
      quantity: i.quantity,
    })),
  });
}

// Product card clicked through to its product page.
export function trackGaSelectItem(product: GaProductInput, listName?: string) {
  trackGaEvent("select_item", {
    ...(listName ? { item_list_name: listName } : {}),
    items: [
      {
        ...toItem(product),
        ...(listName ? { item_list_name: listName } : {}),
      },
    ],
  });
}

// Shop / collection listing viewed. First 10 items only, so the payload
// stays small on the full catalogue.
export function trackGaViewItemList(
  listName: string,
  products: GaProductInput[]
) {
  if (!products.length) return;
  trackGaEvent("view_item_list", {
    item_list_id: listName.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
    item_list_name: listName,
    items: products.slice(0, 10).map((p, i) => ({
      ...toItem(p),
      item_list_name: listName,
      index: i,
    })),
  });
}

// Navigation clicks (Shop / New Arrivals / Festive Edit / collections),
// mirroring Meta NavClick with the same label/destination/source.
export function trackGaNavClick(nav: {
  label: string;
  destination: string;
  source: string;
}) {
  trackGaEvent("nav_click", {
    link_text: nav.label,
    link_url: nav.destination,
    nav_source: nav.source,
    page_path:
      typeof window !== "undefined" ? window.location.pathname : undefined,
  });
}

// Any WhatsApp button/link click. link_url keeps only the wa.me path
// (the number is the store's own public number); the prefilled message
// text is stripped so nothing user-typed can ride along.
export function trackGaWhatsAppClick(source: string, href?: string) {
  let linkUrl = href;
  try {
    if (href) {
      const url = new URL(href);
      linkUrl = `${url.origin}${url.pathname}`;
    }
  } catch {
    // Keep the raw href if it does not parse.
  }
  trackGaEvent("whatsapp_click", {
    link_url: linkUrl,
    click_source: source,
    page_path:
      typeof window !== "undefined" ? window.location.pathname : undefined,
  });
}

// In-page catalogue search (typing in the shop filter). Searches that
// arrive via URL (?search=) are already captured by Enhanced
// measurement's site-search tracking, so this only fires for terms the
// visitor types on the page itself.
export function trackGaSearch(searchTerm: string) {
  const term = searchTerm.trim();
  if (!term) return;
  trackGaEvent("search", { search_term: term });
}
