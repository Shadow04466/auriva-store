import { NextResponse } from "next/server";
import { getProductImageDataBySlug } from "@/lib/db";

// Serves one product photo stored in the DB as a data URI.
// The bytes are decoded here, server-side, so the page HTML only ever
// carries a short URL (e.g. /api/product-images/elaaf-pink.../0) instead
// of megabytes of inline base64. next/image then optimizes and caches
// the result as AVIF/WebP at the right size. The DB is left untouched,
// so reverting this route restores the old behaviour with no migration.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; index: string }> }
) {
  const { slug, index } = await params;
  const imageIndex = Number(index);
  if (!Number.isInteger(imageIndex) || imageIndex < 0 || imageIndex > 20) {
    return new NextResponse("Not found", { status: 404 });
  }
  const image = await getProductImageDataBySlug(slug, imageIndex);
  if (!image) return new NextResponse("Not found", { status: 404 });
  // Plain Uint8Array: NextResponse's BodyInit type does not accept Buffer.
  const bytes = new Uint8Array(image.buffer);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": image.mime,
      // Photos change only when the product is edited in admin; the
      // optimizer + CDN cache the result, so a long cache is safe.
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Length": String(image.buffer.length),
    },
  });
}
