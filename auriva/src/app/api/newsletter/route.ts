import { NextRequest, NextResponse } from "next/server";
import { addNewsletterSubscriber, getNewsletterSubscribers } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ subscribers: await getNewsletterSubscribers() });
}

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || !String(email).includes("@")) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  await addNewsletterSubscriber(String(email));
  return NextResponse.json({ ok: true, message: "Welcome to the AURIVA Circle." });
}
