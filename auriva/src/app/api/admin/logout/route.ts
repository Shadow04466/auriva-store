import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, revokeAdminToken } from "@/lib/auth";

/**
 * POST /api/admin/logout
 * Clears and revokes the admin session cookie — explicit session revoke endpoint.
 * No body required.
 */
export async function POST(req: NextRequest) {
  await revokeAdminToken(req.cookies.get(COOKIE_NAME)?.value);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return res;
}

// GET for convenience (browser navigation logout link)
export async function GET(req: NextRequest) {
  await revokeAdminToken(req.cookies.get(COOKIE_NAME)?.value);
  const res = NextResponse.redirect(new URL("/admin", process.env.NEXT_PUBLIC_BASE_URL || "https://auriva.store"));
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
  return res;
}
