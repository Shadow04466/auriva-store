import { NextRequest, NextResponse } from "next/server";
import { getAdminAnalytics, getSettings, updateSettings } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = await getSettings();
  return NextResponse.json({ settings, analytics: await getAdminAnalytics() });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const mapped: Record<string, string> = {};
  if (body.announcement_text !== undefined) mapped.announcement_text = String(body.announcement_text);
  if (body.announcement_enabled !== undefined) mapped.announcement_enabled = String(body.announcement_enabled);
  if (body.hero_title !== undefined) mapped.hero_title = String(body.hero_title);
  if (body.hero_subtitle !== undefined) mapped.hero_subtitle = String(body.hero_subtitle);
  if (body.campaign_title !== undefined) mapped.campaign_title = String(body.campaign_title);
  if (body.whatsapp_number !== undefined) mapped.whatsapp_number = String(body.whatsapp_number);
  if (body.default_shipping_pkr !== undefined) mapped.default_shipping_pkr = String(body.default_shipping_pkr);
  if (body.free_shipping_threshold_pkr !== undefined) mapped.free_shipping_threshold_pkr = String(body.free_shipping_threshold_pkr);
  if (body.return_policy_text !== undefined) mapped.return_policy_text = String(body.return_policy_text);
  if (body.shipping_policy_text !== undefined) mapped.shipping_policy_text = String(body.shipping_policy_text);
  if (body.jazzcash_title !== undefined) mapped.jazzcash_title = String(body.jazzcash_title);
  if (body.jazzcash_number !== undefined) mapped.jazzcash_number = String(body.jazzcash_number);
  if (body.easypaisa_title !== undefined) mapped.easypaisa_title = String(body.easypaisa_title);
  if (body.easypaisa_number !== undefined) mapped.easypaisa_number = String(body.easypaisa_number);
  if (body.bank_name !== undefined) mapped.bank_name = String(body.bank_name);
  if (body.bank_account_title !== undefined) mapped.bank_account_title = String(body.bank_account_title);
  if (body.bank_account_number !== undefined) mapped.bank_account_number = String(body.bank_account_number);
  if (body.payment_qr_url !== undefined) mapped.payment_qr_url = String(body.payment_qr_url);
  if (body.cod_instructions !== undefined) mapped.cod_instructions = String(body.cod_instructions);
  const sanitizeUrl = (v: unknown) => {
    const s = String(v ?? "").trim();
    if (!s) return "";
    return /^https?:\/\//i.test(s) ? s : `https://${s}`;
  };
  if (body.instagram_url !== undefined) mapped.instagram_url = sanitizeUrl(body.instagram_url);
  if (body.facebook_url !== undefined) mapped.facebook_url = sanitizeUrl(body.facebook_url);
  if (body.tiktok_url !== undefined) mapped.tiktok_url = sanitizeUrl(body.tiktok_url);
  if (
    body.store_theme === "ivory-espresso" ||
    body.store_theme === "emerald-gold" ||
    body.store_theme === "obsidian-champagne" ||
    body.store_theme === "stitch-lookbook" ||
    body.store_theme === "stitch-dark"
  ) {
    mapped.store_theme = body.store_theme;
  }
  const settings = await updateSettings(mapped);
  return NextResponse.json({ settings });
}
