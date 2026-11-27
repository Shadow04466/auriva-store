import { NextRequest, NextResponse } from "next/server";
import { createCoupon, deleteCoupon, getCoupons } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ coupons: await getCoupons() });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const coupons = await createCoupon(
    String(body.code),
    body.discount_type === "fixed" ? "fixed" : "percent",
    Number(body.discount_value),
    Number(body.min_order_pkr || 0)
  );
  return NextResponse.json({ coupons });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = Number(req.nextUrl.searchParams.get("id"));
  return NextResponse.json({ coupons: await deleteCoupon(id) });
}
