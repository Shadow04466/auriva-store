import { NextRequest, NextResponse } from "next/server";
import { getProducts, validateCoupon } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { code, subtotalPkr, items } = await req.json();
  let computedSubtotal = Number(subtotalPkr || 0);

  // If cart items are provided, compute subtotal server-side from DB prices
  if (Array.isArray(items) && items.length > 0) {
    const products = await getProducts();
    const byId = new Map(products.map((p) => [p.id, p]));
    computedSubtotal = 0;
    for (const item of items) {
      const prod = byId.get(Number(item.product_id));
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
      if (prod) {
        computedSubtotal += (prod.discount_price_pkr ?? prod.price_pkr) * qty;
      }
    }
  }

  const result = await validateCoupon(String(code || ""), computedSubtotal);
  return NextResponse.json(result);
}
