import { getOrderByNumber, getProducts, updateOrderStatus } from "./db";

export function normalizePkPhone(phone = ""): string {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.startsWith("03") && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export async function sendWhatsAppPayload(payload: Record<string, unknown>) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";

  if (!token || !phoneNumberId) {
    console.log("[DRY-RUN WhatsApp]", JSON.stringify(payload));
    return { dryRun: true };
  }

  const res = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    console.error("WhatsApp API error:", res.status, data);
  }
  return data;
}

export function buildCodConfirmationPayload(order: {
  order_number: string;
  customer_name: string;
  total_pkr: number;
  city: string;
  phone: string;
}) {
  return {
    messaging_product: "whatsapp",
    to: normalizePkPhone(order.phone),
    type: "interactive",
    interactive: {
      type: "button",
      body: {
        text: [
          `Assalam-o-Alaikum ${order.customer_name}!`,
          `AURIVA par aap ka order *${order.order_number}* (Total: *PKR ${order.total_pkr.toLocaleString()}*, City: ${order.city}) receive ho gaya hai.`,
          "",
          "Quality check ke baad dispatch karne ke liye neeche *Confirm Order* dabayein:",
        ].join("\n"),
      },
      action: {
        buttons: [
          { type: "reply", reply: { id: `CONFIRM_${order.order_number}`, title: "Confirm Order" } },
          { type: "reply", reply: { id: `CANCEL_${order.order_number}`, title: "Cancel Order" } },
        ],
      },
    },
  };
}

export async function handleWhatsAppIncoming({
  text = "",
  buttonId = "",
}: {
  text?: string;
  buttonId?: string;
}): Promise<string> {
  const raw = (buttonId || text).trim();
  const input = raw.toLowerCase();

  if (input.startsWith("confirm_")) {
    const orderNumber = raw.slice("confirm_".length);
    const order = await getOrderByNumber(orderNumber);
    if (order) {
      await updateOrderStatus(order.id, "Confirmed");
      return `Shukriya! Aap ka order *${order.order_number}* confirm ho gaya hai. Quality check aur AURIVA packaging ke baad jald dispatch kar diya jayega.`;
    }
    return `Order *${orderNumber}* record mein nahi mila.`;
  }

  if (input.startsWith("cancel_")) {
    const orderNumber = raw.slice("cancel_".length);
    const order = await getOrderByNumber(orderNumber);
    if (order) {
      await updateOrderStatus(order.id, "Cancelled");
      return `Aap ka order *${order.order_number}* cancel kar diya gaya hai. Kisi bhi madad ke liye yahan message karein.`;
    }
    return `Order *${orderNumber}* record mein nahi mila.`;
  }

  if (input === "1" || input.includes("collection") || input.includes("catalog") || input.includes("suit")) {
    const products = (await getProducts()).filter((p) => p.stock > 0).slice(0, 6);
    const lines = ["*AURIVA Latest Unstitched Collection:*", ""];
    for (const p of products) {
      const price = p.discount_price_pkr ?? p.price_pkr;
      lines.push(`• *${p.name}* (${p.product_code})`);
      lines.push(`  ${p.suit_type} | ${p.shirt_fabric} | *PKR ${price.toLocaleString()}*`);
    }
    lines.push("", "Order karne ke liye hamari website visit karein ya suit ka Code bhejein.");
    return lines.join("\n");
  }

  if (input === "2" || input.includes("fabric") || input.includes("quality")) {
    return [
      "*AURIVA Fabric & Quality Promise:*",
      "• Pure Pakistani Lawn, Combed Cotton, Jacquard aur Chiffon ensembles.",
      "• Har suit dispatch se pehle quality-check hota hai.",
    ].join("\n");
  }

  if (input === "3" || input.includes("delivery") || input.includes("cod")) {
    return [
      "*Delivery & Payment (Pure Pakistan):*",
      "• Cash on Delivery (COD), Bank Transfer, Easypaisa & JazzCash available.",
      "• PKR 6,000 se upar orders par Complimentary Delivery.",
      "• 7-Day Easy Exchange Policy.",
    ].join("\n");
  }

  if (input === "4" || input.includes("track") || input.includes("support")) {
    return "Apna *AURIVA Order Number* (e.g. AUR-123456) ya sawal yahan likhein, hamari team aapko jald reply karegi.";
  }

  return [
    "Assalam-o-Alaikum! *AURIVA* mein khush amdeed.",
    "",
    "Neeche diye gaye number reply karein:",
    "1️⃣ *New Unstitched Collection*",
    "2️⃣ *Fabric & Quality Details*",
    "3️⃣ *Delivery & COD Info*",
    "4️⃣ *Order Tracking / Support*",
  ].join("\n");
}
