import { NextRequest, NextResponse } from "next/server";
import {
  appendOrderNote,
  getOrdersNeedingPaymentReminder,
  getWhatsAppLang,
} from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { normalizePkPhone, sendWhatsAppPayload } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isCron && !(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pending = await getOrdersNeedingPaymentReminder();
  let sent = 0;

  for (const order of pending) {
    const phone = normalizePkPhone(order.phone);
    if (!phone) continue;

    const lang = (await getWhatsAppLang(phone)) || "ur";
    const body =
      lang === "en"
        ? [
            `Assalam-o-Alaikum ${order.customer_name}! 🌸`,
            "",
            `Friendly reminder: Your AURIVA order *${order.order_number}* (Total: *PKR ${order.total_pkr.toLocaleString()}*, ${order.payment_method}) is waiting for payment verification.`,
            "",
            "📸 Please send your payment *Screenshot (SS)* in this chat so we can dispatch your order.",
          ].join("\n")
        : [
            `Assalam-o-Alaikum ${order.customer_name}! 🌸`,
            "",
            `Yaad-dehani: Aapka AURIVA order *${order.order_number}* (Total: *PKR ${order.total_pkr.toLocaleString()}*, ${order.payment_method}) payment verification ka intezar kar raha hai.`,
            "",
            "📸 Please payment ka *Screenshot (SS)* isi chat mein bhejein taake aapka order jald dispatch kiya ja sake.",
          ].join("\n");

    await sendWhatsAppPayload({
      messaging_product: "whatsapp",
      to: phone,
      type: "text",
      text: { body },
    });

    await appendOrderNote(order.order_number, "SS_REMINDER_SENT");
    sent += 1;
  }

  return NextResponse.json({ checked: pending.length, remindersSent: sent });
}
