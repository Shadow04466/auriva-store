"use client";

export type TrackEventType =
  | "pageview"
  | "product_view"
  | "add_to_cart"
  | "wishlist"
  | "checkout_start";

export function trackEvent(payload: {
  eventType: TrackEventType;
  path?: string;
  productSlug?: string;
  productName?: string;
}) {
  if (typeof window === "undefined") return;
  const path = payload.path ?? window.location.pathname;
  if (path.startsWith("/admin")) return;

  const body = JSON.stringify({ ...payload, path });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
      return;
    }
  } catch {
    // fallback to fetch
  }
  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}
