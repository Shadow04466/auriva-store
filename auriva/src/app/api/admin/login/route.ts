import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, isAdminAuthenticated, signAdminToken, verifyAdminPassword } from "@/lib/auth";

export async function GET() {
  return NextResponse.json({ authenticated: await isAdminAuthenticated() });
}

export async function POST(req: NextRequest) {
  const { password, action } = await req.json();
  if (action === "logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(COOKIE_NAME);
    return res;
  }
  if (!verifyAdminPassword(String(password || ""))) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }
  const expiresAt = Date.now() + 1000 * 60 * 60 * 12;
  const token = signAdminToken(expiresAt);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
