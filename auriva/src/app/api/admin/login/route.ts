import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, isAdminAuthenticated, signAdminToken, verifyAdminPassword } from "@/lib/auth";

// In-memory brute force store (per serverless instance — good enough for Vercel)
// Key = IP, Value = { count, firstTry, lockedUntil }
const loginAttempts = new Map<string, { count: number; firstTry: number; lockedUntil: number }>();

const MAX_ATTEMPTS = 5;         // 5 tries
const WINDOW_MS = 15 * 60 * 1000; // 15 minute window
const LOCKOUT_MS = 30 * 60 * 1000; // 30 minute lockout

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);

  if (!entry) return { allowed: true, retryAfterSec: 0 };

  // Still locked out
  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) };
  }

  // Window expired — reset
  if (now - entry.firstTry > WINDOW_MS) {
    loginAttempts.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    // Lock now
    entry.lockedUntil = now + LOCKOUT_MS;
    return { allowed: false, retryAfterSec: Math.ceil(LOCKOUT_MS / 1000) };
  }

  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedAttempt(ip: string) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstTry > WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstTry: now, lockedUntil: 0 });
  } else {
    entry.count += 1;
    if (entry.count >= MAX_ATTEMPTS) {
      entry.lockedUntil = now + LOCKOUT_MS;
    }
  }
}

function clearAttempts(ip: string) {
  loginAttempts.delete(ip);
}

export async function GET() {
  return NextResponse.json({ authenticated: await isAdminAuthenticated() });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  let body: { password?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { password, action } = body;

  // Logout — dedicated endpoint: POST { action: "logout" }
  if (action === "logout") {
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

  // Rate limit check before password verification
  const { allowed, retryAfterSec } = checkRateLimit(ip);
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
    recordFailedAttempt(ip);
    // Add a small constant delay to slow down automated attacks
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  // Success — clear attempts and issue session
  clearAttempts(ip);
  const expiresAt = Date.now() + 1000 * 60 * 60 * 8; // 8 hours (down from 12)
  const token = signAdminToken(expiresAt);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,          // HTTPS only in production
    sameSite: "strict",    // Stricter than lax — no cross-site requests
    path: "/admin",        // Scoped to /admin only
    maxAge: 60 * 60 * 8,
  });
  return res;
}
