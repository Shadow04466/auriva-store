import { NextRequest, NextResponse } from "next/server";
import { validateCoupon } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { code, subtotalPkr } = await req.json();
  const result = await validateCoupon(String(code || ""), Number(subtotalPkr || 0));
  return NextResponse.json(result);
}
