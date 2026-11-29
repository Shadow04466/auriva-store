import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/auth";

/**
 * POST /api/admin/logout
 * Clears the admin session cookie — explicit session revoke endpoint.
 * No body required.
 */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/admin",
    maxAge: 0,
    expires: new Date(0),
  });
  return res;
}

// GET for convenience (browser navigation logout link)
export async function GET() {
  const res = NextResponse.redirect(new URL("/admin", process.env.NEXT_PUBLIC_BASE_URL || "https://auriva.store"));
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/admin",
    maxAge: 0,
    expires: new Date(0),
  });
  return res;
}
