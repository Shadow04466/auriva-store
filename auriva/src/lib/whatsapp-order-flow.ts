/**
 * WhatsApp Conversational Order Flow
 * ----------------------------------
 * Guides customers step-by-step through placing an order via WhatsApp.
 *
 * Steps:
 *  1. Product select  (by code or catalog number)
 *  2. Quantity
 *  3. Customer name
 *  4. City
 *  5. Full address
 *  6. Payment method
 *  7. Confirm & place order
 */

import {
  getProducts,
  getProductByCode,
  createOrder,
  getSettings,
} from "./db";
import { buildCodConfirmationPayload, sendWhatsAppPayload } from "./whatsapp";

/* ------------------------------------------------------------------ */
/*  Session types                                                      */
/* ------------------------------------------------------------------ */

export type FlowStep =
  | "idle"
  | "await_product"
  | "await_quantity"
  | "await_more_items"
  | "await_name"
  | "await_city"
  | "await_address"
  | "await_payment"
  | "await_confirm";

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
  payment_method: string;
  updated_at: number;
}

/* ------------------------------------------------------------------ */
/*  In-memory session store (keyed by phone)                           */
/*  Sessions expire after 30 minutes of inactivity.                    */
/* ------------------------------------------------------------------ */

const SESSION_TTL_MS = 30 * 60 * 1000;
const sessions = new Map<string, OrderSession>();

function getSession(phone: string): OrderSession | null {
  const s = sessions.get(phone);
  if (!s) return null;
  if (Date.now() - s.updated_at > SESSION_TTL_MS) {
    sessions.delete(phone);
    return null;
  }
  return s;
}

function setSession(phone: string, session: OrderSession) {
  session.updated_at = Date.now();
  sessions.set(phone, session);
}

function clearSession(phone: string) {
  sessions.delete(phone);
}

function newSession(phone: string): OrderSession {
  const s: OrderSession = {
    step: "await_product",
    phone,
    cart: [],
    customer_name: "",
    city: "",
    address: "",
    payment_method: "",
    updated_at: Date.now(),
  };
  sessions.set(phone, s);
  return s;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function cartSummary(cart: CartItem[]): string {
  const lines = cart.map(
    (c, i) =>
      `${i + 1}. *${c.product_name}* (${c.product_code}) × ${c.quantity} — PKR ${(c.price_pkr * c.quantity).toLocaleString()}`
  );
  const total = cart.reduce((s, c) => s + c.price_pkr * c.quantity, 0);
  lines.push("", `*Subtotal: PKR ${total.toLocaleString()}*`);
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/*  Main handler — returns reply text                                  */
/* ------------------------------------------------------------------ */

export async function handleOrderFlow(
  phone: string,
  input: string
): Promise<string | null> {
  const text = input.trim();
  const lower = text.toLowerCase();

  /* ---- Start order command ---- */
  if (lower === "order" || lower === "5" || lower === "5️⃣") {
    const s = newSession(phone);
    // Show catalog
    const products = (await getProducts()).filter((p) => p.stock > 0).slice(0, 10);
    const lines = [
      "🛒 *AURIVA — Order Shuru Karein*",
      "",
      "Neeche se product ka *Code* likhein (e.g. AUR-001):",
      "",
    ];
    for (const p of products) {
      const price = p.discount_price_pkr ?? p.price_pkr;
      lines.push(`• *${p.product_code}* — ${p.name}`);
      lines.push(`  ${p.suit_type} | *PKR ${price.toLocaleString()}*`);
    }
    lines.push("", "Apne pasand ka *product code* bhejein 👇");
    setSession(phone, s);
    return lines.join("\n");
  }

  /* ---- Cancel at any time ---- */
  if (lower === "cancel" || lower === "exit") {
    if (getSession(phone)) {
      clearSession(phone);
      return "❌ Order cancel kar diya gaya. Dobara order karne ke liye *5* ya *order* likhein.";
    }
    return null; // not in a session, let main handler deal with it
  }

  /* ---- Active session ---- */
  const session = getSession(phone);
  if (!session) return null; // no active order session

  switch (session.step) {
    /* ---- STEP 1: Product selection ---- */
    case "await_product": {
      const product = await getProductByCode(text.toUpperCase());
      if (!product) {
        return "⚠️ Ye product code nahi mila. Sahi *product code* (e.g. AUR-001) dobara likhein, ya *cancel* likhein.";
      }
      if (product.stock <= 0) {
        return `⚠️ *${product.name}* abhi out of stock hai. Koi aur product code try karein.`;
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
      setSession(phone, session);
      return [
        `✅ *${product.name}* (${product.product_code})`,
        `${product.suit_type} | ${product.shirt_fabric}`,
        `💰 PKR ${price.toLocaleString()}`,
        "",
        "Kitni quantity chahiye? (1, 2, 3...)",
      ].join("\n");
    }

    /* ---- STEP 2: Quantity ---- */
    case "await_quantity": {
      const qty = parseInt(text, 10);
      if (isNaN(qty) || qty < 1 || qty > 10) {
        return "⚠️ 1 se 10 ke darmiyan quantity likhein.";
      }
      const lastItem = session.cart[session.cart.length - 1];
      lastItem.quantity = qty;
      session.step = "await_more_items";
      setSession(phone, session);
      return [
        `✅ ${lastItem.product_name} × ${qty} = *PKR ${(lastItem.price_pkr * qty).toLocaleString()}*`,
        "",
        "Kya aur koi product add karna hai?",
        "👉 *Haan* — aur product code bhejein",
        "👉 *Nahi* — checkout par chalein",
      ].join("\n");
    }

    /* ---- STEP 3: More items? ---- */
    case "await_more_items": {
      if (lower === "nahi" || lower === "no" || lower === "nhi" || lower === "n" || lower === "checkout") {
        session.step = "await_name";
        setSession(phone, session);
        return [
          "📋 *Order Details — Naam*",
          "",
          "Apna *poora naam* likhein (jo parcel par hoga):",
        ].join("\n");
      }
      // Treat as a product code
      const product = await getProductByCode(text.toUpperCase());
      if (!product) {
        return "⚠️ Product code nahi mila. Sahi code likhein, ya *nahi* likh kar checkout karein.";
      }
      if (product.stock <= 0) {
        return `⚠️ *${product.name}* out of stock hai. Koi aur code try karein ya *nahi* likhein.`;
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
      setSession(phone, session);
      return [
        `✅ *${product.name}* add ho gaya.`,
        `💰 PKR ${price.toLocaleString()}`,
        "",
        "Kitni quantity chahiye?",
      ].join("\n");
    }

    /* ---- STEP 4: Customer name ---- */
    case "await_name": {
      if (text.length < 2) {
        return "⚠️ Apna poora naam likhein (kam az kam 2 characters).";
      }
      session.customer_name = text;
      session.step = "await_city";
      setSession(phone, session);
      return [
        `✅ Naam: *${text}*`,
        "",
        "📋 *Aap kis sheher mein hain?*",
        "City ka naam likhein (e.g. Lahore, Karachi, Islamabad):",
      ].join("\n");
    }

    /* ---- STEP 5: City ---- */
    case "await_city": {
      if (text.length < 2) {
        return "⚠️ Apni city ka naam likhein.";
      }
      session.city = text;
      session.step = "await_address";
      setSession(phone, session);
      return [
        `✅ City: *${text}*`,
        "",
        "📋 *Mukammal address likhein* (house/flat #, street, area):",
      ].join("\n");
    }

    /* ---- STEP 6: Address ---- */
    case "await_address": {
      if (text.length < 5) {
        return "⚠️ Mukammal address likhein (house #, street, area, landmark).";
      }
      session.address = text;
      session.step = "await_payment";
      setSession(phone, session);

      const settings = await getSettings();
      const methods = settings.payment_methods || ["COD", "Bank Transfer", "Easypaisa", "JazzCash"];
      const methodLines = methods.map((m, i) => `${i + 1}️⃣ *${m}*`);

      return [
        `✅ Address: *${text}*`,
        "",
        "📋 *Payment Method chunein:*",
        ...methodLines,
        "",
        "Number ya naam likhein (e.g. 1 ya COD):",
      ].join("\n");
    }

    /* ---- STEP 7: Payment method ---- */
    case "await_payment": {
      const settings = await getSettings();
      const methods = settings.payment_methods || ["COD", "Bank Transfer", "Easypaisa", "JazzCash"];
      const idx = parseInt(text, 10);
      let chosen = "";
      if (idx >= 1 && idx <= methods.length) {
        chosen = methods[idx - 1];
      } else {
        const match = methods.find(
          (m) => m.toLowerCase() === lower || m.toLowerCase().includes(lower)
        );
        if (match) chosen = match;
      }
      if (!chosen) {
        return `⚠️ Payment method nahi samjha. ${methods.map((m, i) => `${i + 1}=${m}`).join(", ")} mein se chunein.`;
      }
      session.payment_method = chosen;
      session.step = "await_confirm";
      setSession(phone, session);

      const subtotal = session.cart.reduce((s, c) => s + c.price_pkr * c.quantity, 0);
      const cityRate = settings.city_shipping[session.city] ?? settings.default_shipping_pkr;
      const shipping = subtotal >= settings.free_shipping_threshold_pkr ? 0 : cityRate;
      const total = subtotal + shipping;

      return [
        "📦 *Order Summary — Confirm Karein*",
        "",
        cartSummary(session.cart),
        "",
        `🚚 Shipping: *PKR ${shipping.toLocaleString()}*${shipping === 0 ? " (Free!)" : ""}`,
        `💰 *Grand Total: PKR ${total.toLocaleString()}*`,
        "",
        `👤 ${session.customer_name}`,
        `📍 ${session.address}, ${session.city}`,
        `📱 ${session.phone}`,
        `💳 ${session.payment_method}`,
        "",
        "👉 *Confirm* — order place karein",
        "👉 *Cancel* — order cancel karein",
      ].join("\n");
    }

    /* ---- STEP 8: Confirm ---- */
    case "await_confirm": {
      if (lower === "confirm" || lower === "yes" || lower === "haan" || lower === "han" || lower === "ok") {
        try {
          const order = await createOrder({
            customer_name: session.customer_name,
            phone: session.phone,
            city: session.city,
            address: session.address,
            payment_method: session.payment_method,
            notes: "Ordered via WhatsApp Bot",
            items: session.cart.map((c) => ({
              product_id: c.product_id,
              quantity: c.quantity,
            })),
          });

          clearSession(phone);

          // Send COD confirmation (interactive buttons) if COD
          if (order.payment_method.toLowerCase().includes("cod")) {
            await sendWhatsAppPayload(
              buildCodConfirmationPayload(order)
            ).catch(() => {});
          }

          return [
            "🎉 *Order Successfully Place Ho Gaya!*",
            "",
            `📦 Order Number: *${order.order_number}*`,
            `💰 Total: *PKR ${order.total_pkr.toLocaleString()}*`,
            `🚚 Status: *Pending*`,
            "",
            "Quality check ke baad jald dispatch kar diya jayega.",
            `Order track karne ke liye apna order number *${order.order_number}* bhejein.`,
            "",
            "Shukriya AURIVA se shopping karne ka! 🌸",
          ].join("\n");
        } catch (err) {
          clearSession(phone);
          return `⚠️ Order place karte waqt masla hua: ${(err as Error).message}\n\nDobara try karein — *order* likhein.`;
        }
      }

      if (lower === "cancel" || lower === "nahi" || lower === "no") {
        clearSession(phone);
        return "❌ Order cancel kar diya gaya. Dobara order karne ke liye *5* ya *order* likhein.";
      }

      return "👉 *Confirm* ya *Cancel* likhein.";
    }

    default:
      clearSession(phone);
      return null;
  }
}
