import { NextRequest, NextResponse } from "next/server";
import { addContactMessage } from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const body = await req.json();
  if (!body.name || !body.message) {
    return NextResponse.json({ error: "Name and message are required." }, { status: 400 });
  }
  if (body.email && !EMAIL_RE.test(String(body.email).trim())) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  await addContactMessage(body);
  return NextResponse.json({ ok: true, message: "Thank you. Our team will respond shortly." });
}
