import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const db = new DatabaseSync(path.join(process.cwd(), "data", "auriva.db"));

db.prepare(`
  INSERT OR IGNORE INTO products (
    slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
    price_pkr, discount_price_pkr, stock, description,
    shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
    embroidery_details, print_details, images_json,
    is_new_arrival, is_best_seller, is_featured
  ) VALUES (
    'rania-rose-embroidered-chiffon-3pc',
    'AUR-3P-201',
    'Rania Rose Embroidered Chiffon',
    'premium',
    'Eid Festive 2026',
    '3-Piece',
    'Festive',
    'Dusty Rose & Gold',
    8950,
    7999,
    8,
    'Luxurious dusty rose embroidered pure chiffon 3-piece unstitched ensemble crafted for Eid and festive evenings. Features intricate resham threadwork with antique gold accents.',
    'Embroidered Pure Chiffon',
    '2.75 Meters (Unstitched)',
    'Dyed Raw Silk Trouser (2.5 Meters)',
    'Embroidered Net Dupatta with Hand-Finished Borders (2.5 Meters)',
    'Heavy resham & antique zari threadwork on front, back, and sleeves',
    'Solid dyed base with hand-embroidered floral motifs',
    '["images/prod-ayra-1.svg","images/prod-ayra-2.svg"]',
    1, 1, 1
  )
`).run();

db.prepare(`
  INSERT OR IGNORE INTO products (
    slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
    price_pkr, discount_price_pkr, stock, description,
    shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
    embroidery_details, print_details, images_json,
    is_new_arrival, is_best_seller, is_featured
  ) VALUES (
    'laila-mint-printed-lawn-2pc',
    'AUR-2P-301',
    'Laila Mint Printed Lawn',
    'lawn',
    'Summer Breeze',
    '2-Piece',
    'Summer',
    'Mint & White',
    2290,
    1990,
    35,
    'Fresh mint and white printed 2-piece unstitched lawn suit — ideal for everyday summer wear with clean minimalist aesthetics.',
    '90/70 Soft Lawn (Printed)',
    '2.5 Meters (Unstitched)',
    'Dyed Cambric Trouser (2.5 Meters)',
    'Not included (2-Piece Suit)',
    'Unembroidered — clean printed finish',
    'Geometric mint lattice print on white base',
    '["images/prod-sana-1.svg","images/prod-sana-2.svg"]',
    1, 0, 1
  )
`).run();

db.prepare(`
  INSERT OR IGNORE INTO products (
    slug, product_code, name, category_slug, collection_tag, suit_type, season, color,
    price_pkr, discount_price_pkr, stock, description,
    shirt_fabric, shirt_dimensions, trouser_fabric, dupatta_fabric,
    embroidery_details, print_details, images_json,
    is_new_arrival, is_best_seller, is_featured
  ) VALUES (
    'sofia-olive-khaddar-3pc',
    'AUR-3P-202',
    'Sofia Olive Khaddar Suit',
    '3-piece',
    'Winter Edit',
    '3-Piece',
    'Winter',
    'Olive & Camel',
    4650,
    NULL,
    20,
    'Warm and textured olive khaddar 3-piece unstitched suit with a camel-toned woollen dupatta — designed for winter elegance.',
    'Printed Khaddar',
    '2.5 Meters (Unstitched)',
    'Dyed Khaddar Trouser (2.5 Meters)',
    'Woollen Shawl Dupatta — Camel (2.5 Meters)',
    'Minimal geometric neckline embroidery',
    'Earthy printed khaddar with classic texture',
    '["images/prod-hira-1.svg","images/prod-hira-2.svg"]',
    1, 0, 0
  )
`).run();

const count = db.prepare("SELECT COUNT(*) as c FROM products").get();
console.log("Total products in database:", count.c);
console.log("3 new suits added successfully!");
db.close();
