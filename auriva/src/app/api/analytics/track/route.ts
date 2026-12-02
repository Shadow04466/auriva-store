import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { recordVisitorEvent } from "@/lib/db";

const VALID_EVENTS = new Set([
  "pageview",
  "product_view",
  "add_to_cart",
  "wishlist",
  "checkout_start",
]);

const VISITOR_COOKIE = "auriva_vid";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const eventType = String(body.eventType || "");
    if (!VALID_EVENTS.has(eventType)) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }

    const path = String(body.path || "/").slice(0, 200);
    if (path.startsWith("/admin")) {
      return NextResponse.json({ ok: true });
    }

    const existingVid = req.cookies.get(VISITOR_COOKIE)?.value;
    const visitorId =
      existingVid && /^[a-zA-Z0-9_-]{8,36}$/.test(existingVid)
        ? existingVid
        : crypto.randomBytes(8).toString("hex");

    const ua = req.headers.get("user-agent") || "";
    const deviceType = /mobile|android|iphone|ipad/i.test(ua) ? "Mobile" : "Desktop";

    await recordVisitorEvent({
      visitorId,
      eventType: eventType as "pageview" | "product_view" | "add_to_cart" | "wishlist" | "checkout_start",
      path,
      productSlug: body.productSlug ? String(body.productSlug) : "",
      productName: body.productName ? String(body.productName) : "",
      deviceType,
    });

    const res = NextResponse.json({ ok: true });
    if (!existingVid) {
      res.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
