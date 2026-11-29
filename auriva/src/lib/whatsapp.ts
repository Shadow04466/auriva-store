import { getOrderByNumber, getProducts, updateOrderStatus } from "./db";
import { handleOrderFlow, type WhatsAppReply } from "./whatsapp-order-flow";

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

export function buildWhatsAppReplyPayload(to: string, reply: WhatsAppReply): Record<string, unknown> {
  if (reply.type === "image") {
    return {
      messaging_product: "whatsapp",
      to,
      type: "image",
      image: {
        link: reply.imageUrl,
        ...(reply.caption ? { caption: reply.caption } : {}),
      },
    };
  }

  if (reply.type === "buttons") {
    return {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: reply.body },
        action: {
          buttons: reply.buttons.slice(0, 3).map((b) => ({
            type: "reply",
            reply: { id: b.id, title: b.title.slice(0, 20) },
          })),
        },
      },
    };
  }

  if (reply.type === "list") {
    return {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "list",
        ...(reply.header ? { header: { type: "text", text: reply.header.slice(0, 60) } } : {}),
        body: { text: reply.body },
        action: {
          button: reply.buttonText.slice(0, 20),
          sections: [
            {
              title: "AURIVA Options",
              rows: reply.rows.slice(0, 10).map((r) => ({
                id: r.id,
                title: r.title.slice(0, 24),
                ...(r.description ? { description: r.description.slice(0, 72) } : {}),
              })),
            },
          ],
        },
      },
    };
  }

  return {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body: reply.body },
  };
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

function buildWelcomeMenu(): WhatsAppReply {
  return {
    type: "list",
    header: "AURIVA — Unstitched Luxury",
    body: "Assalam-o-Alaikum! *AURIVA* mein khush amdeed. 🌸\n\nNeeche *Open Menu* dabakar apni pasand ka option chunein:",
    buttonText: "Open Menu",
    rows: [
      { id: "MENU_ORDER", title: "🛒 Place an Order", description: "Select suit & order in 1 minute" },
      { id: "MENU_COLLECTION", title: "✨ New Collection", description: "Browse latest unstitched suits" },
      { id: "MENU_FABRIC", title: "🧵 Fabric & Quality", description: "Lawn, Cambric, Jacquard & Chiffon" },
      { id: "MENU_DELIVERY", title: "🚚 Delivery & COD", description: "Shipping rates & payment options" },
      { id: "MENU_TRACK", title: "📦 Track My Order", description: "Check live status of your order" },
    ],
  };
}

export async function handleWhatsAppIncoming({
  phone = "",
  text = "",
  buttonId = "",
  mediaType = "",
}: {
  phone?: string;
  text?: string;
  buttonId?: string;
  mediaType?: string;
}): Promise<WhatsAppReply | WhatsAppReply[]> {
  const raw = (buttonId || text).trim();
  const input = raw.toLowerCase();

  if (input === "menu_home" || input === "menu" || input === "hi" || input === "salam") {
    return buildWelcomeMenu();
  }

  /* ---- Check active order session (including payment screenshot uploads) ---- */
  const orderReply = await handleOrderFlow(phone, raw, mediaType);
  if (orderReply) return orderReply;

  /* ---- Handle standalone payment screenshots, images, voice notes ---- */
  if (mediaType && !text && !buttonId) {
    return {
      type: "buttons",
      body: "Shukriya! Aapka screenshot / message receive ho gaya hai. Hamari team verify karke jald reply karegi. 🌸",
      buttons: [
        { id: "MENU_ORDER", title: "🛒 Place Order" },
        { id: "MENU_HOME", title: "🏠 Main Menu" },
      ],
    };
  }

  /* ---- COD confirmation buttons (from website orders) ---- */
  if (input.startsWith("confirm_")) {
    const orderNumber = raw.slice("confirm_".length);
    const order = await getOrderByNumber(orderNumber);
    if (order) {
      await updateOrderStatus(order.id, "Confirmed");
      return {
        type: "text",
        body: `Shukriya! Aap ka order *${order.order_number}* confirm ho gaya hai. Quality check aur AURIVA packaging ke baad jald dispatch kar diya jayega.`,
      };
    }
    return { type: "text", body: `Order *${orderNumber}* record mein nahi mila.` };
  }

  if (input.startsWith("cancel_")) {
    const orderNumber = raw.slice("cancel_".length);
    const order = await getOrderByNumber(orderNumber);
    if (order) {
      await updateOrderStatus(order.id, "Cancelled");
      return {
        type: "text",
        body: `Aap ka order *${order.order_number}* cancel kar diya gaya hai. Kisi bhi madad ke liye yahan message karein.`,
      };
    }
    return { type: "text", body: `Order *${orderNumber}* record mein nahi mila.` };
  }

  /* ---- Order tracking by order number (verify sender phone matches order phone) ---- */
  if (input.startsWith("aur-")) {
    const order = await getOrderByNumber(raw.toUpperCase());
    if (!order) {
      return {
        type: "text",
        body: `Order *${raw.toUpperCase()}* nahi mila. Order number check karein.`,
      };
    }
    const senderDigits = normalizePkPhone(phone);
    const orderDigits = normalizePkPhone(order.phone);
    if (senderDigits && orderDigits && !orderDigits.endsWith(senderDigits.slice(-10))) {
      return {
        type: "text",
        body: "⚠️ Ye order kisi aur phone number se registered hai. Apne registered WhatsApp number se check karein ya website par Order Tracking use karein.",
      };
    }
    return {
      type: "text",
      body: [
        `📦 *Order ${order.order_number}*`,
        `👤 ${order.customer_name}`,
        `📍 ${order.city}`,
        `💰 PKR ${order.total_pkr.toLocaleString()}`,
        `📋 Status: *${order.status}*`,
        "",
        "Kisi bhi sawal ke liye yahan message karein.",
      ].join("\n"),
    };
  }

  /* ---- Menu options ---- */
  if (
    input === "1" ||
    input === "menu_collection" ||
    input.includes("collection") ||
    input.includes("catalog") ||
    input.includes("suit")
  ) {
    const products = (await getProducts()).filter((p) => p.stock > 0).slice(0, 6);
    const lines = ["*AURIVA Latest Unstitched Collection:*", ""];
    for (const p of products) {
      const price = p.discount_price_pkr ?? p.price_pkr;
      lines.push(`• *${p.name}* (${p.product_code})`);
      lines.push(`  ${p.suit_type} | ${p.shirt_fabric} | *PKR ${price.toLocaleString()}*`);
    }
    lines.push("", "Order karne ke liye neeche *Place Order* dabayein 👇");
    return {
      type: "buttons",
      body: lines.join("\n"),
      buttons: [
        { id: "MENU_ORDER", title: "🛒 Place Order" },
        { id: "MENU_HOME", title: "🏠 Main Menu" },
      ],
    };
  }

  if (input === "2" || input === "menu_fabric" || input.includes("fabric") || input.includes("quality")) {
    return {
      type: "buttons",
      body: [
        "*AURIVA Fabric & Quality Promise:*",
        "• Pure Pakistani Lawn, Combed Cotton, Jacquard aur Chiffon ensembles.",
        "• Har suit dispatch se pehle quality-check hota hai.",
      ].join("\n"),
      buttons: [
        { id: "MENU_ORDER", title: "🛒 Place Order" },
        { id: "MENU_HOME", title: "🏠 Main Menu" },
      ],
    };
  }

  if (input === "3" || input === "menu_delivery" || input.includes("delivery") || input.includes("cod")) {
    return {
      type: "buttons",
      body: [
        "*Delivery & Payment (Pure Pakistan):*",
        "• Cash on Delivery (COD), Bank Transfer, Easypaisa & JazzCash available.",
        "• PKR 6,000+ orders par Complimentary Delivery.",
        "• 7-Day Easy Exchange Policy.",
      ].join("\n"),
      buttons: [
        { id: "MENU_ORDER", title: "🛒 Place Order" },
        { id: "MENU_HOME", title: "🏠 Main Menu" },
      ],
    };
  }

  if (input === "4" || input === "menu_track" || input.includes("track") || input.includes("support")) {
    return {
      type: "text",
      body: "Apna *AURIVA Order Number* (e.g. AUR-123456) yahan likhein, ya apna sawal bhejein.",
    };
  }

  /* ---- Default interactive welcome menu ---- */
  return buildWelcomeMenu();
}
