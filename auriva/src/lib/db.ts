import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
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

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "auriva.db");

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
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
    );

    CREATE TABLE IF NOT EXISTS orders (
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
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      product_code TEXT NOT NULL,
      price_pkr INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL DEFAULT 'percent',
      discount_value INTEGER NOT NULL,
      min_order_pkr INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const catCount = db.prepare("SELECT COUNT(*) as c FROM categories").get() as { c: number };
  if (catCount.c === 0) {
    const insertCat = db.prepare(
      "INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)"
    );
    const cats = [
      ["3 Piece Suits", "3-piece", "Complete unstitched 3-piece ensembles with shirt, trouser, and dupatta.", "/images/cat-3piece.svg", 1],
      ["2 Piece Suits", "2-piece", "Effortless everyday unstitched 2-piece shirt and trouser pairings.", "/images/cat-2piece.svg", 2],
      ["Lawn Collection", "lawn", "Breathable, finely woven Pakistani lawn tailored for warm seasons.", "/images/cat-lawn.svg", 3],
      ["Premium Collection", "premium", "Elevated embroidered and jacquard unstitched edits for festive occasions.", "/images/cat-premium.svg", 4],
      ["New Arrivals", "new-arrivals", "Latest seasonal drops curated for modern elegance.", "/images/cat-new.svg", 5],
      ["Best Sellers", "best-sellers", "Our most sought-after unstitched designs across Pakistan.", "/images/cat-best.svg", 6],
    ];
    for (const c of cats) insertCat.run(...c);
  }

  const prodCount = db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number };
  if (prodCount.c === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (
        slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
        price_pkr, discount_price_pkr, stock, description,
        shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
        embroidery_details, print_details, images_json,
        is_new_arrival, is_best_seller, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedProducts = [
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
        "Refined warm ivory unstitched 3-piece lawn ensemble featuring delicate botanical threadwork and a flowing chiffon dupatta.",
        "Fine Combed Lawn",
        "2.5 Meters (Unstitched)",
        "Dyed Cotton Cambric (2.5 Meters)",
        "Crinkle Chiffon Printed Dupatta (2.5 Meters)",
        "Tonal neckline and daman thread embroidery",
        "Subtle botanical motif print",
        JSON.stringify(["/images/prod-mahoor-1.svg", "/images/prod-mahoor-2.svg"]),
        1,
        1,
        1,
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
        "2.5 Meters (Unstitched)",
        "Dyed Cotton Silk Trouser (2.5 Meters)",
        "Woven Zari Organza Dupatta (2.5 Meters)",
        "Delicate embroidered organza border patti",
        "Tone-on-tone geometric jacquard weave",
        JSON.stringify(["/images/prod-zoya-1.svg", "/images/prod-zoya-2.svg"]),
        1,
        1,
        1,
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
        "2.5 Meters (Unstitched)",
        "Dyed Lawn Trouser (2.5 Meters)",
        "Soft Voile Lawn Dupatta (2.5 Meters)",
        "Unembroidered — clean printed finish",
        "Hand-inspired Mughal floral border print",
        JSON.stringify(["/images/prod-mehr-1.svg", "/images/prod-mehr-2.svg"]),
        1,
        0,
        1,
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
        "Minimalist deep espresso 2-piece unstitched cotton suit designed for effortless tailored silhouettes.",
        "Combed Cotton",
        "2.5 Meters (Unstitched)",
        "Matching Combed Cotton Trouser (2.5 Meters)",
        "Not included (2-Piece Suit)",
        "Minimal tonal sleeve motif",
        "Fine micro-geometric print",
        JSON.stringify(["/images/prod-noor-1.svg", "/images/prod-noor-2.svg"]),
        1,
        1,
        1,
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
        "Sophisticated warm taupe unstitched 3-piece festive suit with intricate resham embroidery and raw silk trouser.",
        "Embroidered Pure Chiffon",
        "2.75 Meters (Unstitched)",
        "Dyed Raw Silk Trouser (2.5 Meters)",
        "Embroidered Chiffon Dupatta (2.5 Meters)",
        "Resham and subtle antique zari work on front & sleeves",
        "Solid dyed base with embroidered motifs",
        JSON.stringify(["/images/prod-ayra-1.svg", "/images/prod-ayra-2.svg"]),
        0,
        1,
        1,
      ],
      [
        "sana-cream-linen-2pc",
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
        "Breathable soft cream 2-piece unstitched lawn set ideal for warm afternoons and clean everyday tailoring.",
        "Printed Summer Lawn",
        "2.5 Meters (Unstitched)",
        "Dyed Cambric Trouser (2.5 Meters)",
        "Not included (2-Piece Suit)",
        "Unembroidered",
        "Soft paisley and architectural border print",
        JSON.stringify(["/images/prod-sana-1.svg", "/images/prod-sana-2.svg"]),
        0,
        0,
        0,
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
        "Structured warm sand cambric 3-piece unstitched suit with a soft silk-blend printed dupatta.",
        "Embroidered Cotton Cambric",
        "2.5 Meters (Unstitched)",
        "Dyed Cambric Trouser (2.5 Meters)",
        "Printed Silk-Blend Dupatta (2.5 Meters)",
        "Geometric neckline & sleeve embroidery",
        "Abstract heritage stripe print on dupatta",
        JSON.stringify(["/images/prod-hira-1.svg", "/images/prod-hira-2.svg"]),
        1,
        0,
        0,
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
        "Luminous ivory silk-lawn 3-piece unstitched ensemble crafted for intimate gatherings and evening dinners.",
        "Silk-Lawn Blend",
        "2.5 Meters (Unstitched)",
        "Dyed Cotton Silk Trouser (2.5 Meters)",
        "Jacquard Silk-Lawn Dupatta (2.5 Meters)",
        "Subtle champagne threadwork on front panel",
        "Minimalist woven border",
        JSON.stringify(["/images/prod-farah-1.svg", "/images/prod-farah-2.svg"]),
        0,
        1,
        1,
      ],
    ];
    for (const p of seedProducts) insertProd.run(...p);
  }

  const faqCount = db.prepare("SELECT COUNT(*) as c FROM faqs").get() as { c: number };
  if (faqCount.c === 0) {
    const insertFaq = db.prepare("INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)");
    const faqs = [
      ["Are all AURIVA outfits unstitched?", "Yes, AURIVA specializes in premium unstitched 2-piece and 3-piece women's suits so you can tailor each ensemble to your exact fit."],
      ["How long does delivery take across Pakistan?", "Orders are dispatched after quality inspection. Delivery typically takes 2–4 working days in Faisalabad, Lahore, Islamabad, Rawalpindi, and Karachi, and 3–5 working days nationwide."],
      ["What payment methods are accepted?", "We offer Cash on Delivery (COD) across Pakistan, along with Bank Transfer, Easypaisa, and JazzCash."],
      ["What is your return and exchange policy?", "Unopened, unused unstitched fabric in its original packaging can be exchanged or returned within 7 days of delivery."],
    ];
    faqs.forEach((f, i) => insertFaq.run(f[0], f[1], i + 1));
  }

  const couponCount = db.prepare("SELECT COUNT(*) as c FROM coupons").get() as { c: number };
  if (couponCount.c === 0) {
    db.prepare(
      "INSERT INTO coupons (code, discount_type, discount_value, min_order_pkr, active) VALUES (?, ?, ?, ?, ?)"
    ).run("AURIVA10", "percent", 10, 3000, 1);
  }

  const settingCount = db.prepare("SELECT COUNT(*) as c FROM settings").get() as { c: number };
  if (settingCount.c === 0) {
    const insertSetting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
    const defaults: Record<string, string> = {
      announcement_text: "Complimentary Delivery on Orders Above PKR 6,000",
      announcement_enabled: "true",
      hero_title: "Elegance in Every Thread.",
      hero_subtitle: "Discover timeless Pakistani fashion, thoughtfully curated for the woman who appreciates beauty in every detail.",
      campaign_title: "Your Style. Your Story. Your AURIVA.",
      whatsapp_number: "923001234567",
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
        "Bank Transfer",
        "Easypaisa",
        "JazzCash",
      ]),
      return_policy_text:
        "At AURIVA, every unstitched ensemble is carefully inspected before dispatch. If you receive a damaged or incorrect article, you may request an exchange or return within 7 days of delivery, provided the fabric is unwashed, unstitched, and in its original packaging with tags intact.",
      shipping_policy_text:
        "AURIVA delivers nationwide across Pakistan, including Faisalabad, Lahore, Islamabad, Rawalpindi, Karachi, and all major cities. Standard delivery takes 2–4 working days for major hubs and 3–5 working days for other cities. Orders above PKR 6,000 qualify for complimentary shipping.",
    };
    for (const [k, v] of Object.entries(defaults)) {
      insertSetting.run(k, v);
    }
  }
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
    images: JSON.parse(String(row.images_json || "[]")),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_best_seller: Boolean(row.is_best_seller),
    is_featured: Boolean(row.is_featured),
    created_at: String(row.created_at),
  };
}

export function getCategories(): Category[] {
  const db = getDb();
  return db.prepare("SELECT * FROM categories ORDER BY sort_order ASC, id ASC").all() as unknown as Category[];
}

export function getProducts(filters?: {
  category?: string;
  suitType?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  onlyNew?: boolean;
  onlyBest?: boolean;
}): Product[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM products ORDER BY id DESC").all() as unknown as Record<string, unknown>[];
  let list = rows.map(mapProduct);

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

export function getProductBySlug(slug: string): Product | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM products WHERE slug = ?").get(slug) as Record<string, unknown> | undefined;
  return row ? mapProduct(row) : null;
}

export function createProduct(input: Omit<Product, "id" | "created_at">): Product {
  const db = getDb();
  const res = db
    .prepare(`
      INSERT INTO products (
        slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
        price_pkr, discount_price_pkr, stock, description,
        shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
        embroidery_details, print_details, images_json,
        is_new_arrival, is_best_seller, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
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
      input.is_featured ? 1 : 0
    );
  const row = db.prepare("SELECT * FROM products WHERE id = ?").get(res.lastInsertRowid) as Record<string, unknown>;
  return mapProduct(row);
}

export function updateProduct(id: number, input: Partial<Omit<Product, "id" | "created_at">>): Product | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existing) return null;
  const current = mapProduct(existing);
  const merged = { ...current, ...input };
  db.prepare(`
    UPDATE products SET
      slug = ?, product_code = ?, name = ?, category_slug = ?, collection_tag = ?,
      suit_type = ?, season = ?, color = ?, price_pkr = ?, discount_price_pkr = ?,
      stock = ?, description = ?, shirt_fabric = ?, shirt_dimensions = ?,
      trouser_fabric = ?, dupatta_fabric = ?, embroidery_details = ?, print_details = ?,
      images_json = ?, is_new_arrival = ?, is_best_seller = ?, is_featured = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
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
    id
  );
  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Record<string, unknown>;
  return mapProduct(updated);
}

export function deleteProduct(id: number): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM products WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

export function getSettings(): StoreSettings {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    announcement_text: map.announcement_text || "Complimentary Delivery on Selected Orders",
    announcement_enabled: map.announcement_enabled !== "false",
    hero_title: map.hero_title || "Elegance in Every Thread.",
    hero_subtitle: map.hero_subtitle || "",
    campaign_title: map.campaign_title || "Your Style. Your Story. Your AURIVA.",
    whatsapp_number: map.whatsapp_number || "923001234567",
    default_shipping_pkr: Number(map.default_shipping_pkr || 250),
    free_shipping_threshold_pkr: Number(map.free_shipping_threshold_pkr || 6000),
    city_shipping: JSON.parse(map.city_shipping_json || "{}"),
    payment_methods: JSON.parse(map.payment_methods_json || '["Cash on Delivery (COD)"]'),
    return_policy_text: map.return_policy_text || "",
    shipping_policy_text: map.shipping_policy_text || "",
  };
}

export function updateSettings(partial: Partial<Record<string, string>>): StoreSettings {
  const db = getDb();
  const stmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  for (const [k, v] of Object.entries(partial)) {
    if (v !== undefined) stmt.run(k, v);
  }
  return getSettings();
}

export function getFaqs(): FaqItem[] {
  const db = getDb();
  return db.prepare("SELECT * FROM faqs ORDER BY sort_order ASC, id ASC").all() as unknown as FaqItem[];
}

export function upsertFaq(id: number | null, question: string, answer: string): FaqItem[] {
  const db = getDb();
  if (id) {
    db.prepare("UPDATE faqs SET question = ?, answer = ? WHERE id = ?").run(question, answer, id);
  } else {
    db.prepare("INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, 99)").run(question, answer);
  }
  return getFaqs();
}

export function deleteFaq(id: number): FaqItem[] {
  const db = getDb();
  db.prepare("DELETE FROM faqs WHERE id = ?").run(id);
  return getFaqs();
}

export function getCoupons(): Coupon[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all() as unknown as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    code: String(r.code),
    discount_type: (r.discount_type as "percent" | "fixed") || "percent",
    discount_value: Number(r.discount_value),
    min_order_pkr: Number(r.min_order_pkr),
    active: Boolean(r.active),
  }));
}

export function validateCoupon(code: string, subtotalPkr: number): { valid: boolean; discountPkr: number; message: string } {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1")
    .get(code.trim()) as Record<string, unknown> | undefined;
  if (!row) return { valid: false, discountPkr: 0, message: "Invalid or expired coupon code." };
  const minOrder = Number(row.min_order_pkr || 0);
  if (subtotalPkr < minOrder) {
    return { valid: false, discountPkr: 0, message: `Minimum order of PKR ${minOrder.toLocaleString()} required.` };
  }
  const value = Number(row.discount_value);
  const discount =
    row.discount_type === "percent" ? Math.round((subtotalPkr * value) / 100) : Math.min(value, subtotalPkr);
  return { valid: true, discountPkr: discount, message: `Coupon applied (-PKR ${discount.toLocaleString()})` };
}

export function createCoupon(code: string, discountType: "percent" | "fixed", discountValue: number, minOrderPkr: number): Coupon[] {
  const db = getDb();
  db.prepare("INSERT INTO coupons (code, discount_type, discount_value, min_order_pkr, active) VALUES (?, ?, ?, ?, 1)").run(
    code.trim().toUpperCase(),
    discountType,
    discountValue,
    minOrderPkr
  );
  return getCoupons();
}

export function deleteCoupon(id: number): Coupon[] {
  const db = getDb();
  db.prepare("DELETE FROM coupons WHERE id = ?").run(id);
  return getCoupons();
}

export function createOrder(input: {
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
}): Order {
  const db = getDb();
  const settings = getSettings();

  if (!input.items.length) {
    throw new Error("Cart is empty.");
  }

  let subtotal = 0;
  const resolvedItems: Omit<OrderItem, "id" | "order_id">[] = [];

  for (const item of input.items) {
    const row = db.prepare("SELECT * FROM products WHERE id = ?").get(item.product_id) as Record<string, unknown> | undefined;
    if (!row) throw new Error(`Product ${item.product_id} not found.`);
    const prod = mapProduct(row);
    const qty = Math.max(1, Math.floor(item.quantity));
    const unitPrice = prod.discount_price_pkr ?? prod.price_pkr;
    subtotal += unitPrice * qty;
    resolvedItems.push({
      product_id: prod.id,
      product_name: prod.name,
      product_code: prod.product_code,
      price_pkr: unitPrice,
      quantity: qty,
      image_url: prod.images[0] || "",
    });
  }

  let discountPkr = 0;
  let appliedCoupon = "";
  if (input.coupon_code) {
    const check = validateCoupon(input.coupon_code, subtotal);
    if (check.valid) {
      discountPkr = check.discountPkr;
      appliedCoupon = input.coupon_code.trim().toUpperCase();
    }
  }

  const cityRate = settings.city_shipping[input.city] ?? settings.default_shipping_pkr;
  const shippingPkr = subtotal - discountPkr >= settings.free_shipping_threshold_pkr ? 0 : cityRate;
  const totalPkr = Math.max(0, subtotal - discountPkr + shippingPkr);
  const orderNumber = `AUR-${Date.now().toString().slice(-6)}`;

  const res = db
    .prepare(`
      INSERT INTO orders (
        order_number, customer_name, phone, email, city, area, address, postal_code,
        payment_method, subtotal_pkr, shipping_pkr, discount_pkr, total_pkr, coupon_code, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
    `)
    .run(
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
      input.notes || ""
    );

  const orderId = Number(res.lastInsertRowid);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, product_code, price_pkr, quantity, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const item of resolvedItems) {
    insertItem.run(orderId, item.product_id, item.product_name, item.product_code, item.price_pkr, item.quantity, item.image_url);
  }

  return getOrderByNumber(orderNumber)!;
}

export function getOrders(): Order[] {
  const db = getDb();
  const orders = db.prepare("SELECT * FROM orders ORDER BY id DESC").all() as unknown as Order[];
  const items = db.prepare("SELECT * FROM order_items").all() as unknown as OrderItem[];
  return orders.map((o) => ({
    ...o,
    items: items.filter((i) => i.order_id === o.id),
  }));
}

export function getOrderByNumber(orderNumber: string): Order | null {
  const db = getDb();
  const order = db
    .prepare("SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)")
    .get(orderNumber.trim()) as unknown as Order | undefined;
  if (!order) return null;
  const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id) as unknown as OrderItem[];
  return { ...order, items };
}

export function getOrdersByPhone(phone: string): Order[] {
  const db = getDb();
  const normalized = phone.replace(/\D/g, "").slice(-10);
  if (!normalized) return [];
  const all = getOrders();
  return all.filter((o) => o.phone.replace(/\D/g, "").endsWith(normalized));
}

export function updateOrderStatus(id: number, status: OrderStatus): Order | null {
  const db = getDb();
  db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as unknown as Order | undefined;
  if (!row) return null;
  const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(id) as unknown as OrderItem[];
  return { ...row, items };
}

export function getAdminAnalytics() {
  const db = getDb();
  const stats = db
    .prepare(`
      SELECT
        COUNT(*) as totalOrders,
        COALESCE(SUM(CASE WHEN status NOT IN ('Cancelled', 'Returned') THEN total_pkr ELSE 0 END), 0) as totalRevenue,
        COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) as pendingOrders,
        COALESCE(SUM(CASE WHEN status = 'Processing' THEN 1 ELSE 0 END), 0) as processingOrders
      FROM orders
    `)
    .get() as { totalOrders: number; totalRevenue: number; pendingOrders: number; processingOrders: number };

  const bestSelling = db
    .prepare(`
      SELECT oi.product_name, oi.product_code, SUM(oi.quantity) as units_sold, SUM(oi.price_pkr * oi.quantity) as revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.status NOT IN ('Cancelled', 'Returned')
      GROUP BY oi.product_id, oi.product_name, oi.product_code
      ORDER BY units_sold DESC
      LIMIT 5
    `)
    .all() as { product_name: string; product_code: string; units_sold: number; revenue: number }[];

  return {
    totalOrders: Number(stats.totalOrders),
    totalRevenue: Number(stats.totalRevenue),
    pendingOrders: Number(stats.pendingOrders),
    processingOrders: Number(stats.processingOrders),
    bestSelling,
  };
}

export function getReviewsByProduct(productId: number): Review[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC").all(productId) as unknown as Record<string, unknown>[];
  return rows.map((r) => ({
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

export function addNewsletterSubscriber(email: string): { ok: boolean } {
  const db = getDb();
  db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)").run(email.trim().toLowerCase());
  return { ok: true };
}

export function getNewsletterSubscribers(): { id: number; email: string; created_at: string }[] {
  const db = getDb();
  return db.prepare("SELECT * FROM newsletter_subscribers ORDER BY id DESC").all() as unknown as {
    id: number;
    email: string;
    created_at: string;
  }[];
}

export function addContactMessage(input: { name: string; email?: string; phone?: string; subject?: string; message: string }) {
  const db = getDb();
  db.prepare("INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)").run(
    input.name,
    input.email || "",
    input.phone || "",
    input.subject || "",
    input.message
  );
  return { ok: true };
}
