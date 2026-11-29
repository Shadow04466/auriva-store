/**
 * WhatsApp Conversational Order Flow (Interactive + Turso DB Sessions)
 * --------------------------------------------------------------------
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

async function buildProductListReply(headerText: string): Promise<WhatsAppReply> {
  const products = (await getProducts()).filter((p) => p.stock > 0).slice(0, 10);
  if (products.length === 0) {
    return { type: "text", body: "Maaf kijiyega, abhi koi product stock mein available nahi hai." };
  }
  return {
    type: "list",
    header: "AURIVA Collection",
    body: headerText,
    buttonText: "Select Suit",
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

async function buildPaymentListReply(prefixText: string): Promise<WhatsAppReply> {
  const settings = await getSettings();
  const methods = settings.payment_methods || [
    "Cash on Delivery (COD)",
    "Bank Transfer",
    "Easypaisa",
    "JazzCash",
  ];
  return {
    type: "list",
    header: "Payment Method",
    body: `${prefixText}\n\nApna *Payment Method* select karein:`,
    buttonText: "Choose Payment",
    rows: methods.slice(0, 10).map((m, i) => ({
      id: `PAY_${i}`,
      title: m.slice(0, 24),
      description: m.toLowerCase().includes("cod")
        ? "Pay cash when parcel arrives"
        : `Pay via ${m}`.slice(0, 72),
    })),
  };
}

function getPaymentInstructions(method: string, orderNumber: string, totalPkr: number): string {
  const m = method.toLowerCase();
  if (m.includes("jazzcash")) {
    return [
      "",
      "💳 *JazzCash Payment Instructions:*",
      `• JazzCash Number: *0305-2837483*`,
      `• Amount: *PKR ${totalPkr.toLocaleString()}*`,
      `• Payment ke baad *screenshot* isi chat mein bhejein (Order: ${orderNumber}).`,
    ].join("\n");
  }
  if (m.includes("easypaisa")) {
    return [
      "",
      "💳 *Easypaisa Payment Instructions:*",
      `• Easypaisa Number: *0305-2837483*`,
      `• Amount: *PKR ${totalPkr.toLocaleString()}*`,
      `• Payment ke baad *screenshot* isi chat mein bhejein (Order: ${orderNumber}).`,
    ].join("\n");
  }
  if (m.includes("bank")) {
    return [
      "",
      "🏦 *Bank Transfer Instructions:*",
      `• Amount: *PKR ${totalPkr.toLocaleString()}*`,
      "• Bank details ke liye team aapko abhi message karegi, ya WhatsApp *0305-2837483* par screenshot share karein.",
    ].join("\n");
  }
  return "";
}

export async function handleOrderFlow(
  phone: string,
  input: string,
  mediaType = ""
): Promise<WhatsAppReply | WhatsAppReply[] | null> {
  const text = input.trim();
  const lower = text.toLowerCase();

  /* ---- Start order command (button, menu, or text) ---- */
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
      "🛒 *AURIVA — Order Shuru Karein*\n\nNeeche *Select Suit* button dabakar apna pasandida suit chunein (ya product code likhein):"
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
        body: "❌ Order cancel kar diya gaya. Kisi bhi waqt dobara order shuru kar sakte hain.",
        buttons: [
          { id: "MENU_ORDER", title: "🛒 Order Again" },
          { id: "MENU_HOME", title: "🏠 Main Menu" },
        ],
      };
    }
    return null;
  }

  /* ---- Direct product tap from list even before session or during await_product ---- */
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
        return {
          type: "buttons",
          body: `✅ *${product.name}* (${product.product_code})\n${product.suit_type} | ${product.shirt_fabric}\n💰 PKR ${price.toLocaleString()}\n\nKitni quantity chahiye?`,
          buttons: [
            { id: "QTY_1", title: "1 Suit" },
            { id: "QTY_2", title: "2 Suits" },
            { id: "QTY_3", title: "3 Suits" },
          ],
        };
      }
    }
    return null;
  }

  switch (session.step) {
    /* ---- STEP 1: Product selection ---- */
    case "await_product": {
      const code = text.toUpperCase().startsWith("PROD_")
        ? text.slice("PROD_".length)
        : text.toUpperCase();
      const product = await getProductByCode(code);
      if (!product) {
        return buildProductListReply(
          "⚠️ Ye suit nahi mila. Neeche *Select Suit* button dabakar list se chunein:"
        );
      }
      if (product.stock <= 0) {
        return buildProductListReply(
          `⚠️ *${product.name}* abhi out of stock hai. Koi aur suit select karein:`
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
      return {
        type: "buttons",
        body: [
          `✅ *${product.name}* (${product.product_code})`,
          `${product.suit_type} | ${product.shirt_fabric}`,
          `💰 PKR ${price.toLocaleString()}`,
          "",
          "Kitni quantity chahiye? (Button dabayein ya number likhein)",
        ].join("\n"),
        buttons: [
          { id: "QTY_1", title: "1 Suit" },
          { id: "QTY_2", title: "2 Suits" },
          { id: "QTY_3", title: "3 Suits" },
        ],
      };
    }

    /* ---- STEP 2: Quantity ---- */
    case "await_quantity": {
      const qtyStr = text.toUpperCase().startsWith("QTY_")
        ? text.slice("QTY_".length)
        : text;
      const qty = parseInt(qtyStr, 10);
      if (isNaN(qty) || qty < 1 || qty > 10) {
        return {
          type: "buttons",
          body: "⚠️ 1 se 10 ke darmiyan quantity select karein:",
          buttons: [
            { id: "QTY_1", title: "1 Suit" },
            { id: "QTY_2", title: "2 Suits" },
            { id: "QTY_3", title: "3 Suits" },
          ],
        };
      }
      const lastItem = session.cart[session.cart.length - 1];
      lastItem.quantity = qty;
      session.step = "await_more_items";
      await persistSession(phone, session);
      return {
        type: "buttons",
        body: `✅ ${lastItem.product_name} × ${qty} = *PKR ${(lastItem.price_pkr * qty).toLocaleString()}*\n\nKya aur koi suit add karna hai?`,
        buttons: [
          { id: "MORE_YES", title: "➕ Add Another Suit" },
          { id: "MORE_NO", title: "✅ Checkout" },
          { id: "FLOW_CANCEL", title: "❌ Cancel" },
        ],
      };
    }

    /* ---- STEP 3: More items? ---- */
    case "await_more_items": {
      if (
        lower === "more_no" ||
        lower === "nahi" ||
        lower === "no" ||
        lower === "nhi" ||
        lower === "n" ||
        lower === "checkout"
      ) {
        session.step = "await_name";
        await persistSession(phone, session);
        return {
          type: "text",
          body: "📋 *Order Details — Naam*\n\nApna *poora naam* likhein (jo parcel par hoga):",
        };
      }

      if (lower === "more_yes" || lower === "haan" || lower === "han" || lower === "yes") {
        session.step = "await_product";
        await persistSession(phone, session);
        return buildProductListReply("Ek aur suit select karein:");
      }

      // Direct product code or PROD_ tap
      const code = text.toUpperCase().startsWith("PROD_")
        ? text.slice("PROD_".length)
        : text.toUpperCase();
      const product = await getProductByCode(code);
      if (!product || product.stock <= 0) {
        return {
          type: "buttons",
          body: "Neeche diye gaye buttons se chunein:",
          buttons: [
            { id: "MORE_YES", title: "➕ Add Another Suit" },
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
      return {
        type: "buttons",
        body: `✅ *${product.name}* add ho gaya (PKR ${price.toLocaleString()}).\n\nKitni quantity chahiye?`,
        buttons: [
          { id: "QTY_1", title: "1 Suit" },
          { id: "QTY_2", title: "2 Suits" },
          { id: "QTY_3", title: "3 Suits" },
        ],
      };
    }

    /* ---- STEP 4: Customer name ---- */
    case "await_name": {
      if (text.length < 2) {
        return { type: "text", body: "⚠️ Apna poora naam likhein (kam az kam 2 characters)." };
      }
      session.customer_name = text;
      session.step = "await_city";
      await persistSession(phone, session);
      return {
        type: "text",
        body: `✅ Naam: *${text}*\n\n📋 *Aap kis sheher mein hain?*\nCity ka naam likhein (e.g. Faisalabad, Lahore, Karachi, Islamabad):`,
      };
    }

    /* ---- STEP 5: City ---- */
    case "await_city": {
      if (text.length < 2) {
        return { type: "text", body: "⚠️ Apni city ka naam likhein." };
      }
      const normalized = normalizeCity(text);
      session.city = normalized;
      session.step = "await_address";
      await persistSession(phone, session);
      return {
        type: "text",
        body: `✅ City: *${normalized}*\n\n📋 *Mukammal address likhein* (house/flat #, street, area):`,
      };
    }

    /* ---- STEP 6: Address ---- */
    case "await_address": {
      if (text.length < 5) {
        return {
          type: "text",
          body: "⚠️ Mukammal address likhein (house #, street, area, landmark).",
        };
      }
      session.address = text;
      session.step = "await_coupon";
      await persistSession(phone, session);
      return {
        type: "buttons",
        body: `✅ Address saved\n\n🎟️ Kya aap ke paas koi *Coupon Code* hai? (PKR 3,000+ orders par *AURIVA10* se 10% off milta hai)`,
        buttons: [
          { id: "COUPON_AURIVA10", title: "🎟️ Apply AURIVA10" },
          { id: "COUPON_SKIP", title: "➡️ Skip Coupon" },
        ],
      };
    }

    /* ---- STEP 7: Coupon ---- */
    case "await_coupon": {
      let appliedCode = "";
      let couponNote = "";

      if (lower !== "coupon_skip" && lower !== "skip" && lower !== "no" && lower !== "nahi") {
        const candidate =
          lower === "coupon_auriva10" ? "AURIVA10" : text.trim().toUpperCase();
        const subtotal = session.cart.reduce((s, c) => s + c.price_pkr * c.quantity, 0);
        const check = await validateCoupon(candidate, subtotal);
        if (!check.valid) {
          return {
            type: "buttons",
            body: `⚠️ ${check.message}\n\nKoi aur coupon code likhein ya *Skip Coupon* dabayein:`,
            buttons: [
              { id: "COUPON_AURIVA10", title: "🎟️ Try AURIVA10" },
              { id: "COUPON_SKIP", title: "➡️ Skip Coupon" },
            ],
          };
        }
        appliedCode = candidate;
        couponNote = `✅ ${check.message}`;
      }

      session.coupon_code = appliedCode;
      session.step = "await_payment";
      await persistSession(phone, session);
      return buildPaymentListReply(couponNote || "✅ Coupon skipped.");
    }

    /* ---- STEP 8: Payment method ---- */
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
        return buildPaymentListReply("⚠️ Payment method list se select karein:");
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
        "📦 *Order Summary — Confirm Karein*",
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
        summaryLines.push(getPaymentInstructions(chosen, "Order Confirm ke baad", total));
      }
      summaryLines.push("", "Neeche *Confirm Order* dabayein:");

      const confirmMsg: WhatsAppReply = {
        type: "buttons",
        body: summaryLines.join("\n"),
        buttons: [
          { id: "ORDER_CONFIRM", title: "✅ Confirm Order" },
          { id: "ORDER_CANCEL", title: "❌ Cancel Order" },
        ],
      };

      const qrUrl = process.env.PAYMENT_QR_IMAGE_URL?.trim();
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

    /* ---- STEP 9: Confirm ---- */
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

            const payInfo = getPaymentInstructions(
              order.payment_method,
              order.order_number,
              order.total_pkr
            );

            return {
              type: "buttons",
              body: [
                "🎉 *Order Confirm Ho Gaya!*",
                "",
                `📦 Order Number: *${order.order_number}*`,
                `💰 Total: *PKR ${order.total_pkr.toLocaleString()}*`,
                `💳 Payment: *${order.payment_method}*`,
                payInfo,
                "",
                "📸 *Payment Verify karne ke liye please payment ka Screenshot (SS) isi chat mein bhejein!*",
              ]
                .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
                .join("\n"),
              buttons: [
                { id: "SS_LATER", title: "⏳ Baad Mein Bhejun" },
              ],
            };
          }

          await deleteWhatsAppSession(phone);

          return {
            type: "text",
            body: [
              "🎉 *Order Successfully Place Ho Gaya!*",
              "",
              `📦 Order Number: *${order.order_number}*`,
              `💰 Total: *PKR ${order.total_pkr.toLocaleString()}*`,
              `💳 Payment: *${order.payment_method}*`,
              `🚚 Status: *Pending*`,
              "",
              "Quality check ke baad jald dispatch kar diya jayega.",
              `Order track karne ke liye *${order.order_number}* bhejein.`,
              "",
              "Shukriya AURIVA se shopping karne ka! 🌸",
            ].join("\n"),
          };
        } catch (err) {
          await deleteWhatsAppSession(phone);
          return {
            type: "buttons",
            body: `⚠️ Order place karte waqt masla hua: ${(err as Error).message}`,
            buttons: [
              { id: "MENU_ORDER", title: "🛒 Try Again" },
              { id: "MENU_HOME", title: "🏠 Main Menu" },
            ],
          };
        }
      }

      return {
        type: "buttons",
        body: "Order complete karne ke liye neeche *Confirm Order* ya *Cancel Order* dabayein:",
        buttons: [
          { id: "ORDER_CONFIRM", title: "✅ Confirm Order" },
          { id: "ORDER_CANCEL", title: "❌ Cancel Order" },
        ],
      };
    }

    /* ---- STEP 10: Await Payment Screenshot ---- */
    case "await_payment_ss": {
      if (lower === "ss_later" || lower === "later" || lower === "baad mein") {
        const orderNum = session.pending_order_number || "";
        await deleteWhatsAppSession(phone);
        return {
          type: "text",
          body: `Theek hai! Jab payment kar dein toh isi chat mein screenshot bhej dijiyega (Order: *${orderNum}*). 🌸`,
        };
      }

      if (mediaType === "image" || mediaType === "document") {
        const orderNum = session.pending_order_number || "";
        if (orderNum) {
          await appendOrderNote(orderNum, "Payment SS received via WhatsApp");
        }
        await deleteWhatsAppSession(phone);
        return {
          type: "buttons",
          body: `✅ *Shukriya!* Order *${orderNum}* ka payment screenshot receive ho gaya hai.\n\nHamari team payment verify karke aapka order jald dispatch kar degi! 🌸`,
          buttons: [
            { id: "MENU_ORDER", title: "🛒 New Order" },
            { id: "MENU_HOME", title: "🏠 Main Menu" },
          ],
        };
      }

      return {
        type: "buttons",
        body: `📸 Please Order *${session.pending_order_number}* ki payment ka *Screenshot (photo)* yahan bhejein, ya *Baad Mein Bhejun* dabayein:`,
        buttons: [{ id: "SS_LATER", title: "⏳ Baad Mein Bhejun" }],
      };
    }

    default:
      await deleteWhatsAppSession(phone);
      return null;
  }
}
