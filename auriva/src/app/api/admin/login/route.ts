import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  isAdminAuthenticated,
  isTotpEnabled,
  revokeAdminToken,
  signAdminToken,
  verifyAdminPassword,
  verifyTotpCode,
} from "@/lib/auth";
import { checkLoginRateLimit, clearLoginAttempts, recordLoginFailure } from "@/lib/db";

const MAX_ATTEMPTS = 4;

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET() {
  return NextResponse.json({
    authenticated: await isAdminAuthenticated(),
    totpEnabled: isTotpEnabled(),
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  let body: { password?: string; totpCode?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { password, totpCode, action } = body;

  if (action === "logout") {
    const token = req.cookies.get(COOKIE_NAME)?.value;
    await revokeAdminToken(token);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });
    return res;
  }

  const { allowed, retryAfterSec } = await checkLoginRateLimit(ip);
  if (!allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.ceil(retryAfterSec / 60)} minute(s).` },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "X-RateLimit-Limit": String(MAX_ATTEMPTS),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  if (!verifyAdminPassword(String(password || ""))) {
    await recordLoginFailure(ip);
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  if (isTotpEnabled() && !(await verifyTotpCode(String(totpCode || "")))) {
    await recordLoginFailure(ip);
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Invalid 2FA verification code" }, { status: 401 });
  }

  await clearLoginAttempts(ip);
  const expiresAt = Date.now() + 1000 * 60 * 60 * 8;
  const token = signAdminToken(expiresAt);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}
