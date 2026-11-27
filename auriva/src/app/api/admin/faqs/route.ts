import { NextRequest, NextResponse } from "next/server";
import { deleteFaq, getFaqs, upsertFaq } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  return NextResponse.json({ faqs: await getFaqs() });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id, question, answer } = await req.json();
  return NextResponse.json({ faqs: await upsertFaq(id ? Number(id) : null, String(question), String(answer)) });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = Number(req.nextUrl.searchParams.get("id"));
  return NextResponse.json({ faqs: await deleteFaq(id) });
}
