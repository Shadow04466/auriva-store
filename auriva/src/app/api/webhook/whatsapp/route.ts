import { NextRequest, NextResponse } from "next/server";
import {
  buildWhatsAppReplyPayload,
  handleWhatsAppIncoming,
  normalizePkPhone,
  sendWhatsAppPayload,
} from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("hub.mode");
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN || "auriva_verify_token";

  if (mode === "subscribe" && token === expected) {
    return new NextResponse(challenge || "", { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (message) {
      const from = normalizePkPhone(message.from);
      const text = message.text?.body || "";
      const buttonId =
        message.interactive?.button_reply?.id ||
        message.interactive?.list_reply?.id ||
        "";
      const mediaType =
        !text && !buttonId && message.type && message.type !== "text"
          ? String(message.type)
          : "";
      const mediaId = String(message.image?.id || message.document?.id || "");

      const reply = await handleWhatsAppIncoming({
        phone: from,
        text,
        buttonId,
        mediaType,
        mediaId,
      });

      const replies = Array.isArray(reply) ? reply : [reply];
      for (const r of replies) {
        await sendWhatsAppPayload(buildWhatsAppReplyPayload(from, r));
      }
    }
    return NextResponse.json({ status: "received" });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
