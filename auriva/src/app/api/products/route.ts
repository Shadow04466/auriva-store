import { NextRequest, NextResponse } from "next/server";
import { createProduct, getProducts } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

// Fields safe to expose publicly (hide stock count, internal DB id, and created_at)
function sanitizeForPublic(product: Record<string, unknown>) {
  const { id: _id, stock, created_at: _createdAt, ...rest } = product;
  void _id; void _createdAt;
  return { ...rest, in_stock: Number(stock || 0) > 0 };
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const isAdmin = await isAdminAuthenticated();

  const products = await getProducts({
    category: sp.get("category") || undefined,
    suitType: sp.get("suitType") || undefined,
    search: sp.get("search") || undefined,
    minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
    maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
    sort: sp.get("sort") || undefined,
    onlyNew: sp.get("onlyNew") === "true",
    onlyBest: sp.get("onlyBest") === "true",
  });

  // Admin sees full data; public sees sanitized data (no stock, no id)
  const data = isAdmin
    ? products
    : products.map((p) => sanitizeForPublic(p as unknown as Record<string, unknown>));

  return NextResponse.json({ products: data });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const slug =
      body.slug ||
      String(body.name || "product")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
        "-" +
        Date.now().toString().slice(-4);

    const product = await createProduct({
      slug,
      product_code: String(body.product_code || `AUR-${Date.now().toString().slice(-5)}`),
      name: String(body.name),
      category_slug: String(body.category_slug || "lawn"),
      collection_tag: String(body.collection_tag || "Signature"),
      suit_type: body.suit_type === "2-Piece" ? "2-Piece" : "3-Piece",
      season: String(body.season || "Summer"),
      color: String(body.color || ""),
      price_pkr: Number(body.price_pkr),
      discount_price_pkr: body.discount_price_pkr ? Number(body.discount_price_pkr) : null,
      stock: Number(body.stock ?? 10),
      description: String(body.description || ""),
      shirt_fabric: String(body.shirt_fabric || ""),
      shirt_dimensions: String(body.shirt_dimensions || ""),
      trouser_fabric: String(body.trouser_fabric || ""),
      dupatta_fabric: String(body.dupatta_fabric || ""),
      embroidery_details: String(body.embroidery_details || ""),
      print_details: String(body.print_details || ""),
      images: Array.isArray(body.images) && body.images.length ? body.images : ["/images/prod-mahoor-1.svg"],
      is_new_arrival: Boolean(body.is_new_arrival),
      is_best_seller: Boolean(body.is_best_seller),
      is_featured: Boolean(body.is_featured),
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    const msg = (err as Error).message || "";
    if (msg.includes("products.product_code")) {
      return NextResponse.json(
        { error: "Product Code already exists. Please use a unique Product Code (e.g. AUR-3P-112)." },
        { status: 409 }
      );
    }
    if (msg.includes("products.slug")) {
      return NextResponse.json(
        { error: "A product with a similar URL slug already exists. Please slightly change the product name." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
