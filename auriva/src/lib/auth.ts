import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "auriva_admin_session";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "auriva-dev-secret-2026";
}

export function verifyAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD || "auriva-admin-2026";
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signAdminToken(expiresAt: number): string {
  const payload = `admin:${expiresAt}`;
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  return `${payload}:${sig}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(":");
  if (parts.length !== 3) return false;
  const [role, expStr, sig] = parts;
  if (role !== "admin") return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(`${role}:${expStr}`).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export { COOKIE_NAME };

export function isTotpEnabled(): boolean {
  return Boolean(process.env.ADMIN_TOTP_SECRET?.trim());
}

function base32ToBuffer(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of cleaned) {
    const val = alphabet.indexOf(ch);
    if (val >= 0) bits += val.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

export function verifyTotpCode(code: string): boolean {
  const secret = process.env.ADMIN_TOTP_SECRET?.trim();
  if (!secret) return true;
  const cleanedCode = String(code || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanedCode)) return false;

  const key = base32ToBuffer(secret);
  const currentStep = Math.floor(Date.now() / 30000);
  // Only allow the current 30‑second window (no +/- offset) to prevent reuse within 90 s
  const offset = 0;
  const counter = Buffer.alloc(8);
  counter.writeBigInt64BE(BigInt(currentStep + offset));
  const hmac = crypto.createHmac("sha1", key).update(counter).digest();
  const pos = hmac[hmac.length - 1] & 0x0f;
  const bin =
    ((hmac[pos] & 0x7f) << 24) |
    ((hmac[pos + 1] & 0xff) << 16) |
    ((hmac[pos + 2] & 0xff) << 8) |
    (hmac[pos + 3] & 0xff);
  const otp = String(bin % 1_000_000).padStart(6, "0");
  return otp === cleanedCode;
}
  const secret = process.env.ADMIN_TOTP_SECRET?.trim();
  if (!secret) return true;
  const cleanedCode = String(code || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanedCode)) return false;

  const key = base32ToBuffer(secret);
  const currentStep = Math.floor(Date.now() / 30000);
  for (const offset of [-1, 0, 1]) {
    const counter = Buffer.alloc(8);
    counter.writeBigInt64BE(BigInt(currentStep + offset));
    const hmac = crypto.createHmac("sha1", key).update(counter).digest();
    const pos = hmac[hmac.length - 1] & 0x0f;
    const bin =
      ((hmac[pos] & 0x7f) << 24) |
      ((hmac[pos + 1] & 0xff) << 16) |
      ((hmac[pos + 2] & 0xff) << 8) |
      (hmac[pos + 3] & 0xff);
    const otp = String(bin % 1_000_000).padStart(6, "0");
    if (otp === cleanedCode) return true;
  }
  return false;
}
