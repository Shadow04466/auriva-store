/**
 * WhatsApp Conversational Order Flow (Interactive + Bilingual EN/Roman Urdu)
 * ---------------------------------------------------------------------------
 * Guides customers step-by-step using clickable WhatsApp Lists & Buttons,
 * with full text fallback for any step.
 */

import {
  getProducts,
  getProductByCode,
  createOrder,
  getSettings,
  validateCoupon,
  getWhatsAppSession,
  saveWhatsAppSession,
  deleteWhatsAppSession,
  appendOrderNote,
} from "./db";
import type { StoreSettings } from "./types";

export type BotLang = "en" | "ur";

export type WhatsAppReply =
  | { type: "text"; body: string }
  | { type: "image"; imageUrl: string; caption?: string }
  | { type: "buttons"; body: string; buttons: { id: string; title: string }[] }
  | {
      type: "list";
      header?: string;
      body: string;
      buttonText: string;
      rows: { id: string; title: string; description?: string }[];
    };

export type FlowStep =
  | "await_product"
  | "await_quantity"
  | "await_more_items"
  | "await_name"
  | "await_city"
  | "await_address"
  | "await_coupon"
  | "await_payment"
  | "await_confirm"
  | "await_payment_ss";

interface CartItem {
  product_id: number;
  product_code: string;
  product_name: string;
  price_pkr: number;
  quantity: number;
}

export interface OrderSession {
  step: FlowStep;
  phone: string;
  cart: CartItem[];
  customer_name: string;
  city: string;
  address: string;
  coupon_code: string;
  payment_method: string;
  pending_order_number?: string;
}

const t = (lang: BotLang, en: string, ur: string) => (lang === "en" ? en : ur);

const CITY_ALIASES: Record<string, string> = {
  fsd: "Faisalabad",
  faisalabad: "Faisalabad",
  lhr: "Lahore",
  lahore: "Lahore",
  khi: "Karachi",
  karachi: "Karachi",
  isb: "Islamabad",
  islamabad: "Islamabad",
  rwp: "Rawalpindi",
  pindi: "Rawalpindi",
  rawalpindi: "Rawalpindi",
  mux: "Multan",
  multan: "Multan",
  guj: "Gujranwala",
  gujranwala: "Gujranwala",
  skt: "Sialkot",
  sialkot: "Sialkot",
  psw: "Peshawar",
  peshawar: "Peshawar",
  qta: "Quetta",
  quetta: "Quetta",
};

function normalizeCity(input: string): string {
  const key = input.trim().toLowerCase();
  return CITY_ALIASES[key] || input.trim();
}

async function loadSession(phone: string): Promise<OrderSession | null> {
  const raw = await getWhatsAppSession(phone);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as OrderSession;
  } catch {
    return null;
  }
}

async function persistSession(phone: string, session: OrderSession): Promise<void> {
  await saveWhatsAppSession(phone, JSON.stringify(session));
}

function cartSummary(cart: CartItem[]): string {
  const lines = cart.map(
    (c, i) =>
      `${i + 1}. *${c.product_name}* (${c.product_code}) × ${c.quantity} — PKR ${(c.price_pkr * c.quantity).toLocaleString()}`
  );
  const total = cart.reduce((s, c) => s + c.price_pkr * c.quantity, 0);
  lines.push("", `*Subtotal: PKR ${total.toLocaleString()}*`);
  return lines.join("\n");
}

async function buildProductListReply(lang: BotLang, headerText: string): Promise<WhatsAppReply> {
  const products = (await getProducts()).filter((p) => p.stock > 0).slice(0, 10);
  if (products.length === 0) {
    return {
      type: "text",
      body: t(
        lang,
        "Sorry, no products are currently in stock.",
        "Maaf kijiyega, abhi koi product stock mein available nahi hai."
      ),
    };
  }
  return {
    type: "list",
    header: "AURIVA Collection",
    body: headerText,
    buttonText: t(lang, "Select Suit", "Suit Chunein"),
    rows: products.map((p) => {
      const price = p.discount_price_pkr ?? p.price_pkr;
      return {
        id: `PROD_${p.product_code}`,
        title: p.name.slice(0, 24),
        description: `${p.suit_type} · PKR ${price.toLocaleString()} · ${p.product_code}`.slice(0, 72),
      };
    }),
  };
}

async function buildPaymentListReply(lang: BotLang, prefixText: string): Promise<WhatsAppReply> {
  const settings = await getSettings();
  const methods = settings.payment_methods || [
    "Cash on Delivery (COD)",
    "Bank Transfer",
    "Easypaisa",
    "JazzCash",
  ];
  return {
    type: "list",
    header: t(lang, "Payment Method", "Payment Ka Tareeqa"),
    body: `${prefixText}\n\n${t(lang, "Please select your *Payment Method*:", "Apna *Payment Method* select karein:")}`,
    buttonText: t(lang, "Choose Payment", "Payment Chunein"),
    rows: methods.slice(0, 10).map((m, i) => ({
      id: `PAY_${i}`,
      title: m.slice(0, 24),
      description: m.toLowerCase().includes("cod")
        ? t(lang, "Pay cash when parcel arrives", "Parcel milne par cash dein")
        : `Pay via ${m}`.slice(0, 72),
    })),
  };
}

function getPaymentInstructions(
  lang: BotLang,
  method: string,
  orderNumber: string,
  totalPkr: number,
  settings: StoreSettings
): string {
  const m = method.toLowerCase();
  if (m.includes("jazzcash")) {
    return [
      "",
      t(lang, "💳 *JazzCash Payment Details:*", "💳 *JazzCash Payment Instructions:*"),
      ...(settings.jazzcash_title ? [`• Account Name: *${settings.jazzcash_title}*`] : []),
      `• JazzCash Number: *${settings.jazzcash_number || "0305-2837483"}*`,
      `• Amount: *PKR ${totalPkr.toLocaleString()}*`,
      t(
        lang,
        `• Send payment *screenshot* here after paying (Order: ${orderNumber}).`,
        `• Payment ke baad *screenshot* isi chat mein bhejein (Order: ${orderNumber}).`
      ),
    ].join("\n");
  }
  if (m.includes("easypaisa")) {
    return [
      "",
      t(lang, "💳 *Easypaisa Payment Details:*", "💳 *Easypaisa Payment Instructions:*"),
      ...(settings.easypaisa_title ? [`• Account Name: *${settings.easypaisa_title}*`] : []),
      `• Easypaisa Number: *${settings.easypaisa_number || "0305-2837483"}*`,
      `• Amount: *PKR ${totalPkr.toLocaleString()}*`,
      t(
        lang,
        `• Send payment *screenshot* here after paying (Order: ${orderNumber}).`,
        `• Payment ke baad *screenshot* isi chat mein bhejein (Order: ${orderNumber}).`
      ),
    ].join("\n");
  }
  if (m.includes("bank")) {
    return [
      "",
      t(lang, "🏦 *Bank Transfer Details:*", "🏦 *Bank Transfer Instructions:*"),
      ...(settings.bank_name ? [`• Bank: *${settings.bank_name}*`] : []),
      ...(settings.bank_account_title ? [`• Account Holder: *${settings.bank_account_title}*`] : []),
      ...(settings.bank_account_number ? [`• Account / IBAN: *${settings.bank_account_number}*`] : []),
      `• Amount: *PKR ${totalPkr.toLocaleString()}*`,
      t(
        lang,
        `• Send payment *screenshot* here after paying (Order: ${orderNumber}).`,
        `• Payment ke baad *screenshot* isi chat mein bhejein (Order: ${orderNumber}).`
      ),
    ].join("\n");
  }
  return "";
}

function quantityButtons(lang: BotLang, body: string): WhatsAppReply {
  return {
    type: "buttons",
    body,
    buttons: [
      { id: "QTY_1", title: "1 Suit" },
      { id: "QTY_2", title: "2 Suits" },
      { id: "QTY_3", title: "3 Suits" },
    ],
  };
}

export async function handleOrderFlow(
  phone: string,
  input: string,
  mediaType = "",
  lang: BotLang = "ur",
  mediaId = ""
): Promise<WhatsAppReply | WhatsAppReply[] | null> {
  const text = input.trim();
  const lower = text.toLowerCase();

  /* ---- Start order command ---- */
  if (
    lower === "order" ||
    lower === "5" ||
    lower === "5️⃣" ||
    lower === "menu_order" ||
    lower === "start_order"
  ) {
    const session: OrderSession = {
      step: "await_product",
      phone,
      cart: [],
      customer_name: "",
      city: "",
      address: "",
      coupon_code: "",
      payment_method: "",
    };
    await persistSession(phone, session);
    return buildProductListReply(
      lang,
      t(
        lang,
        "🛒 *AURIVA — Start Your Order*\n\nTap *Select Suit* below to choose your favorite suit:",
        "🛒 *AURIVA — Order Shuru Karein*\n\nNeeche *Suit Chunein* button dabakar apna pasandida suit select karein:"
      )
    );
  }

  /* ---- Cancel at any time ---- */
  if (
    lower === "cancel" ||
    lower === "exit" ||
    lower === "flow_cancel" ||
    lower === "order_cancel"
  ) {
    const existing = await loadSession(phone);
    if (existing) {
      await deleteWhatsAppSession(phone);
      return {
        type: "buttons",
        body: t(
          lang,
          "❌ Order cancelled. You can start a new order anytime.",
          "❌ Order cancel kar diya gaya. Kisi bhi waqt dobara order shuru kar sakte hain."
        ),
        buttons: [
          { id: "MENU_ORDER", title: t(lang, "🛒 Order Again", "🛒 Dobara Order") },
          { id: "MENU_HOME", title: "🏠 Main Menu" },
        ],
      };
    }
    return null;
  }

  /* ---- If user taps any Main Menu option while in a session, let main handler handle it ---- */
  if (
    lower.startsWith("menu_") &&
    lower !== "menu_order"
  ) {
    await deleteWhatsAppSession(phone);
    return null;
  }

  const session = await loadSession(phone);
  if (!session) {
    if (text.toUpperCase().startsWith("PROD_")) {
      const code = text.slice("PROD_".length);
      const product = await getProductByCode(code);
      if (product && product.stock > 0) {
        const price = product.discount_price_pkr ?? product.price_pkr;
        const fresh: OrderSession = {
          step: "await_quantity",
          phone,
          cart: [
            {
              product_id: product.id,
              product_code: product.product_code,
              product_name: product.name,
              price_pkr: price,
              quantity: 1,
            },
          ],
          customer_name: "",
          city: "",
          address: "",
          coupon_code: "",
          payment_method: "",
        };
        await persistSession(phone, fresh);
        return quantityButtons(
          lang,
          `✅ *${product.name}* (${product.product_code})\n${product.suit_type} | ${product.shirt_fabric}\n💰 PKR ${price.toLocaleString()}\n\n${t(lang, "How many suits do you want?", "Kitni quantity chahiye?")}`
        );
      }
    }
    return null;
  }

  switch (session.step) {
    case "await_product": {
      const code = text.toUpperCase().startsWith("PROD_")
        ? text.slice("PROD_".length)
        : text.toUpperCase();
      const product = await getProductByCode(code);
      if (!product) {
        return buildProductListReply(
          lang,
          t(
            lang,
            "⚠️ Suit not found. Please tap *Select Suit* below:",
            "⚠️ Ye suit nahi mila. Neeche *Suit Chunein* button dabakar list se select karein:"
          )
        );
      }
      if (product.stock <= 0) {
        return buildProductListReply(
          lang,
          t(
            lang,
            `⚠️ *${product.name}* is out of stock. Please choose another suit:`,
            `⚠️ *${product.name}* abhi out of stock hai. Koi aur suit select karein:`
          )
        );
      }
      const price = product.discount_price_pkr ?? product.price_pkr;
      session.cart.push({
        product_id: product.id,
        product_code: product.product_code,
        product_name: product.name,
        price_pkr: price,
        quantity: 1,
      });
      session.step = "await_quantity";
      await persistSession(phone, session);
      return quantityButtons(
        lang,
        [
          `✅ *${product.name}* (${product.product_code})`,
          `${product.suit_type} | ${product.shirt_fabric}`,
          `💰 PKR ${price.toLocaleString()}`,
          "",
          t(lang, "How many suits do you want?", "Kitni quantity chahiye? (Button dabayein)"),
        ].join("\n")
      );
    }

    case "await_quantity": {
      const qtyStr = text.toUpperCase().startsWith("QTY_")
        ? text.slice("QTY_".length)
        : text;
      const qty = parseInt(qtyStr, 10);
      if (isNaN(qty) || qty < 1 || qty > 10) {
        return quantityButtons(
          lang,
          t(lang, "⚠️ Please select a quantity (1–10):", "⚠️ 1 se 10 ke darmiyan quantity select karein:")
        );
      }
      const lastItem = session.cart[session.cart.length - 1];
      const latestProd = await getProductByCode(lastItem.product_code);
      if (latestProd && qty > latestProd.stock) {
        return quantityButtons(
          lang,
          t(
            lang,
            `⚠️ Only *${latestProd.stock}* piece(s) left in stock for *${lastItem.product_name}*. Please choose 1–${latestProd.stock}:`,
            `⚠️ *${lastItem.product_name}* ke sirf *${latestProd.stock}* piece(s) stock mein baqi hain. 1 se ${latestProd.stock} mein select karein:`
          )
        );
      }
      lastItem.quantity = qty;
      session.step = "await_more_items";
      await persistSession(phone, session);
      return {
        type: "buttons",
        body: `✅ ${lastItem.product_name} × ${qty} = *PKR ${(lastItem.price_pkr * qty).toLocaleString()}*\n\n${t(
          lang,
          "Would you like to add another suit?",
          "Kya aur koi suit add karna hai?"
        )}`,
        buttons: [
          { id: "MORE_YES", title: t(lang, "➕ Add Another", "➕ Aur Suit Add") },
          { id: "MORE_NO", title: "✅ Checkout" },
          { id: "FLOW_CANCEL", title: "❌ Cancel" },
        ],
      };
    }

    case "await_more_items": {
      if (["more_no", "nahi", "no", "nhi", "n", "checkout"].includes(lower)) {
        session.step = "await_name";
        await persistSession(phone, session);
        return {
          type: "text",
          body: t(
            lang,
            "📋 *Order Details — Name*\n\nPlease type your *full name* for the parcel:",
            "📋 *Order Details — Naam*\n\nApna *poora naam* likhein (jo parcel par hoga):"
          ),
        };
      }

      if (["more_yes", "haan", "han", "yes"].includes(lower)) {
        session.step = "await_product";
        await persistSession(phone, session);
        return buildProductListReply(
          lang,
          t(lang, "Select another suit:", "Ek aur suit select karein:")
        );
      }

      const code = text.toUpperCase().startsWith("PROD_")
        ? text.slice("PROD_".length)
        : text.toUpperCase();
      const product = await getProductByCode(code);
      if (!product || product.stock <= 0) {
        return {
          type: "buttons",
          body: t(lang, "Please choose from the buttons below:", "Neeche diye gaye buttons se chunein:"),
          buttons: [
            { id: "MORE_YES", title: t(lang, "➕ Add Another", "➕ Aur Suit Add") },
            { id: "MORE_NO", title: "✅ Checkout" },
            { id: "FLOW_CANCEL", title: "❌ Cancel" },
          ],
        };
      }
      const price = product.discount_price_pkr ?? product.price_pkr;
      session.cart.push({
        product_id: product.id,
        product_code: product.product_code,
        product_name: product.name,
        price_pkr: price,
        quantity: 1,
      });
      session.step = "await_quantity";
      await persistSession(phone, session);
      return quantityButtons(
        lang,
        `✅ *${product.name}* added (PKR ${price.toLocaleString()}).\n\n${t(
          lang,
          "How many suits?",
          "Kitni quantity chahiye?"
        )}`
      );
    }

    case "await_name": {
      if (text.length < 2) {
        return {
          type: "text",
          body: t(
            lang,
            "⚠️ Please enter your full name (at least 2 characters).",
            "⚠️ Apna poora naam likhein (kam az kam 2 characters)."
          ),
        };
      }
      session.customer_name = text;
      session.step = "await_city";
      await persistSession(phone, session);
      return {
        type: "text",
        body: t(
          lang,
          `✅ Name: *${text}*\n\n📋 *Which city are you in?*\nType your city name (e.g. Faisalabad, Lahore, Karachi, Islamabad):`,
          `✅ Naam: *${text}*\n\n📋 *Aap kis sheher mein hain?*\nCity ka naam likhein (e.g. Faisalabad, Lahore, Karachi, Islamabad):`
        ),
      };
    }

    case "await_city": {
      if (text.length < 2) {
        return {
          type: "text",
          body: t(lang, "⚠️ Please enter your city name.", "⚠️ Apni city ka naam likhein."),
        };
      }
      const normalized = normalizeCity(text);
      session.city = normalized;
      session.step = "await_address";
      await persistSession(phone, session);
      return {
        type: "text",
        body: t(
          lang,
          `✅ City: *${normalized}*\n\n📋 *Enter your complete delivery address* (house/flat #, street, area):`,
          `✅ City: *${normalized}*\n\n📋 *Mukammal address likhein* (house/flat #, street, area):`
        ),
      };
    }

    case "await_address": {
      if (text.length < 5) {
        return {
          type: "text",
          body: t(
            lang,
            "⚠️ Please enter your complete address (house #, street, area).",
            "⚠️ Mukammal address likhein (house #, street, area, landmark)."
          ),
        };
      }
      session.address = text;
      session.step = "await_coupon";
      await persistSession(phone, session);
      return {
        type: "buttons",
        body: t(
          lang,
          "✅ Address saved\n\n🎟️ Do you have a *Coupon Code*? If yes, type it below — or tap *Skip Coupon*:",
          "✅ Address saved\n\n🎟️ Kya aap ke paas koi *Coupon Code* hai? Agar hai toh neeche likhein — warna *Skip Karein* dabayein:"
        ),
        buttons: [
          { id: "COUPON_SKIP", title: t(lang, "➡️ Skip Coupon", "➡️ Skip Karein") },
        ],
      };
    }

    case "await_coupon": {
      let appliedCode = "";
      let couponNote = "";

      if (!["coupon_skip", "skip", "no", "nahi"].includes(lower)) {
        const candidate = text.trim().toUpperCase();
        const subtotal = session.cart.reduce((s, c) => s + c.price_pkr * c.quantity, 0);
        const check = await validateCoupon(candidate, subtotal);
        if (!check.valid) {
          return {
            type: "buttons",
            body: `⚠️ ${check.message}\n\n${t(
              lang,
              "Type a valid coupon code or tap *Skip Coupon*:",
              "Sahi coupon code likhein ya *Skip Karein* dabayein:"
            )}`,
            buttons: [
              { id: "COUPON_SKIP", title: t(lang, "➡️ Skip Coupon", "➡️ Skip Karein") },
            ],
          };
        }
        appliedCode = candidate;
        couponNote = `✅ ${check.message}`;
      }

      session.coupon_code = appliedCode;
      session.step = "await_payment";
      await persistSession(phone, session);
      return buildPaymentListReply(
        lang,
        couponNote || t(lang, "✅ Coupon skipped.", "✅ Coupon skip kar diya.")
      );
    }

    case "await_payment": {
      const settings = await getSettings();
      const methods = settings.payment_methods || [
        "Cash on Delivery (COD)",
        "Bank Transfer",
        "Easypaisa",
        "JazzCash",
      ];
      let chosen = "";

      if (text.toUpperCase().startsWith("PAY_")) {
        const idx = parseInt(text.slice("PAY_".length), 10);
        if (idx >= 0 && idx < methods.length) chosen = methods[idx];
      } else {
        const idx = parseInt(text, 10);
        if (idx >= 1 && idx <= methods.length) {
          chosen = methods[idx - 1];
        } else {
          const match = methods.find(
            (m) => m.toLowerCase() === lower || m.toLowerCase().includes(lower)
          );
          if (match) chosen = match;
        }
      }

      if (!chosen) {
        return buildPaymentListReply(
          lang,
          t(lang, "⚠️ Please select a payment method from the list:", "⚠️ Payment method list se select karein:")
        );
      }

      session.payment_method = chosen;
      session.step = "await_confirm";
      await persistSession(phone, session);

      const subtotal = session.cart.reduce((s, c) => s + c.price_pkr * c.quantity, 0);
      let discount = 0;
      if (session.coupon_code) {
        const check = await validateCoupon(session.coupon_code, subtotal);
        if (check.valid) discount = check.discountPkr;
      }
      const cityRate = settings.city_shipping[session.city] ?? settings.default_shipping_pkr;
      const shipping = subtotal >= settings.free_shipping_threshold_pkr ? 0 : cityRate;
      const total = Math.max(0, subtotal - discount + shipping);

      const isOnlinePayment = !chosen.toLowerCase().includes("cod");
      const summaryLines = [
        t(lang, "📦 *Order Summary — Please Confirm*", "📦 *Order Summary — Confirm Karein*"),
        "",
        cartSummary(session.cart),
      ];
      if (discount > 0) {
        summaryLines.push(`🎟️ Discount (${session.coupon_code}): *-PKR ${discount.toLocaleString()}*`);
      }
      summaryLines.push(
        `🚚 Shipping (${session.city}): *PKR ${shipping.toLocaleString()}*${shipping === 0 ? " (Free!)" : ""}`,
        `💰 *Grand Total: PKR ${total.toLocaleString()}*`,
        "",
        `👤 ${session.customer_name}`,
        `📍 ${session.address}, ${session.city}`,
        `📱 ${session.phone}`,
        `💳 ${session.payment_method}`
      );
      if (isOnlinePayment) {
        summaryLines.push(
          getPaymentInstructions(lang, chosen, t(lang, "after confirm", "confirm ke baad"), total, settings)
        );
      }
      summaryLines.push("", t(lang, "Tap *Confirm Order* below:", "Neeche *Confirm Order* dabayein:"));

      const confirmMsg: WhatsAppReply = {
        type: "buttons",
        body: summaryLines.join("\n"),
        buttons: [
          { id: "ORDER_CONFIRM", title: "✅ Confirm Order" },
          { id: "ORDER_CANCEL", title: "❌ Cancel Order" },
        ],
      };

      const qrUrl = (settings.payment_qr_url || process.env.PAYMENT_QR_IMAGE_URL || "").trim();
      if (isOnlinePayment && qrUrl) {
        return [
          {
            type: "image",
            imageUrl: qrUrl,
            caption: `AURIVA ${chosen} QR / Account — PKR ${total.toLocaleString()}`,
          },
          confirmMsg,
        ];
      }

      return confirmMsg;
    }

    case "await_confirm": {
      const confirmWords = ["order_confirm", "confirm", "confrom", "confrm", "cnf", "yes", "haan", "han", "ok", "1"];
      if (confirmWords.includes(lower)) {
        try {
          const order = await createOrder({
            customer_name: session.customer_name,
            phone: session.phone,
            city: session.city,
            address: session.address,
            payment_method: session.payment_method,
            coupon_code: session.coupon_code || undefined,
            notes: "Ordered via WhatsApp Bot",
            items: session.cart.map((c) => ({
              product_id: c.product_id,
              quantity: c.quantity,
            })),
          });

          const isOnlinePayment = !order.payment_method.toLowerCase().includes("cod");
          if (isOnlinePayment) {
            session.step = "await_payment_ss";
            session.pending_order_number = order.order_number;
            await persistSession(phone, session);

            const settings = await getSettings();
            const payInfo = getPaymentInstructions(
              lang,
              order.payment_method,
              order.order_number,
              order.total_pkr,
              settings
            );

            return {
              type: "buttons",
              body: [
                t(lang, "🎉 *Order Confirmed!*", "🎉 *Order Confirm Ho Gaya!*"),
                "",
                `📦 Order Number: *${order.order_number}*`,
                `💰 Total: *PKR ${order.total_pkr.toLocaleString()}*`,
                `💳 Payment: *${order.payment_method}*`,
                payInfo,
                "",
                t(
                  lang,
                  "📸 *To verify your payment, please send your payment Screenshot (SS) in this chat!*",
                  "📸 *Payment Verify karne ke liye please payment ka Screenshot (SS) isi chat mein bhejein!*"
                ),
              ]
                .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
                .join("\n"),
              buttons: [
                { id: "SS_LATER", title: t(lang, "⏳ Send Later", "⏳ Baad Mein Bhejun") },
              ],
            };
          }

          await deleteWhatsAppSession(phone);

          return {
            type: "text",
            body: [
              t(lang, "🎉 *Order Successfully Placed!*", "🎉 *Order Successfully Place Ho Gaya!*"),
              "",
              `📦 Order Number: *${order.order_number}*`,
              `💰 Total: *PKR ${order.total_pkr.toLocaleString()}*`,
              `💳 Payment: *${order.payment_method}*`,
              `🚚 Status: *Pending*`,
              "",
              t(
                lang,
                `Your order will be dispatched after quality inspection.\nSend *${order.order_number}* anytime to track your order.`,
                `Quality check ke baad jald dispatch kar diya jayega.\nOrder track karne ke liye *${order.order_number}* bhejein.`
              ),
              "",
              t(lang, "Thank you for shopping with AURIVA! 🌸", "Shukriya AURIVA se shopping karne ka! 🌸"),
            ].join("\n"),
          };
        } catch (err) {
          await deleteWhatsAppSession(phone);
          return {
            type: "buttons",
            body: `⚠️ ${t(lang, "Order failed:", "Order place karte waqt masla hua:")} ${(err as Error).message}`,
            buttons: [
              { id: "MENU_ORDER", title: t(lang, "🛒 Try Again", "🛒 Dobara Try") },
              { id: "MENU_HOME", title: "🏠 Main Menu" },
            ],
          };
        }
      }

      return {
        type: "buttons",
        body: t(
          lang,
          "Please tap *Confirm Order* or *Cancel Order* below:",
          "Order complete karne ke liye neeche *Confirm Order* ya *Cancel Order* dabayein:"
        ),
        buttons: [
          { id: "ORDER_CONFIRM", title: "✅ Confirm Order" },
          { id: "ORDER_CANCEL", title: "❌ Cancel Order" },
        ],
      };
    }

    case "await_payment_ss": {
      if (lower === "ss_later" || lower === "later" || lower === "baad mein") {
        const orderNum = session.pending_order_number || "";
        await deleteWhatsAppSession(phone);
        return {
          type: "text",
          body: t(
            lang,
            `No problem! Please send your payment screenshot here once paid (Order: *${orderNum}*). 🌸`,
            `Theek hai! Jab payment kar dein toh isi chat mein screenshot bhej dijiyega (Order: *${orderNum}*). 🌸`
          ),
        };
      }

      if (mediaType === "image" || mediaType === "document") {
        const orderNum = session.pending_order_number || "";
        if (orderNum) {
          const tag = mediaId
            ? `Payment SS received via WhatsApp [SS_MEDIA:${mediaId}]`
            : "Payment SS received via WhatsApp";
          await appendOrderNote(orderNum, tag);
        }
        await deleteWhatsAppSession(phone);
        return {
          type: "buttons",
          body: t(
            lang,
            `✅ *Thank you!* We received your payment screenshot for Order *${orderNum}*.\n\nOur team will verify it and dispatch your order shortly! 🌸`,
            `✅ *Shukriya!* Order *${orderNum}* ka payment screenshot receive ho gaya hai.\n\nHamari team payment verify karke aapka order jald dispatch kar degi! 🌸`
          ),
          buttons: [
            { id: "MENU_ORDER", title: "🛒 New Order" },
            { id: "MENU_HOME", title: "🏠 Main Menu" },
          ],
        };
      }

      if (lower.includes("assalam") || lower.includes("hello") || lower.includes("help")) {
        await deleteWhatsAppSession(phone);
        return null;
      }

      return {
        type: "buttons",
        body: t(
          lang,
          `📸 Please send the payment *Screenshot (photo)* for Order *${session.pending_order_number}*, or tap *Send Later*:`,
          `📸 Please Order *${session.pending_order_number}* ki payment ka *Screenshot (photo)* yahan bhejein, ya *Baad Mein Bhejun* dabayein:`
        ),
        buttons: [{ id: "SS_LATER", title: t(lang, "⏳ Send Later", "⏳ Baad Mein Bhejun") }],
      };
    }

    default:
      await deleteWhatsAppSession(phone);
      return null;
  }
}
