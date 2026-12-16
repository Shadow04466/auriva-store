import { NextRequest, NextResponse } from "next/server";
import { deleteCancelledOrder, updateOrderStatus } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import type { OrderStatus } from "@/lib/types";

const VALID_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Dispatched",
  "Delivered",
  "Cancelled",
  "Returned",
];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json();
  if (!VALID_STATUSES.includes(body.status as OrderStatus)) {
    return NextResponse.json({ error: "Invalid order status" }, { status: 400 });
  }
  const updated = await updateOrderStatus(Number(id), body.status as OrderStatus);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ order: updated });
}

// Delete is allowed ONLY for Cancelled orders; the server re-checks the
// status and refuses to delete any live order.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Invalid order id" }, { status: 400 });
  }
  const result = await deleteCancelledOrder(orderId);
  if (result === "not_found") {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (result === "not_cancelled") {
    return NextResponse.json(
      { error: "Only cancelled orders can be deleted." },
      { status: 409 }
    );
  }
  return NextResponse.json({ deleted: true, id: orderId });
}
