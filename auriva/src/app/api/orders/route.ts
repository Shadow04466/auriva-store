import { NextRequest, NextResponse } from "next/server";
import { createOrder, getOrderByNumber, getOrders, getOrdersByPhone } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { buildCodConfirmationPayload, sendWhatsAppPayload } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const orderNumber = sp.get("orderNumber");
  const phone = sp.get("phone");

  if (orderNumber) {
    const order = await getOrderByNumber(orderNumber);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (phone) {
      if (!order.phone.replace(/\D/g, "").endsWith(phone.replace(/\D/g, "").slice(-10))) {
        return NextResponse.json({ error: "Phone number does not match this order." }, { status: 403 });
      }
      return NextResponse.json({ order });
    }
    return NextResponse.json({
      order: {
        ...order,
        customer_name: order.customer_name.split(" ")[0],
        phone: "••••••" + order.phone.slice(-4),
        email: "",
        address: "Verified via phone number",
      },
    });
  }

  if (phone) {
    return NextResponse.json({ orders: await getOrdersByPhone(phone) });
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
    const order = await createOrder(body);
    await sendWhatsAppPayload(buildCodConfirmationPayload(order)).catch((e) =>
      console.error("WhatsApp COD notify failed:", e)
    );
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
