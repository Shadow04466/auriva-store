import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ mediaId: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { mediaId } = await params;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";

  if (!token || !mediaId || !/^[a-zA-Z0-9_-]+$/.test(mediaId)) {
    return NextResponse.json({ error: "Media unavailable" }, { status: 400 });
  }

  const metaRes = await fetch(`https://graph.facebook.com/${version}/${mediaId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!metaRes.ok) {
    return NextResponse.json({ error: "Failed to fetch media info" }, { status: 502 });
  }
  const meta = (await metaRes.json()) as { url?: string; mime_type?: string };
  if (!meta.url) {
    return NextResponse.json({ error: "Media URL missing" }, { status: 404 });
  }

  const fileRes = await fetch(meta.url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!fileRes.ok) {
    return NextResponse.json({ error: "Failed to download media" }, { status: 502 });
  }

  const buffer = await fileRes.arrayBuffer();
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": meta.mime_type || "image/jpeg",
      "Cache-Control": "private, max-age=300",
    },
  });
}
