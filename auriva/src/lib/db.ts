import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient, type Client, type InValue } from "@libsql/client";
import type {
  Category,
  Coupon,
  FaqItem,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from "./types";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "auriva-data")
  : path.join(process.cwd(), "data");

let clientInstance: Client | null = null;
let initPromise: Promise<void> | null = null;

const BOOTSTRAP_VERSION = "v4";
const CACHE_TTL_MS = 30_000;
const LANG_CACHE_TTL_MS = 5 * 60_000;

interface TimedCache<T> {
  value: T;
  expiresAt: number;
}

let settingsCache: TimedCache<StoreSettings> | null = null;
let categoriesCache: TimedCache<Category[]> | null = null;
let productsCache: TimedCache<Product[]> | null = null;
const langCache = new Map<string, TimedCache<"en" | "ur">>();

function getClient(): Client {
  if (clientInstance) return clientInstance;
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl) {
    clientInstance = createClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
  } else if (
    // Cloudflare Workers par local file DB nahi chal sakta (fs available
    // nahi). Wahan TURSO_DATABASE_URL lazmi hai; warna saaf error do taake
    // env var missing honay ka pata foran chal jaye.
    typeof navigator !== "undefined" &&
    navigator.userAgent === "Cloudflare-Workers"
  ) {
    throw new Error(
      "TURSO_DATABASE_URL env var missing hai. Cloudflare Workers par local file database nahi chalta, Turso ki URL aur TURSO_AUTH_TOKEN set karein."
    );
  } else {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const dbFile = path.join(DATA_DIR, "auriva.db").replace(/\\/g, "/");
    clientInstance = createClient({ url: `file:${dbFile}` });
  }
  return clientInstance;
}

async function ensureDb(): Promise<Client> {
  const db = getClient();
  if (!initPromise) {
    initPromise = (async () => {
      // Local SQLite only: wait up to 10s for a lock instead of failing
      // instantly. `next build` prerenders pages in parallel workers that
      // all bootstrap the same local DB file at once (SQLITE_BUSY).
      // Turso (remote) ignores this PRAGMA, so failure here is harmless.
      if (!process.env.TURSO_DATABASE_URL?.trim()) {
        try {
          await db.execute("PRAGMA busy_timeout = 10000");
        } catch {
          // ignore — remote DBs do not support this pragma
        }
      }

      // Retry bootstrap on SQLITE_BUSY: another build worker may be
      // creating/seeding tables right now. Re-checking _schema_version
      // on each attempt means a worker that arrives late skips bootstrap.
      let lastError: unknown = null;
      for (let attempt = 1; attempt <= 8; attempt++) {
        try {
          await bootstrapOnce(db);
          return;
        } catch (err) {
          lastError = err;
          const msg = String((err as Error)?.message || err);
          const code = String((err as { code?: unknown })?.code || "");
          const isBusy =
            code.includes("BUSY") ||
            msg.includes("SQLITE_BUSY") ||
            msg.includes("database is locked");
          if (!isBusy || attempt === 8) throw err;
          await new Promise((r) => setTimeout(r, 200 * attempt));
        }
      }
      throw lastError;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return db;
}

async function bootstrapOnce(db: Client): Promise<void> {
  // Fast-path: skip 20+ schema/seed queries on cold starts once DB is bootstrapped
  let needsBootstrap = true;
  try {
    const check = await db.execute({
      sql: "SELECT value FROM settings WHERE key = '_schema_version' LIMIT 1",
      args: [],
    });
    if (check.rows[0]?.value === BOOTSTRAP_VERSION) {
      needsBootstrap = false;
    }
  } catch {
    needsBootstrap = true;
  }

  if (needsBootstrap) {
    await initSchema(db);
    await seedIfEmpty(db);
    await db.execute({
      sql: "INSERT INTO settings (key, value) VALUES ('_schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      args: [BOOTSTRAP_VERSION],
    });
  }
}

async function initSchema(db: Client) {
  // Use individual execute() calls for Turso compatibility (executeMultiple only works with local SQLite)
  await db.execute(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    product_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category_slug TEXT NOT NULL,
    collection_tag TEXT NOT NULL DEFAULT '',
    suit_type TEXT NOT NULL DEFAULT '3-Piece',
    season TEXT NOT NULL DEFAULT 'Summer',
    color TEXT NOT NULL DEFAULT '',
    price_pkr INTEGER NOT NULL,
    discount_price_pkr INTEGER,
    stock INTEGER NOT NULL DEFAULT 10,
    description TEXT NOT NULL DEFAULT '',
    shirt_fabric TEXT NOT NULL DEFAULT '',
    shirt_dimensions TEXT NOT NULL DEFAULT '',
    trouser_fabric TEXT NOT NULL DEFAULT '',
    dupatta_fabric TEXT NOT NULL DEFAULT '',
    embroidery_details TEXT NOT NULL DEFAULT '',
    print_details TEXT NOT NULL DEFAULT '',
    images_json TEXT NOT NULL DEFAULT '[]',
    is_new_arrival INTEGER NOT NULL DEFAULT 0,
    is_best_seller INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL,
    area TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL,
    postal_code TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery (COD)',
    subtotal_pkr INTEGER NOT NULL,
    shipping_pkr INTEGER NOT NULL,
    discount_pkr INTEGER NOT NULL DEFAULT 0,
    total_pkr INTEGER NOT NULL,
    coupon_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    product_code TEXT NOT NULL,
    price_pkr INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value INTEGER NOT NULL,
    min_order_pkr INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    author_name TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT '',
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    verified_purchase INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS faqs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS login_attempts (
    ip TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    first_try INTEGER NOT NULL,
    locked_until INTEGER NOT NULL DEFAULT 0
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS whatsapp_sessions (
    phone TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS whatsapp_prefs (
    phone TEXT PRIMARY KEY,
    lang TEXT NOT NULL
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS totp_used (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    last_step INTEGER NOT NULL
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS revoked_tokens (
    token_hash TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
  )`);

  await db.execute(`CREATE TABLE IF NOT EXISTS visitor_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    path TEXT NOT NULL DEFAULT '/',
    product_slug TEXT NOT NULL DEFAULT '',
    product_name TEXT NOT NULL DEFAULT '',
    device_type TEXT NOT NULL DEFAULT 'Desktop',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
}

async function seedIfEmpty(db: Client) {
  const catRes = await db.execute("SELECT COUNT(*) as c FROM categories");
  if (Number(catRes.rows[0]?.c || 0) === 0) {
    const cats: InValue[][] = [
      ["3 Piece Suits", "3-piece", "Complete 3-piece ensembles with shirt, trouser, and dupatta.", "/images/cat-3piece.svg", 1],
      ["2 Piece Suits", "2-piece", "Effortless everyday 2-piece shirt and trouser pairings.", "/images/cat-2piece.svg", 2],
      ["Lawn Collection", "lawn", "Breathable, finely woven Pakistani lawn tailored for warm seasons.", "/images/cat-lawn.svg", 3],
      ["Premium Collection", "premium", "Elevated embroidered and jacquard edits for festive occasions.", "/images/cat-premium.svg", 4],
      ["New Arrivals", "new-arrivals", "Latest seasonal drops curated for modern elegance.", "/images/cat-new.svg", 5],
      ["Best Sellers", "best-sellers", "Our most sought-after designs across Pakistan.", "/images/cat-best.svg", 6],
    ];
    for (const c of cats) {
      await db.execute({
        sql: "INSERT OR IGNORE INTO categories (name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)",
        args: c,
      });
    }
  }

  const prodRes = await db.execute("SELECT COUNT(*) as c FROM products");
  if (Number(prodRes.rows[0]?.c || 0) === 0) {
    const seedProducts: InValue[][] = [
      [
        "mahoor-ivory-embroidered-lawn-3pc",
        "AUR-3P-101",
        "Mahoor Ivory Embroidered Lawn",
        "lawn",
        "Signature Summer",
        "3-Piece",
        "Summer",
        "Warm Ivory & Sage",
        5450,
        4850,
        18,
        "Refined warm ivory 3-piece lawn ensemble featuring delicate botanical threadwork and a flowing chiffon dupatta.",
        "Fine Combed Lawn",
        "2.5 Meters",
        "Dyed Cotton Cambric (2.5 Meters)",
        "Crinkle Chiffon Printed Dupatta (2.5 Meters)",
        "Tonal neckline and daman thread embroidery",
        "Subtle botanical motif print",
        JSON.stringify(["/images/prod-mahoor-1.svg", "/images/prod-mahoor-2.svg"]),
        1, 1, 1,
      ],
      [
        "zoya-champagne-jacquard-3pc",
        "AUR-3P-102",
        "Zoya Champagne Jacquard",
        "premium",
        "Festive Edit",
        "3-Piece",
        "All Season",
        "Champagne Beige",
        6950,
        null,
        12,
        "Lustrous champagne self-jacquard shirt paired with a woven organza dupatta for understated festive elegance.",
        "Self-Woven Cotton Jacquard",
        "2.5 Meters",
        "Dyed Cotton Silk Trouser (2.5 Meters)",
        "Woven Zari Organza Dupatta (2.5 Meters)",
        "Delicate embroidered organza border patti",
        "Tone-on-tone geometric jacquard weave",
        JSON.stringify(["/images/prod-zoya-1.svg", "/images/prod-zoya-2.svg"]),
        1, 1, 1,
      ],
      [
        "mehr-sage-printed-lawn-3pc",
        "AUR-3P-103",
        "Mehr Sage Printed Lawn",
        "lawn",
        "Everyday Elegance",
        "3-Piece",
        "Summer",
        "Muted Sage",
        3950,
        3550,
        24,
        "Airy muted sage 3-piece printed lawn crafted for graceful daytime wear with soft contrast borders.",
        "90/70 Pure Lawn",
        "2.5 Meters",
        "Dyed Lawn Trouser (2.5 Meters)",
        "Soft Voile Lawn Dupatta (2.5 Meters)",
        "Unembroidered — clean printed finish",
        "Hand-inspired Mughal floral border print",
        JSON.stringify(["/images/prod-mehr-1.svg", "/images/prod-mehr-2.svg"]),
        1, 0, 1,
      ],
      [
        "noor-espresso-cotton-2pc",
        "AUR-2P-201",
        "Noor Espresso Cotton Suit",
        "2-piece",
        "Minimalist Edit",
        "2-Piece",
        "Spring / Summer",
        "Deep Espresso",
        2950,
        null,
        20,
        "Minimalist deep espresso 2-piece cotton suit designed for effortless tailored silhouettes.",
        "Combed Cotton",
        "2.5 Meters",
        "Matching Combed Cotton Trouser (2.5 Meters)",
        "Not included (2-Piece Suit)",
        "Minimal tonal sleeve motif",
        "Fine micro-geometric print",
        JSON.stringify(["/images/prod-noor-1.svg", "/images/prod-noor-2.svg"]),
        1, 1, 1,
      ],
      [
        "ayra-taupe-festive-chiffon-3pc",
        "AUR-3P-104",
        "Ayra Taupe Festive Chiffon",
        "premium",
        "Eid & Festive",
        "3-Piece",
        "Festive",
        "Warm Taupe",
        7850,
        7200,
        9,
        "Sophisticated warm taupe 3-piece festive suit with intricate resham embroidery and raw silk trouser.",
        "Embroidered Pure Chiffon",
        "2.75 Meters",
        "Dyed Raw Silk Trouser (2.5 Meters)",
        "Embroidered Chiffon Dupatta (2.5 Meters)",
        "Resham and subtle antique zari work on front & sleeves",
        "Solid dyed base with embroidered motifs",
        JSON.stringify(["/images/prod-ayra-1.svg", "/images/prod-ayra-2.svg"]),
        0, 1, 1,
      ],
      [
        "sana-cream-lawn-2pc",
        "AUR-2P-202",
        "Sana Soft Cream Lawn",
        "2-piece",
        "Daily Essentials",
        "2-Piece",
        "Summer",
        "Soft Cream",
        2690,
        2450,
        30,
        "Breathable soft cream 2-piece lawn set ideal for warm afternoons and clean everyday tailoring.",
        "Printed Summer Lawn",
        "2.5 Meters",
        "Dyed Cambric Trouser (2.5 Meters)",
        "Not included (2-Piece Suit)",
        "Unembroidered",
        "Soft paisley and architectural border print",
        JSON.stringify(["/images/prod-sana-1.svg", "/images/prod-sana-2.svg"]),
        0, 0, 0,
      ],
      [
        "hira-sand-embroidered-cambric-3pc",
        "AUR-3P-105",
        "Hira Sand Embroidered Cambric",
        "3-piece",
        "Transitional Edit",
        "3-Piece",
        "All Season",
        "Warm Sand",
        5150,
        null,
        15,
        "Structured warm sand cambric 3-piece suit with a soft silk-blend printed dupatta.",
        "Embroidered Cotton Cambric",
        "2.5 Meters",
        "Dyed Cambric Trouser (2.5 Meters)",
        "Printed Silk-Blend Dupatta (2.5 Meters)",
        "Geometric neckline & sleeve embroidery",
        "Abstract heritage stripe print on dupatta",
        JSON.stringify(["/images/prod-hira-1.svg", "/images/prod-hira-2.svg"]),
        1, 0, 0,
      ],
      [
        "farah-ivory-silk-blend-3pc",
        "AUR-3P-106",
        "Farah Ivory Silk-Lawn",
        "premium",
        "Signature Luxury",
        "3-Piece",
        "Summer / Festive",
        "Ivory & Gold",
        6450,
        5950,
        14,
        "Luminous ivory silk-lawn 3-piece ensemble crafted for intimate gatherings and evening dinners.",
        "Silk-Lawn Blend",
        "2.5 Meters",
        "Dyed Cotton Silk Trouser (2.5 Meters)",
        "Jacquard Silk-Lawn Dupatta (2.5 Meters)",
        "Subtle champagne threadwork on front panel",
        "Minimalist woven border",
        JSON.stringify(["/images/prod-farah-1.svg", "/images/prod-farah-2.svg"]),
        0, 1, 1,
      ],
    ];
    for (const p of seedProducts) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO products (
          slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
          price_pkr, discount_price_pkr, stock, description,
          shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
          embroidery_details, print_details, images_json,
          is_new_arrival, is_best_seller, is_featured
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: p,
      });
    }
  }

  const faqRes = await db.execute("SELECT COUNT(*) as c FROM faqs");
  if (Number(faqRes.rows[0]?.c || 0) === 0) {
    const faqs = [
      ["Are all AURIVA outfits Luxury?", "Yes, AURIVA specializes in premium 2-piece and 3-piece women's suits so you can tailor each ensemble to your exact fit."],
      ["How long does delivery take across Pakistan?", "Orders are dispatched after quality inspection. Delivery typically takes 2–4 working days in Faisalabad, Lahore, Islamabad, Rawalpindi, and Karachi, and 3–5 working days nationwide."],
      ["What payment methods are accepted?", "We offer Cash on Delivery (COD) across Pakistan, along with Bank Transfer, Easypaisa, and JazzCash."],
      ["What is your return and exchange policy?", "Unopened, unused fabric in its original packaging can be exchanged or returned within 7 days of delivery."],
    ];
    for (let i = 0; i < faqs.length; i += 1) {
      await db.execute({
        sql: "INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)",
        args: [faqs[i][0], faqs[i][1], i + 1],
      });
    }
  }

  const couponRes = await db.execute("SELECT COUNT(*) as c FROM coupons");
  if (Number(couponRes.rows[0]?.c || 0) === 0) {
    await db.execute({
      sql: "INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_order_pkr, active) VALUES (?, ?, ?, ?, ?)",
      args: ["AURIVA10", "percent", 10, 3000, 1],
    });
  }

  const settingRes = await db.execute("SELECT COUNT(*) as c FROM settings");
  if (Number(settingRes.rows[0]?.c || 0) === 0) {
    const defaults: Record<string, string> = {
      announcement_text: "Complimentary Delivery on Orders Above PKR 6,000",
      announcement_enabled: "true",
      hero_title: "Elegance in Every Thread.",
      hero_subtitle: "Discover timeless Pakistani fashion, thoughtfully curated for the woman who appreciates beauty in every detail.",
      campaign_title: "Your Style. Your Story. Your AURIVA.",
      whatsapp_number: "923060446659",
      default_shipping_pkr: "250",
      free_shipping_threshold_pkr: "6000",
      city_shipping_json: JSON.stringify({
        Faisalabad: 150,
        Lahore: 200,
        Islamabad: 220,
        Rawalpindi: 220,
        Karachi: 250,
        "Other Cities": 300,
      }),
      payment_methods_json: JSON.stringify([
        "Cash on Delivery (COD)",
        "Bank Deposit",
        "Easypaisa",
        "JazzCash",
      ]),
      return_policy_text:
        "At AURIVA, every ensemble is carefully inspected before dispatch. If you receive a damaged or incorrect article, you may request an exchange or return within 7 days of delivery, provided the fabric is unwashed, Luxury, and in its original packaging with tags intact.",
      shipping_policy_text:
        "AURIVA delivers nationwide across Pakistan, including Faisalabad, Lahore, Islamabad, Rawalpindi, Karachi, and all major cities. Standard delivery takes 2–4 working days for major hubs and 3–5 working days for other cities. Orders above PKR 6,000 qualify for complimentary shipping.",
    };
    for (const [k, v] of Object.entries(defaults)) {
      await db.execute({ sql: "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", args: [k, v] });
    }
  }

  // Ensure WELCOME10 is enabled alongside AURIVA10
  await db.execute({
    sql: "INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_order_pkr, active) VALUES (?, ?, ?, ?, ?)",
    args: ["WELCOME10", "percent", 10, 3000, 1],
  });
  await db.execute({
    sql: "UPDATE coupons SET active = 1 WHERE UPPER(code) = 'WELCOME10'",
    args: [],
  });

  // Fix Sana slug from linen to lawn if present in existing DB
  await db.execute({
    sql: "UPDATE products SET slug = 'sana-cream-lawn-2pc' WHERE slug = 'sana-cream-linen-2pc'",
    args: [],
  });
  await db.execute({
    sql: "UPDATE settings SET value = ? WHERE key = 'whatsapp_number' AND value IN ('923001234567', '923052837483')",
    args: ["923060446659"],
  });
  await db.execute({
    sql: "INSERT OR IGNORE INTO settings (key, value) VALUES ('instagram_url', ?)",
    args: ["https://www.instagram.com/store.auriva"],
  });
  await db.execute({
    sql: "INSERT OR IGNORE INTO settings (key, value) VALUES ('facebook_url', ?)",
    args: ["https://www.facebook.com/store.auriva"],
  });
  await db.execute({
    sql: "UPDATE settings SET value = ? WHERE key = 'instagram_url' AND value = 'https://instagram.com/aurivaofficial'",
    args: ["https://www.instagram.com/store.auriva"],
  });
  await db.execute({
    sql: "UPDATE settings SET value = ? WHERE key = 'facebook_url' AND value = 'https://facebook.com/aurivaofficial'",
    args: ["https://www.facebook.com/store.auriva"],
  });

  // Remove any invalid-email test contact messages from earlier audits
  await db.execute("DELETE FROM contact_messages WHERE email != '' AND email NOT LIKE '%@%.%'");

  // Fix UTF-8 mojibake in existing DB rows (em-dash, en-dash)
  await db.batch(
    [
      "UPDATE products SET embroidery_details = REPLACE(embroidery_details, 'â€”', '—') WHERE embroidery_details LIKE '%â€”%'",
      "UPDATE faqs SET answer = REPLACE(answer, 'â€“', '–') WHERE answer LIKE '%â€“%'",
      "UPDATE settings SET value = REPLACE(value, 'â€“', '–') WHERE value LIKE '%â€“%'",
    ],
    "write"
  );
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    product_code: String(row.product_code),
    name: String(row.name),
    category_slug: String(row.category_slug),
    collection_tag: String(row.collection_tag),
    suit_type: (row.suit_type as "2-Piece" | "3-Piece") || "3-Piece",
    season: String(row.season),
    color: String(row.color),
    price_pkr: Number(row.price_pkr),
    discount_price_pkr: row.discount_price_pkr === null ? null : Number(row.discount_price_pkr),
    stock: Number(row.stock),
    description: String(row.description),
    shirt_fabric: String(row.shirt_fabric),
    shirt_dimensions: String(row.shirt_dimensions),
    trouser_fabric: String(row.trouser_fabric),
    dupatta_fabric: String(row.dupatta_fabric),
    embroidery_details: String(row.embroidery_details),
    print_details: String(row.print_details),
    images: (JSON.parse(String(row.images_json || "[]")) as unknown[]).map(
      (src, idx) =>
        // Product photos are stored in the DB as data-URI JPEGs. Sending
        // those inline made the homepage ~17 MB. Serve them instead as
        // short URLs: the /api/product-images route decodes the data URI
        // server-side, and next/image then optimizes/caches the bytes.
        // Plain file/SVG URLs pass through unchanged.
        typeof src === "string" && src.startsWith("data:")
          ? `/api/product-images/${String(row.slug)}/${idx}`
          : String(src ?? "")
    ),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_best_seller: Boolean(row.is_best_seller),
    is_featured: Boolean(row.is_featured),
    created_at: String(row.created_at),
  };
}

export async function getCategories(): Promise<Category[]> {
  if (categoriesCache && Date.now() < categoriesCache.expiresAt) {
    return categoriesCache.value;
  }
  const db = await ensureDb();
  const res = await db.execute("SELECT * FROM categories ORDER BY sort_order ASC, id ASC");
  const rows = res.rows as unknown as Category[];
  categoriesCache = { value: rows, expiresAt: Date.now() + 60_000 };
  return rows;
}

export async function getProductByCode(code: string): Promise<Product | null> {
  const all = await getProducts();
  const target = code.trim().toLowerCase();
  return all.find((p) => p.product_code.toLowerCase() === target) || null;
}

async function getAllProductsCached(): Promise<Product[]> {
  if (productsCache && Date.now() < productsCache.expiresAt) {
    return productsCache.value;
  }
  const db = await ensureDb();
  const res = await db.execute("SELECT * FROM products ORDER BY id DESC");
  const rows = (res.rows as unknown as Record<string, unknown>[]).map(mapProduct);
  productsCache = { value: rows, expiresAt: Date.now() + CACHE_TTL_MS };
  return rows;
}

export async function getProducts(filters?: {
  category?: string;
  suitType?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  onlyNew?: boolean;
  onlyBest?: boolean;
}): Promise<Product[]> {
  let list = [...(await getAllProductsCached())];

  if (filters?.onlyNew) list = list.filter((p) => p.is_new_arrival);
  if (filters?.onlyBest) list = list.filter((p) => p.is_best_seller);
  if (filters?.category && filters.category !== "all") {
    if (filters.category === "new-arrivals") list = list.filter((p) => p.is_new_arrival);
    else if (filters.category === "best-sellers") list = list.filter((p) => p.is_best_seller);
    else if (filters.category === "2-piece") list = list.filter((p) => p.suit_type === "2-Piece");
    else if (filters.category === "3-piece") list = list.filter((p) => p.suit_type === "3-Piece");
    else list = list.filter((p) => p.category_slug === filters.category);
  }
  if (filters?.suitType) {
    list = list.filter((p) => p.suit_type === filters.suitType);
  }
  if (filters?.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.product_code.toLowerCase().includes(q) ||
        p.shirt_fabric.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q)
    );
  }
  if (filters?.minPrice !== undefined) {
    list = list.filter((p) => (p.discount_price_pkr ?? p.price_pkr) >= filters.minPrice!);
  }
  if (filters?.maxPrice !== undefined) {
    list = list.filter((p) => (p.discount_price_pkr ?? p.price_pkr) <= filters.maxPrice!);
  }
  if (filters?.sort === "price-asc") {
    list.sort((a, b) => (a.discount_price_pkr ?? a.price_pkr) - (b.discount_price_pkr ?? b.price_pkr));
  } else if (filters?.sort === "price-desc") {
    list.sort((a, b) => (b.discount_price_pkr ?? b.price_pkr) - (a.discount_price_pkr ?? a.price_pkr));
  }
  return list;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await getProducts();
  return all.find((p) => p.slug === slug) || null;
}

/**
 * Raw image bytes for one product photo, for the /api/product-images route.
 * Reads images_json directly (getProducts/mapProduct already replaced
 * data URIs with API URLs, so it cannot supply the original bytes).
 * Returns null for anything that is not a data-URI image in the DB.
 */
export async function getProductImageDataBySlug(
  slug: string,
  index: number
): Promise<{ mime: string; buffer: Buffer } | null> {
  if (!/^[a-z0-9-]{1,150}$/.test(slug)) return null;
  if (!Number.isInteger(index) || index < 0 || index > 20) return null;
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT images_json FROM products WHERE slug = ?",
    args: [slug],
  });
  const row = res.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!row) return null;
  let images: unknown;
  try {
    images = JSON.parse(String(row.images_json || "[]"));
  } catch {
    return null;
  }
  if (!Array.isArray(images)) return null;
  const src = images[index];
  if (typeof src !== "string") return null;
  const cleaned = src.replace(/\s+/g, "");
  const match = cleaned.match(
    /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) return null;
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > 5_000_000) return null;
  return { mime: match[1], buffer };
}

export async function createProduct(input: Omit<Product, "id" | "created_at">): Promise<Product> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `INSERT INTO products (
      slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
      price_pkr, discount_price_pkr, stock, description,
      shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
      embroidery_details, print_details, images_json,
      is_new_arrival, is_best_seller, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.slug,
      input.product_code,
      input.name,
      input.category_slug,
      input.collection_tag,
      input.suit_type,
      input.season,
      input.color,
      input.price_pkr,
      input.discount_price_pkr,
      input.stock,
      input.description,
      input.shirt_fabric,
      input.shirt_dimensions,
      input.trouser_fabric,
      input.dupatta_fabric,
      input.embroidery_details,
      input.print_details,
      JSON.stringify(input.images),
      input.is_new_arrival ? 1 : 0,
      input.is_best_seller ? 1 : 0,
      input.is_featured ? 1 : 0,
    ],
  });
  const rowRes = await db.execute({ sql: "SELECT * FROM products WHERE id = ?", args: [Number(res.lastInsertRowid)] });
  productsCache = null;
  return mapProduct(rowRes.rows[0] as unknown as Record<string, unknown>);
}

export async function updateProduct(id: number, input: Partial<Omit<Product, "id" | "created_at">>): Promise<Product | null> {
  const db = await ensureDb();
  const existingRes = await db.execute({ sql: "SELECT * FROM products WHERE id = ?", args: [id] });
  const existing = existingRes.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!existing) return null;
  const current = mapProduct(existing);
  const merged = { ...current, ...input };
  await db.execute({
    sql: `UPDATE products SET
      slug = ?, product_code = ?, name = ?, category_slug = ?, collection_tag = ?,
      suit_type = ?, season = ?, color = ?, price_pkr = ?, discount_price_pkr = ?,
      stock = ?, description = ?, shirt_fabric = ?, shirt_dimensions = ?,
      trouser_fabric = ?, dupatta_fabric = ?, embroidery_details = ?, print_details = ?,
      images_json = ?, is_new_arrival = ?, is_best_seller = ?, is_featured = ?,
      updated_at = datetime('now')
    WHERE id = ?`,
    args: [
      merged.slug,
      merged.product_code,
      merged.name,
      merged.category_slug,
      merged.collection_tag,
      merged.suit_type,
      merged.season,
      merged.color,
      merged.price_pkr,
      merged.discount_price_pkr,
      merged.stock,
      merged.description,
      merged.shirt_fabric,
      merged.shirt_dimensions,
      merged.trouser_fabric,
      merged.dupatta_fabric,
      merged.embroidery_details,
      merged.print_details,
      JSON.stringify(merged.images),
      merged.is_new_arrival ? 1 : 0,
      merged.is_best_seller ? 1 : 0,
      merged.is_featured ? 1 : 0,
      id,
    ],
  });
  const updatedRes = await db.execute({ sql: "SELECT * FROM products WHERE id = ?", args: [id] });
  productsCache = null;
  return mapProduct(updatedRes.rows[0] as unknown as Record<string, unknown>);
}

export async function deleteProduct(id: number): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({ sql: "DELETE FROM products WHERE id = ?", args: [id] });
  productsCache = null;
  return res.rowsAffected > 0;
}

export async function getSettings(): Promise<StoreSettings> {
  if (settingsCache && Date.now() < settingsCache.expiresAt) {
    return settingsCache.value;
  }
  const db = await ensureDb();
  const res = await db.execute("SELECT key, value FROM settings");
  const map: Record<string, string> = {};
  for (const r of res.rows) {
    map[String(r.key)] = String(r.value);
  }
  const settings: StoreSettings = {
    announcement_text: map.announcement_text || "Complimentary Delivery on Selected Orders",
    announcement_enabled: map.announcement_enabled !== "false",
    hero_title: map.hero_title || "Elegance in Every Thread.",
    hero_subtitle: map.hero_subtitle || "",
    campaign_title: map.campaign_title || "Your Style. Your Story. Your AURIVA.",
    whatsapp_number: map.whatsapp_number || "923060446659",
    default_shipping_pkr: Number(map.default_shipping_pkr || 250),
    free_shipping_threshold_pkr: Number(map.free_shipping_threshold_pkr || 6000),
    city_shipping: JSON.parse(map.city_shipping_json || "{}"),
    payment_methods: JSON.parse(map.payment_methods_json || '["Cash on Delivery (COD)"]'),
    return_policy_text: map.return_policy_text || "",
    shipping_policy_text: map.shipping_policy_text || "",
    jazzcash_title: map.jazzcash_title || "",
    jazzcash_number: map.jazzcash_number || "0305-2837483",
    easypaisa_title: map.easypaisa_title || "",
    easypaisa_number: map.easypaisa_number || "0305-2837483",
    bank_name: map.bank_name || "",
    bank_account_title: map.bank_account_title || "",
    bank_account_number: map.bank_account_number || "",
    payment_qr_url: map.payment_qr_url || "",
    cod_instructions: map.cod_instructions || "Pay the rider when your order arrives. No advance required.",
    instagram_url: map.instagram_url ?? "https://www.instagram.com/store.auriva",
    facebook_url: map.facebook_url ?? "https://www.facebook.com/store.auriva",
    tiktok_url: map.tiktok_url ?? "https://tiktok.com/@aurivaofficial",
    store_theme: map.store_theme || "ivory-espresso",
  };
  settingsCache = { value: settings, expiresAt: Date.now() + CACHE_TTL_MS };
  return settings;
}

export async function updateSettings(partial: Partial<Record<string, string>>): Promise<StoreSettings> {
  const db = await ensureDb();
  const statements = Object.entries(partial)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ({
      sql: "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      args: [k, v as string],
    }));
  if (statements.length) {
    await db.batch(statements, "write");
  }
  settingsCache = null;
  return getSettings();
}

export async function getFaqs(): Promise<FaqItem[]> {
  const db = await ensureDb();
  const res = await db.execute("SELECT * FROM faqs ORDER BY sort_order ASC, id ASC");
  return res.rows as unknown as FaqItem[];
}

export async function upsertFaq(id: number | null, question: string, answer: string): Promise<FaqItem[]> {
  const db = await ensureDb();
  if (id) {
    await db.execute({ sql: "UPDATE faqs SET question = ?, answer = ? WHERE id = ?", args: [question, answer, id] });
  } else {
    await db.execute({ sql: "INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, 99)", args: [question, answer] });
  }
  return getFaqs();
}

export async function deleteFaq(id: number): Promise<FaqItem[]> {
  const db = await ensureDb();
  await db.execute({ sql: "DELETE FROM faqs WHERE id = ?", args: [id] });
  return getFaqs();
}

export async function getCoupons(): Promise<Coupon[]> {
  const db = await ensureDb();
  const res = await db.execute("SELECT * FROM coupons ORDER BY id DESC");
  return res.rows.map((r) => ({
    id: Number(r.id),
    code: String(r.code),
    discount_type: (r.discount_type as "percent" | "fixed") || "percent",
    discount_value: Number(r.discount_value),
    min_order_pkr: Number(r.min_order_pkr),
    active: Boolean(r.active),
  }));
}

export async function validateCoupon(
  code: string,
  subtotalPkr: number
): Promise<{ valid: boolean; discountPkr: number; message: string }> {
  const db = await ensureDb();
  if (!Number.isFinite(subtotalPkr) || subtotalPkr <= 0) {
    return { valid: false, discountPkr: 0, message: "Invalid order subtotal." };
  }
  const res = await db.execute({
    sql: "SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1",
    args: [code.trim()],
  });
  const row = res.rows[0];
  if (!row) return { valid: false, discountPkr: 0, message: "Invalid or expired coupon code." };
  const minOrder = Number(row.min_order_pkr || 0);
  if (subtotalPkr < minOrder) {
    return { valid: false, discountPkr: 0, message: `Minimum order of PKR ${minOrder.toLocaleString()} required.` };
  }
  const value = Number(row.discount_value);
  const rawDiscount =
    row.discount_type === "percent" ? Math.round((subtotalPkr * value) / 100) : Math.min(value, subtotalPkr);
  const MAX_COUPON_DISCOUNT_PKR = 5000;
  const discount = Math.min(rawDiscount, MAX_COUPON_DISCOUNT_PKR, subtotalPkr);
  return { valid: true, discountPkr: discount, message: `Coupon applied (-PKR ${discount.toLocaleString()})` };
}

export async function createCoupon(
  code: string,
  discountType: "percent" | "fixed",
  discountValue: number,
  minOrderPkr: number
): Promise<Coupon[]> {
  const db = await ensureDb();
  await db.execute({
    sql: "INSERT INTO coupons (code, discount_type, discount_value, min_order_pkr, active) VALUES (?, ?, ?, ?, 1)",
    args: [code.trim().toUpperCase(), discountType, discountValue, minOrderPkr],
  });
  return getCoupons();
}

export async function deleteCoupon(id: number): Promise<Coupon[]> {
  const db = await ensureDb();
  await db.execute({ sql: "DELETE FROM coupons WHERE id = ?", args: [id] });
  return getCoupons();
}

export async function createOrder(input: {
  customer_name: string;
  phone: string;
  email?: string;
  city: string;
  area?: string;
  address: string;
  postal_code?: string;
  payment_method: string;
  coupon_code?: string;
  notes?: string;
  items: { product_id: number; quantity: number }[];
}): Promise<Order> {
  const db = await ensureDb();
  const settings = await getSettings();

  if (!input.items.length) {
    throw new Error("Cart is empty.");
  }

  let subtotal = 0;
  const resolvedItems: Omit<OrderItem, "id" | "order_id">[] = [];

  // Aggregate quantities per product to prevent over-ordering via duplicate line items
  const qtyMap: Record<number, number> = {};
  for (const item of input.items) {
    const rawQty = Number(item.quantity);
    if (!Number.isFinite(rawQty) || rawQty < 1) {
      throw new Error("Invalid item quantity.");
    }
    const q = Math.floor(rawQty);
    qtyMap[item.product_id] = (qtyMap[item.product_id] || 0) + q;
  }
  // Validate stock for each distinct product and build resolved items
  for (const [productIdStr, totalQty] of Object.entries(qtyMap)) {
    const productId = Number(productIdStr);
    const rowRes = await db.execute({ sql: "SELECT * FROM products WHERE id = ?", args: [productId] });
    const row = rowRes.rows[0] as unknown as Record<string, unknown> | undefined;
    if (!row) throw new Error(`Product ${productId} not found.`);
    const prod = mapProduct(row);
    if (prod.stock < totalQty) {
      throw new Error(`Insufficient stock for ${prod.name}. Available: ${prod.stock}`);
    }
    const unitPrice = prod.discount_price_pkr ?? prod.price_pkr;
    subtotal += unitPrice * totalQty;
    resolvedItems.push({
      product_id: prod.id,
      product_name: prod.name,
      product_code: prod.product_code,
      price_pkr: unitPrice,
      quantity: totalQty,
      image_url: prod.images[0] || "",
    });
  }

  let discountPkr = 0;
  let appliedCoupon = "";
  if (input.coupon_code) {
    const check = await validateCoupon(input.coupon_code, subtotal);
    if (check.valid) {
      discountPkr = check.discountPkr;
      appliedCoupon = input.coupon_code.trim().toUpperCase();
    }
  }

  const cityRate = settings.city_shipping[input.city] ?? settings.default_shipping_pkr;
  const shippingPkr = subtotal >= settings.free_shipping_threshold_pkr ? 0 : cityRate;
  const totalPkr = Math.max(0, subtotal - discountPkr + shippingPkr);
  const randSuffix = Math.floor(10 + Math.random() * 90);
  const orderNumber = `AUR-${Date.now().toString().slice(-4)}${randSuffix}`;

  const res = await db.execute({
    sql: `INSERT INTO orders (
      order_number, customer_name, phone, email, city, area, address, postal_code,
      payment_method, subtotal_pkr, shipping_pkr, discount_pkr, total_pkr, coupon_code, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)`,
    args: [
      orderNumber,
      input.customer_name,
      input.phone,
      input.email || "",
      input.city,
      input.area || "",
      input.address,
      input.postal_code || "",
      input.payment_method,
      subtotal,
      shippingPkr,
      discountPkr,
      totalPkr,
      appliedCoupon,
      input.notes || "",
    ],
  });

  const orderId = Number(res.lastInsertRowid);
  const itemStatements = resolvedItems.flatMap((item) => [
    {
      sql: `INSERT INTO order_items (order_id, product_id, product_name, product_code, price_pkr, quantity, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [orderId, item.product_id, item.product_name, item.product_code, item.price_pkr, item.quantity, item.image_url],
    },
    {
      sql: "UPDATE products SET stock = MAX(0, stock - ?), updated_at = datetime('now') WHERE id = ?",
      args: [item.quantity, item.product_id],
    },
  ]);
  if (itemStatements.length) {
    await db.batch(itemStatements, "write");
  }
  productsCache = null;

  return (await getOrderByNumber(orderNumber))!;
}

export async function getOrders(): Promise<Order[]> {
  const db = await ensureDb();
  const ordersRes = await db.execute("SELECT * FROM orders ORDER BY id DESC");
  const itemsRes = await db.execute("SELECT * FROM order_items");
  const orders = ordersRes.rows as unknown as Order[];
  const items = itemsRes.rows as unknown as OrderItem[];
  return orders.map((o) => ({
    ...o,
    items: items.filter((i) => Number(i.order_id) === Number(o.id)),
  }));
}

export async function getPendingOrderAlerts(): Promise<{
  pendingCount: number;
  latest: { order_number: string; customer_name: string; city: string; total_pkr: number; created_at: string }[];
}> {
  const db = await ensureDb();
  const countRes = await db.execute(
    "SELECT COUNT(*) as c FROM orders WHERE status = 'Pending'"
  );
  const latestRes = await db.execute(
    "SELECT order_number, customer_name, city, total_pkr, created_at FROM orders WHERE status = 'Pending' ORDER BY id DESC LIMIT 5"
  );
  return {
    pendingCount: Number((countRes.rows[0] as Record<string, unknown>)?.c || 0),
    latest: latestRes.rows as unknown as {
      order_number: string;
      customer_name: string;
      city: string;
      total_pkr: number;
      created_at: string;
    }[],
  };
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)",
    args: [orderNumber.trim()],
  });
  const order = res.rows[0] as unknown as Order | undefined;
  if (!order) return null;
  const itemsRes = await db.execute({ sql: "SELECT * FROM order_items WHERE order_id = ?", args: [Number(order.id)] });
  return { ...order, items: itemsRes.rows as unknown as OrderItem[] };
}

export async function getOrdersByPhone(phone: string): Promise<Order[]> {
  const normalized = phone.replace(/\D/g, "").slice(-10);
  if (!normalized) return [];
  const all = await getOrders();
  return all.filter((o) => o.phone.replace(/\D/g, "").endsWith(normalized));
}

const STOCK_RESTORE_STATUSES = new Set<OrderStatus>(["Cancelled", "Returned"]);

export async function updateOrderStatus(id: number, status: OrderStatus): Promise<Order | null> {
  const db = await ensureDb();
  const prevRes = await db.execute({ sql: "SELECT status FROM orders WHERE id = ?", args: [id] });
  const prevRow = prevRes.rows[0];
  if (!prevRow) return null;
  const prevStatus = String(prevRow.status) as OrderStatus;

  await db.execute({ sql: "UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?", args: [status, id] });
  const res = await db.execute({ sql: "SELECT * FROM orders WHERE id = ?", args: [id] });
  const row = res.rows[0] as unknown as Order | undefined;
  if (!row) return null;

  const itemsRes = await db.execute({ sql: "SELECT * FROM order_items WHERE order_id = ?", args: [id] });
  const items = itemsRes.rows as unknown as OrderItem[];

  // Restore stock when an active order is Cancelled or Returned; re-deduct if reactivated
  const wasRestored = STOCK_RESTORE_STATUSES.has(prevStatus);
  const nowRestored = STOCK_RESTORE_STATUSES.has(status);
  if (!wasRestored && nowRestored) {
    for (const item of items) {
      await db.execute({
        sql: "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?",
        args: [Number(item.quantity), Number(item.product_id)],
      });
    }
    productsCache = null;
  } else if (wasRestored && !nowRestored) {
    for (const item of items) {
      await db.execute({
        sql: "UPDATE products SET stock = MAX(0, stock - ?), updated_at = datetime('now') WHERE id = ?",
        args: [Number(item.quantity), Number(item.product_id)],
      });
    }
    productsCache = null;
  }

  return { ...row, items };
}

// Permanently delete a single order, but ONLY if it is Cancelled.
// Stock was already restored when the order was cancelled, so deleting
// a cancelled order must not touch product stock. The status guard is
// repeated inside the DELETE statements so a status change between the
// check and the delete can never remove a live order.
export async function deleteCancelledOrder(
  id: number
): Promise<"deleted" | "not_found" | "not_cancelled"> {
  const db = await ensureDb();
  const res = await db.execute({ sql: "SELECT status FROM orders WHERE id = ?", args: [id] });
  const row = res.rows[0];
  if (!row) return "not_found";
  if (String(row.status) !== "Cancelled") return "not_cancelled";
  await db.batch(
    [
      {
        sql: "DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE id = ? AND status = 'Cancelled')",
        args: [id],
      },
      { sql: "DELETE FROM orders WHERE id = ? AND status = 'Cancelled'", args: [id] },
    ],
    "write"
  );
  return "deleted";
}

// Permanently delete every Cancelled order (and its items). Returns how
// many orders were deleted. Non-cancelled orders are never touched.
export async function deleteAllCancelledOrders(): Promise<number> {
  const db = await ensureDb();
  const countRes = await db.execute(
    "SELECT COUNT(*) as c FROM orders WHERE status = 'Cancelled'"
  );
  const count = Number((countRes.rows[0] as Record<string, unknown>)?.c || 0);
  if (count === 0) return 0;
  await db.batch(
    [
      "DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE status = 'Cancelled')",
      "DELETE FROM orders WHERE status = 'Cancelled'",
    ],
    "write"
  );
  return count;
}

export async function recordVisitorEvent(input: {
  visitorId: string;
  eventType: "pageview" | "product_view" | "add_to_cart" | "wishlist" | "checkout_start";
  path: string;
  productSlug?: string;
  productName?: string;
  deviceType?: string;
}): Promise<void> {
  const db = await ensureDb();
  await db.execute({
    sql: `INSERT INTO visitor_events (visitor_id, event_type, path, product_slug, product_name, device_type)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [
      input.visitorId.slice(0, 64),
      input.eventType,
      input.path.slice(0, 200),
      (input.productSlug || "").slice(0, 120),
      (input.productName || "").slice(0, 160),
      input.deviceType === "Mobile" ? "Mobile" : "Desktop",
    ],
  });
}

export async function getAdminAnalytics() {
  const db = await ensureDb();
  const statsRes = await db.execute(`
    SELECT
      COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN 1 ELSE 0 END), 0) as totalOrders,
      COALESCE(SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END), 0) as cancelledOrders,
      COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Returned') THEN total_pkr ELSE 0 END), 0) as totalRevenue,
      COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) as pendingOrders,
      COALESCE(SUM(CASE WHEN status = 'Processing' THEN 1 ELSE 0 END), 0) as processingOrders
    FROM orders
  `);
  const stats = statsRes.rows[0] || {};

  const bestRes = await db.execute(`
    SELECT oi.product_name, oi.product_code, SUM(oi.quantity) as units_sold, SUM(oi.price_pkr * oi.quantity) as revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status NOT IN ('Cancelled', 'Returned')
    GROUP BY oi.product_id, oi.product_name, oi.product_code
    ORDER BY units_sold DESC
    LIMIT 5
  `);

  let vs: Record<string, unknown> = {};
  let topInterestedRows: Record<string, unknown>[] = [];
  let topPagesRows: Record<string, unknown>[] = [];
  let recentRows: Record<string, unknown>[] = [];

  try {
    const visitorSummaryRes = await db.execute(`
      SELECT
        COALESCE(SUM(CASE WHEN event_type = 'pageview' THEN 1 ELSE 0 END), 0) as totalPageViews,
        COUNT(DISTINCT visitor_id) as uniqueVisitors,
        COUNT(DISTINCT CASE WHEN date(created_at) = date('now') THEN visitor_id END) as todayVisitors,
        COALESCE(SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END), 0) as totalCartInterests,
        COALESCE(SUM(CASE WHEN event_type = 'wishlist' THEN 1 ELSE 0 END), 0) as totalWishlistInterests
      FROM visitor_events
    `);
    vs = (visitorSummaryRes.rows[0] as Record<string, unknown>) || {};

    const topInterestedRes = await db.execute(`
      SELECT
        product_name,
        product_slug,
        COALESCE(SUM(CASE WHEN event_type = 'product_view' THEN 1 ELSE 0 END), 0) as views,
        COALESCE(SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END), 0) as add_to_carts,
        COALESCE(SUM(CASE WHEN event_type = 'wishlist' THEN 1 ELSE 0 END), 0) as wishlists
      FROM visitor_events
      WHERE product_name != ''
      GROUP BY product_slug, product_name
      ORDER BY (
        COALESCE(SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END), 0) * 3 +
        COALESCE(SUM(CASE WHEN event_type = 'wishlist' THEN 1 ELSE 0 END), 0) * 2 +
        COALESCE(SUM(CASE WHEN event_type = 'product_view' THEN 1 ELSE 0 END), 0)
      ) DESC
      LIMIT 8
    `);
    topInterestedRows = topInterestedRes.rows as unknown as Record<string, unknown>[];

    const topPagesRes = await db.execute(`
      SELECT
        path,
        COUNT(*) as views,
        COUNT(DISTINCT visitor_id) as unique_visitors
      FROM visitor_events
      WHERE event_type = 'pageview'
      GROUP BY path
      ORDER BY views DESC
      LIMIT 6
    `);
    topPagesRows = topPagesRes.rows as unknown as Record<string, unknown>[];

    const recentRes = await db.execute(`
      SELECT visitor_id, event_type, path, product_name, device_type, created_at
      FROM visitor_events
      ORDER BY id DESC
      LIMIT 15
    `);
    recentRows = recentRes.rows as unknown as Record<string, unknown>[];
  } catch (err) {
    console.error("Visitor analytics query failed:", err);
  }

  return {
    totalOrders: Number(stats.totalOrders || 0),
    cancelledOrders: Number(stats.cancelledOrders || 0),
    totalRevenue: Number(stats.totalRevenue || 0),
    pendingOrders: Number(stats.pendingOrders || 0),
    processingOrders: Number(stats.processingOrders || 0),
    bestSelling: bestRes.rows.map((r) => ({
      product_name: String(r.product_name),
      product_code: String(r.product_code),
      units_sold: Number(r.units_sold),
      revenue: Number(r.revenue),
    })),
    visitorStats: {
      totalPageViews: Number(vs.totalPageViews || 0),
      uniqueVisitors: Number(vs.uniqueVisitors || 0),
      todayVisitors: Number(vs.todayVisitors || 0),
      totalCartInterests: Number(vs.totalCartInterests || 0),
      totalWishlistInterests: Number(vs.totalWishlistInterests || 0),
    },
    topInterestedProducts: topInterestedRows.map((r) => ({
      product_name: String(r.product_name),
      product_slug: String(r.product_slug),
      views: Number(r.views || 0),
      add_to_carts: Number(r.add_to_carts || 0),
      wishlists: Number(r.wishlists || 0),
    })),
    topPages: topPagesRows.map((r) => ({
      path: String(r.path),
      views: Number(r.views || 0),
      unique_visitors: Number(r.unique_visitors || 0),
    })),
    recentActivity: recentRows.map((r) => ({
      visitor_id: String(r.visitor_id),
      event_type: String(r.event_type),
      path: String(r.path),
      product_name: String(r.product_name),
      device_type: String(r.device_type),
      created_at: String(r.created_at),
    })),
  };
}

export async function getReviewsByProduct(productId: number): Promise<Review[]> {
  const db = await ensureDb();
  const res = await db.execute({ sql: "SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC", args: [productId] });
  return res.rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    author_name: String(r.author_name),
    city: String(r.city),
    rating: Number(r.rating),
    comment: String(r.comment),
    verified_purchase: Boolean(r.verified_purchase),
    created_at: String(r.created_at),
  }));
}

export async function addNewsletterSubscriber(email: string): Promise<{ ok: boolean }> {
  const db = await ensureDb();
  await db.execute({ sql: "INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)", args: [email.trim().toLowerCase()] });
  return { ok: true };
}

export async function getNewsletterSubscribers(): Promise<{ id: number; email: string; created_at: string }[]> {
  const db = await ensureDb();
  const res = await db.execute("SELECT * FROM newsletter_subscribers ORDER BY id DESC");
  return res.rows as unknown as { id: number; email: string; created_at: string }[];
}

export async function addContactMessage(input: { name: string; email?: string; phone?: string; subject?: string; message: string }) {
  const db = await ensureDb();
  await db.execute({
    sql: "INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)",
    args: [input.name, input.email || "", input.phone || "", input.subject || "", input.message],
  });
  return { ok: true };
}

const LOGIN_MAX_ATTEMPTS = 4;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCKOUT_MS = 30 * 60 * 1000;

export async function checkLoginRateLimit(ip: string): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const db = await ensureDb();
  const now = Date.now();
  const res = await db.execute({ sql: "SELECT count, first_try, locked_until FROM login_attempts WHERE ip = ?", args: [ip] });
  const row = res.rows[0];
  if (!row) return { allowed: true, retryAfterSec: 0 };

  const lockedUntil = Number(row.locked_until || 0);
  if (lockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((lockedUntil - now) / 1000) };
  }

  const firstTry = Number(row.first_try || 0);
  if (now - firstTry > LOGIN_WINDOW_MS) {
    await db.execute({ sql: "DELETE FROM login_attempts WHERE ip = ?", args: [ip] });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (Number(row.count || 0) >= LOGIN_MAX_ATTEMPTS) {
    const newLock = now + LOGIN_LOCKOUT_MS;
    await db.execute({ sql: "UPDATE login_attempts SET locked_until = ? WHERE ip = ?", args: [newLock, ip] });
    return { allowed: false, retryAfterSec: Math.ceil(LOGIN_LOCKOUT_MS / 1000) };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function recordLoginFailure(ip: string): Promise<void> {
  const db = await ensureDb();
  const now = Date.now();
  const res = await db.execute({ sql: "SELECT count, first_try FROM login_attempts WHERE ip = ?", args: [ip] });
  const row = res.rows[0];
  if (!row || now - Number(row.first_try || 0) > LOGIN_WINDOW_MS) {
    await db.execute({
      sql: "INSERT INTO login_attempts (ip, count, first_try, locked_until) VALUES (?, 1, ?, 0) ON CONFLICT(ip) DO UPDATE SET count = 1, first_try = excluded.first_try, locked_until = 0",
      args: [ip, now],
    });
    return;
  }
  const nextCount = Number(row.count || 0) + 1;
  const lockedUntil = nextCount >= LOGIN_MAX_ATTEMPTS ? now + LOGIN_LOCKOUT_MS : 0;
  await db.execute({
    sql: "UPDATE login_attempts SET count = ?, locked_until = ? WHERE ip = ?",
    args: [nextCount, lockedUntil, ip],
  });
}

export async function clearLoginAttempts(ip: string): Promise<void> {
  const db = await ensureDb();
  await db.execute({ sql: "DELETE FROM login_attempts WHERE ip = ?", args: [ip] });
}

export async function getWhatsAppSession(phone: string): Promise<string | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT data, updated_at FROM whatsapp_sessions WHERE phone = ?",
    args: [phone],
  });
  const row = res.rows[0];
  if (!row) return null;
  const TTL_MS = 30 * 60 * 1000;
  if (Date.now() - Number(row.updated_at || 0) > TTL_MS) {
    await db.execute({ sql: "DELETE FROM whatsapp_sessions WHERE phone = ?", args: [phone] });
    return null;
  }
  return String(row.data);
}

export async function saveWhatsAppSession(phone: string, data: string): Promise<void> {
  const db = await ensureDb();
  await db.execute({
    sql: "INSERT INTO whatsapp_sessions (phone, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(phone) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
    args: [phone, data, Date.now()],
  });
}

export async function deleteWhatsAppSession(phone: string): Promise<void> {
  const db = await ensureDb();
  await db.execute({ sql: "DELETE FROM whatsapp_sessions WHERE phone = ?", args: [phone] });
}

export async function appendOrderNote(orderNumber: string, extraNote: string): Promise<void> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT notes FROM orders WHERE order_number = ?",
    args: [orderNumber],
  });
  const row = res.rows[0];
  if (!row) return;
  const current = String(row.notes || "").trim();
  const updated = current ? `${current} | ${extraNote}` : extraNote;
  await db.execute({
    sql: "UPDATE orders SET notes = ?, updated_at = CURRENT_TIMESTAMP WHERE order_number = ?",
    args: [updated, orderNumber],
  });
}

export async function getWhatsAppLang(phone: string): Promise<"en" | "ur" | null> {
  const cached = langCache.get(phone);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value;
  }
  const db = await ensureDb();
  const res = await db.execute({ sql: "SELECT lang FROM whatsapp_prefs WHERE phone = ?", args: [phone] });
  const row = res.rows[0];
  if (!row) return null;
  const lang: "en" | "ur" = row.lang === "en" ? "en" : "ur";
  if (langCache.size >= 500) langCache.clear();
  langCache.set(phone, { value: lang, expiresAt: Date.now() + LANG_CACHE_TTL_MS });
  return lang;
}

export async function setWhatsAppLang(phone: string, lang: "en" | "ur"): Promise<void> {
  const db = await ensureDb();
  await db.execute({
    sql: "INSERT INTO whatsapp_prefs (phone, lang) VALUES (?, ?) ON CONFLICT(phone) DO UPDATE SET lang = excluded.lang",
    args: [phone, lang],
  });
  if (langCache.size >= 500) langCache.clear();
  langCache.set(phone, { value: lang, expiresAt: Date.now() + LANG_CACHE_TTL_MS });
}

export async function attachPaymentScreenshotToLatestOrder(
  phone: string,
  mediaId: string
): Promise<string | null> {
  const db = await ensureDb();
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (!digits) return null;
  const res = await db.execute({
    sql: "SELECT order_number, phone, payment_method, status, notes FROM orders WHERE status IN ('Pending', 'Confirmed') ORDER BY id DESC LIMIT 20",
    args: [],
  });
  const candidates = res.rows.filter((r) => {
    const orderDigits = String(r.phone || "").replace(/\D/g, "");
    const method = String(r.payment_method || "").toLowerCase();
    const isCod = method.includes("cod") || method.includes("cash on delivery");
    return orderDigits.endsWith(digits) && !isCod;
  });
  const match =
    candidates.find((r) => !String(r.notes || "").includes("Payment SS received")) || candidates[0];
  if (!match) return null;
  const orderNumber = String(match.order_number);
  const tag = mediaId ? `Payment SS received via WhatsApp [SS_MEDIA:${mediaId}]` : "Payment SS received via WhatsApp";
  await appendOrderNote(orderNumber, tag);
  return orderNumber;
}

export async function getOrdersNeedingPaymentReminder(): Promise<
  { order_number: string; customer_name: string; phone: string; payment_method: string; total_pkr: number }[]
> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT order_number, customer_name, phone, payment_method, total_pkr
          FROM orders
          WHERE status IN ('Pending', 'Confirmed')
            AND LOWER(payment_method) NOT LIKE '%cod%'
            AND LOWER(payment_method) NOT LIKE '%cash on delivery%'
            AND (notes IS NULL OR (notes NOT LIKE '%Payment SS received%' AND notes NOT LIKE '%SS_REMINDER_SENT%'))
            AND created_at <= datetime('now', '-12 hours')
          ORDER BY id ASC
          LIMIT 25`,
    args: [],
  });
  return res.rows.map((r) => ({
    order_number: String(r.order_number),
    customer_name: String(r.customer_name),
    phone: String(r.phone),
    payment_method: String(r.payment_method),
    total_pkr: Number(r.total_pkr),
  }));
}

export async function consumeTotpStep(step: number): Promise<boolean> {
  const db = await ensureDb();
  await db.execute({
    sql: "INSERT OR IGNORE INTO totp_used (id, last_step) VALUES (1, -1)",
    args: [],
  });
  const res = await db.execute({
    sql: "UPDATE totp_used SET last_step = ? WHERE id = 1 AND last_step < ?",
    args: [step, step],
  });
  return res.rowsAffected > 0;
}

export async function revokeAdminTokenHash(tokenHash: string, expiresAt: number): Promise<void> {
  const db = await ensureDb();
  await db.execute({ sql: "DELETE FROM revoked_tokens WHERE expires_at < ?", args: [Date.now()] });
  await db.execute({
    sql: "INSERT OR IGNORE INTO revoked_tokens (token_hash, expires_at) VALUES (?, ?)",
    args: [tokenHash, expiresAt],
  });
}

export async function isAdminTokenHashRevoked(tokenHash: string): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT 1 FROM revoked_tokens WHERE token_hash = ? LIMIT 1",
    args: [tokenHash],
  });
  return res.rows.length > 0;
}
