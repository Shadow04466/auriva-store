import { NextRequest, NextResponse } from "next/server";
import { createOrder, deleteAllCancelledOrders, getOrderByNumber, getOrders } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { buildCodConfirmationPayload, notifyAdminNewOrder, sendWhatsAppPayload } from "@/lib/whatsapp";

function isValidPkPhone(phone: string): boolean {
  const digits = String(phone || "").replace(/\D/g, "");
  return /^(\+?92|0)?3\d{9}$/.test(digits) || (digits.length >= 10 && digits.length <= 13);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const orderNumber = sp.get("orderNumber");
  const phone = sp.get("phone");

  if (orderNumber) {
    if (!phone || !phone.trim()) {
      return NextResponse.json(
        { error: "Please enter both your Order Number and Phone Number." },
        { status: 400 }
      );
    }
    const order = await getOrderByNumber(orderNumber);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    const cleanInput = phone.replace(/\D/g, "");
    const cleanOrder = order.phone.replace(/\D/g, "");
    const inputLast10 = cleanInput.slice(-10);
    const orderLast10 = cleanOrder.slice(-10);
    if (cleanInput.length < 10 || orderLast10.length < 10 || inputLast10 !== orderLast10) {
      return NextResponse.json({ error: "Phone number does not match this order." }, { status: 403 });
    }
    return NextResponse.json({ order });
  }

  if (phone) {
    return NextResponse.json(
      { error: "Phone-only lookup is disabled for privacy. Please use Order Tracking with your Order Number and Phone." },
      { status: 401 }
    );
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ orders: await getOrders() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.customer_name || !body.phone || !body.city || !body.address) {
      return NextResponse.json({ error: "Please complete all required shipping fields." }, { status: 400 });
    }
    if (!isValidPkPhone(body.phone)) {
      return NextResponse.json(
        { error: "Please enter a valid Pakistani mobile number (e.g. 0300-1234567)." },
        { status: 400 }
      );
    }
    const order = await createOrder(body);
    await sendWhatsAppPayload(buildCodConfirmationPayload(order)).catch((e) =>
      console.error("WhatsApp COD notify failed:", e)
    );
    // Admin alert — fire-and-forget, must never fail the order.
    void notifyAdminNewOrder(order).catch((e) =>
      console.error("Admin order notify failed:", e)
    );
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}

// Bulk delete: DELETE /api/orders?scope=cancelled removes every Cancelled
// order (admin only). Any other scope is refused.
export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (req.nextUrl.searchParams.get("scope") !== "cancelled") {
    return NextResponse.json(
      { error: "Only cancelled orders can be bulk-deleted." },
      { status: 400 }
    );
  }
  const deleted = await deleteAllCancelledOrders();
  return NextResponse.json({ deleted });
}
