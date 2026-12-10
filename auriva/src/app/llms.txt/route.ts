import { NextResponse } from "next/server";
import { getProducts, getSettings } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import type { Product } from "@/lib/types";

// llms.txt — a plain-text guide to the store for AI crawlers and assistants.
// Generated from the live catalogue so prices and links never go stale.
export const revalidate = 300;

export async function GET() {
  // If the catalogue read fails, still serve the file with an empty list.
  let products: Product[] = [];
  try {
    products = await getProducts();
  } catch {
    products = [];
  }
  const settings = await getSettings();
  const wa = settings.whatsapp_number ? `https://wa.me/${settings.whatsapp_number}` : "";
  const lines: string[] = [
    "# AURIVA",
    "",
    "> AURIVA is a premium Pakistani women's unstitched clothing brand from Faisalabad, Pakistan. We sell 2-piece and 3-piece unstitched suits — lawn, cambric, cotton, jacquard, chiffon and dhanak/khaddar/linen — with Cash on Delivery nationwide in Pakistan.",
    "",
    "## Shop",
    "",
    `- Shop all suits: ${SITE_URL}/shop`,
    "- New arrivals: " + `${SITE_URL}/collections/new-arrivals`,
    "- Best sellers: " + `${SITE_URL}/collections/best-sellers`,
    "- Lawn collection: " + `${SITE_URL}/collections/lawn`,
    "- Premium collection: " + `${SITE_URL}/collections/premium`,
    "- 2-piece suits: " + `${SITE_URL}/collections/2-piece`,
    "- 3-piece suits: " + `${SITE_URL}/collections/3-piece`,
    "",
    "## Delivery and returns",
    "",
    `- Cash on Delivery (COD) available nationwide in Pakistan.`,
    `- Delivery: 2-4 days in major cities, 3-5 days nationwide.`,
    `- Free shipping on orders above PKR ${settings.free_shipping_threshold_pkr.toLocaleString()}.`,
    `- 7-day exchange policy.`,
    "",
    "## Contact",
    "",
    `- Website: ${SITE_URL}`,
    `- Email: admin@auriva.store`,
    ...(wa ? [`- WhatsApp: ${wa}`] : []),
    ...(settings.instagram_url ? [`- Instagram: ${settings.instagram_url}`] : []),
    ...(settings.facebook_url ? [`- Facebook: ${settings.facebook_url}`] : []),
    ...(settings.tiktok_url ? [`- TikTok: ${settings.tiktok_url}`] : []),
    "- Studio: Faisalabad, Pakistan",
    "",
    "## Help",
    "",
    `- FAQ: ${SITE_URL}/faq`,
    `- Shipping policy: ${SITE_URL}/policies/shipping`,
    `- Returns policy: ${SITE_URL}/policies/returns`,
    `- Track your order: ${SITE_URL}/track-order`,
    `- About AURIVA: ${SITE_URL}/about`,
    `- Contact: ${SITE_URL}/contact`,
    "",
    `## Products (${products.length} suits, all unstitched 3-piece unless noted)`,
    "",
  ];
  for (const p of products) {
    const price = p.discount_price_pkr ?? p.price_pkr;
    const was = p.discount_price_pkr !== null && p.discount_price_pkr < p.price_pkr
      ? ` (was PKR ${p.price_pkr.toLocaleString()})`
      : "";
    const stock = p.stock > 0 ? "In stock" : "Out of stock";
    lines.push(
      `- [${p.name} — ${p.suit_type}, PKR ${price.toLocaleString()}${was}, ${stock}](${SITE_URL}/products/${p.slug}) — code ${p.product_code}, ${p.shirt_fabric}`
    );
  }
  lines.push("", `Sitemap: ${SITE_URL}/sitemap.xml`, "");
  const body = lines.join("\n");
  return new NextResponse(body, {
    status: 200,
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
