import {
  attachPaymentScreenshotToLatestOrder,
  deleteWhatsAppSession,
  getOrderByNumber,
  getProducts,
  getWhatsAppLang,
  setWhatsAppLang,
  updateOrderStatus,
} from "./db";
import { handleOrderFlow, type BotLang, type WhatsAppReply } from "./whatsapp-order-flow";

export function normalizePkPhone(phone = ""): string {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.startsWith("03") && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

function isOrderOwner(senderPhone: string, orderPhone: string): boolean {
  const senderLast10 = normalizePkPhone(senderPhone).slice(-10);
  const orderLast10 = normalizePkPhone(orderPhone).slice(-10);
  return senderLast10.length === 10 && orderLast10.length === 10 && senderLast10 === orderLast10;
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
  payment_method?: string;
}) {
  const pm = (order.payment_method || "").toLowerCase();
  const isCod = !pm || pm.includes("cod") || pm.includes("cash on delivery");

  const lines = [
    `Assalam-o-Alaikum ${order.customer_name}!`,
    `AURIVA par aap ka order *${order.order_number}* (Total: *PKR ${order.total_pkr.toLocaleString()}*, City: ${order.city}${order.payment_method ? `, Payment: ${order.payment_method}` : ""}) receive ho gaya hai.`,
    "",
  ];

  if (!isCod) {
    lines.push(
      "📸 Payment verify karne ke liye apna *Payment Screenshot (SS)* isi chat mein bhejein, aur order confirm karne ke liye neeche *Confirm Order* dabayein:"
    );
  } else {
    lines.push("Quality check ke baad dispatch karne ke liye neeche *Confirm Order* dabayein:");
  }

  return {
    messaging_product: "whatsapp",
    to: normalizePkPhone(order.phone),
    type: "interactive",
    interactive: {
      type: "button",
      body: {
        text: lines.join("\n"),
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

export function buildAdminNewOrderPayload(order: {
  order_number: string;
  customer_name: string;
  phone: string;
  city: string;
  total_pkr: number;
  payment_method?: string;
  items?: { product_name: string; product_code: string; quantity: number; price_pkr: number }[];
}) {
  const adminNumber = normalizePkPhone(
    process.env.ADMIN_WHATSAPP_NUMBER || "923060446659"
  );
  const itemLines = (order.items || []).map(
    (i) => `• ${i.product_name} (${i.product_code}) x${i.quantity} — PKR ${(i.price_pkr * i.quantity).toLocaleString()}`
  );
  const body = [
    "🛎️ *AURIVA — Naya Order!*",
    "",
    `Order: *${order.order_number}*`,
    `Customer: ${order.customer_name}`,
    `Phone: ${order.phone}`,
    `City: ${order.city}`,
    ...(itemLines.length ? ["", ...itemLines] : []),
    "",
    `Total: *PKR ${order.total_pkr.toLocaleString()}*${order.payment_method ? ` (${order.payment_method})` : ""}`,
    "",
    "Admin panel: https://auriva.store/admin/orders",
  ].join("\n");
  return {
    messaging_product: "whatsapp",
    to: adminNumber,
    type: "text",
    text: { body },
  };
}

export async function notifyAdminNewOrder(order: Parameters<typeof buildAdminNewOrderPayload>[0]) {
  try {
    return await sendWhatsAppPayload(buildAdminNewOrderPayload(order));
  } catch (e) {
    console.error("Admin WhatsApp notify failed:", e);
    return null;
  }
}

function buildLanguagePrompt(): WhatsAppReply {
  return {
    type: "buttons",
    body: [
      "Assalam-o-Alaikum! Welcome to *AURIVA* 🌸",
      "",
      "Please choose your preferred language:",
      "Apni pasand ki zuban select karein:",
    ].join("\n"),
    buttons: [
      { id: "LANG_EN", title: "🇬🇧 English" },
      { id: "LANG_UR", title: "🇵🇰 Roman Urdu" },
    ],
  };
}

function buildWelcomeMenu(lang: BotLang): WhatsAppReply {
  if (lang === "en") {
    return {
      type: "list",
      header: "AURIVA — Luxury Fashion",
      body: "Welcome to *AURIVA* 🌸\n\nTap *Open Menu* below to choose an option:",
      buttonText: "Open Menu",
      rows: [
        { id: "MENU_ORDER", title: "🛒 Place an Order", description: "Select a suit & order in 1 minute" },
        { id: "MENU_COLLECTION", title: "✨ New Collection", description: "Browse latest luxury suits" },
        { id: "MENU_FABRIC", title: "🧵 Fabric & Quality", description: "Lawn, Cambric, Jacquard & Chiffon" },
        { id: "MENU_DELIVERY", title: "🚚 Delivery & COD", description: "Shipping rates & payment options" },
        { id: "MENU_TRACK", title: "📦 Track My Order", description: "Check live status of your order" },
        { id: "MENU_LANG", title: "🌐 Change Language", description: "Switch to English or Roman Urdu" },
      ],
    };
  }

  return {
    type: "list",
    header: "AURIVA — Luxury Fashion",
    body: "Assalam-o-Alaikum! *AURIVA* mein khush amdeed. 🌸\n\nNeeche *Open Menu* dabakar apni pasand ka option chunein:",
    buttonText: "Open Menu",
    rows: [
      { id: "MENU_ORDER", title: "🛒 Order Place Karein", description: "Suit select karein aur 1 min mein order" },
      { id: "MENU_COLLECTION", title: "✨ New Collection", description: "Latest luxury suits dekhein" },
      { id: "MENU_FABRIC", title: "🧵 Fabric & Quality", description: "Lawn, Cambric, Jacquard & Chiffon" },
      { id: "MENU_DELIVERY", title: "🚚 Delivery & COD", description: "Shipping rates aur payment options" },
      { id: "MENU_TRACK", title: "📦 Order Track Karein", description: "Apne order ka live status check karein" },
      { id: "MENU_LANG", title: "🌐 Change Language", description: "English ya Roman Urdu chunein" },
    ],
  };
}

export async function handleWhatsAppIncoming({
  phone = "",
  text = "",
  buttonId = "",
  mediaType = "",
  mediaId = "",
}: {
  phone?: string;
  text?: string;
  buttonId?: string;
  mediaType?: string;
  mediaId?: string;
}): Promise<WhatsAppReply | WhatsAppReply[]> {
  const raw = (buttonId || text).trim();
  const input = raw.toLowerCase();

  /* ---- Language selection handlers ---- */
  if (input === "lang_en" || input === "english") {
    await setWhatsAppLang(phone, "en");
    return buildWelcomeMenu("en");
  }
  if (input === "lang_ur" || input === "roman urdu" || input === "urdu") {
    await setWhatsAppLang(phone, "ur");
    return buildWelcomeMenu("ur");
  }
  if (input === "menu_lang" || input === "language") {
    return buildLanguagePrompt();
  }

  /* ---- Check saved language preference ---- */
  let lang = await getWhatsAppLang(phone);
  if (!lang) {
    // Allow direct COD button clicks even if language wasn't chosen yet
    if (!input.startsWith("confirm_") && !input.startsWith("cancel_")) {
      return buildLanguagePrompt();
    }
    lang = "ur";
  }

  if (input === "menu_home" || input === "menu" || input === "hi" || input === "salam") {
    await deleteWhatsAppSession(phone);
    return buildWelcomeMenu(lang);
  }

  /* ---- Check active order session (including payment screenshot uploads) ---- */
  const orderReply = await handleOrderFlow(phone, raw, mediaType, lang, mediaId);
  if (orderReply) return orderReply;

  /* ---- Handle standalone payment screenshots, images, voice notes ---- */
  if (mediaType && !text && !buttonId) {
    const matchedOrder =
      mediaType === "image" || mediaType === "document"
        ? await attachPaymentScreenshotToLatestOrder(phone, mediaId)
        : null;

    if (matchedOrder) {
      return {
        type: "buttons",
        body:
          lang === "en"
            ? `✅ *Thank you!* Your payment screenshot has been attached to Order *${matchedOrder}*.\n\nOur team will verify it and dispatch your order shortly! 🌸`
            : `✅ *Shukriya!* Aapka payment screenshot Order *${matchedOrder}* ke saath attach ho gaya hai.\n\nHamari team verify karke jald dispatch kar degi! 🌸`,
        buttons: [
          { id: "MENU_ORDER", title: "🛒 New Order" },
          { id: "MENU_HOME", title: "🏠 Main Menu" },
        ],
      };
    }

    return {
      type: "buttons",
      body:
        lang === "en"
          ? "Thank you! We received your screenshot / message. Our team will verify and reply shortly. 🌸"
          : "Shukriya! Aapka screenshot / message receive ho gaya hai. Hamari team verify karke jald reply karegi. 🌸",
      buttons: [
        { id: "MENU_ORDER", title: "🛒 Place Order" },
        { id: "MENU_HOME", title: "🏠 Main Menu" },
      ],
    };
  }

  /* ---- Order confirmation buttons (from website orders) ---- */
  if (input.startsWith("confirm_")) {
    const orderNumber = raw.slice("confirm_".length);
    const order = await getOrderByNumber(orderNumber);
    if (order) {
      if (!isOrderOwner(phone, order.phone)) {
        return {
          type: "text",
          body:
            lang === "en"
              ? "⚠️ This order is registered with a different phone number. You cannot confirm it from this WhatsApp number."
              : "⚠️ Ye order kisi aur phone number se registered hai. Aap is WhatsApp number se isay confirm nahi kar sakte.",
        };
      }
      await updateOrderStatus(order.id, "Confirmed");
      const pm = (order.payment_method || "").toLowerCase();
      const isCod = !pm || pm.includes("cod") || pm.includes("cash on delivery");
      const hasSs = Boolean(order.notes && order.notes.includes("Payment SS received"));

      if (!isCod && !hasSs) {
        return {
          type: "buttons",
          body:
            lang === "en"
              ? `Thank you! Your order *${order.order_number}* (${order.payment_method}) is confirmed.\n\n📸 Please send your payment *Screenshot (SS)* in this chat so we can verify and dispatch your order!`
              : `Shukriya! Aap ka order *${order.order_number}* (${order.payment_method}) confirm ho gaya hai.\n\n📸 Please apna payment *Screenshot (SS)* isi chat mein bhej dein taake hum verify karke jald dispatch kar sakein!`,
          buttons: [
            { id: "MENU_HOME", title: "🏠 Main Menu" },
          ],
        };
      }

      return {
        type: "text",
        body:
          lang === "en"
            ? `Thank you! Your order *${order.order_number}* is confirmed and will be dispatched shortly.`
            : `Shukriya! Aap ka order *${order.order_number}* confirm ho gaya hai. Quality check aur AURIVA packaging ke baad jald dispatch kar diya jayega.`,
      };
    }
    return { type: "text", body: `Order *${orderNumber}* not found.` };
  }

  if (input.startsWith("cancel_")) {
    const orderNumber = raw.slice("cancel_".length);
    const order = await getOrderByNumber(orderNumber);
    if (order) {
      if (!isOrderOwner(phone, order.phone)) {
        return {
          type: "text",
          body:
            lang === "en"
              ? "⚠️ This order is registered with a different phone number. You cannot cancel it from this WhatsApp number."
              : "⚠️ Ye order kisi aur phone number se registered hai. Aap is WhatsApp number se isay cancel nahi kar sakte.",
        };
      }
      await updateOrderStatus(order.id, "Cancelled");
      return {
        type: "text",
        body:
          lang === "en"
            ? `Your order *${order.order_number}* has been cancelled. Message us anytime for help.`
            : `Aap ka order *${order.order_number}* cancel kar diya gaya hai. Kisi bhi madad ke liye yahan message karein.`,
      };
    }
    return { type: "text", body: `Order *${orderNumber}* not found.` };
  }

  /* ---- Order tracking by order number (verify sender phone matches order phone) ---- */
  if (input.startsWith("aur-")) {
    const order = await getOrderByNumber(raw.toUpperCase());
    if (!order) {
      return {
        type: "text",
        body:
          lang === "en"
            ? `Order *${raw.toUpperCase()}* was not found. Please check your order number.`
            : `Order *${raw.toUpperCase()}* nahi mila. Order number check karein.`,
      };
    }
    if (!isOrderOwner(phone, order.phone)) {
      return {
        type: "text",
        body:
          lang === "en"
            ? "⚠️ This order is registered with a different phone number. Please check from your registered WhatsApp or use Order Tracking on our website."
            : "⚠️ Ye order kisi aur phone number se registered hai. Apne registered WhatsApp number se check karein ya website par Order Tracking use karein.",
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
    const lines = ["*AURIVA Latest Collection:*", ""];
    for (const p of products) {
      const price = p.discount_price_pkr ?? p.price_pkr;
      lines.push(`• *${p.name}* (${p.product_code})`);
      lines.push(`  ${p.suit_type} | ${p.shirt_fabric} | *PKR ${price.toLocaleString()}*`);
    }
    lines.push(
      "",
      lang === "en"
        ? "Tap *Place Order* below to order 👇"
        : "Order karne ke liye neeche *Place Order* dabayein 👇"
    );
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
      body:
        lang === "en"
          ? [
              "*AURIVA Fabric & Quality Promise:*",
              "• Pure Pakistani Lawn, Combed Cotton, Jacquard & Chiffon ensembles.",
              "• Every suit undergoes strict quality inspection before dispatch.",
            ].join("\n")
          : [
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
      body:
        lang === "en"
          ? [
              "*Delivery & Payment (All Pakistan):*",
              "• Cash on Delivery (COD), Bank Transfer, Easypaisa & JazzCash accepted.",
              "• Free delivery on orders of PKR 6,000+.",
              "• 7-Day Easy Exchange Policy.",
            ].join("\n")
          : [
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
      body:
        lang === "en"
          ? "Please enter your *AURIVA Order Number* (e.g. AUR-123456) or type your question."
          : "Apna *AURIVA Order Number* (e.g. AUR-123456) yahan likhein, ya apna sawal bhejein.",
    };
  }

  return buildWelcomeMenu(lang);
}
