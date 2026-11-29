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
  const settings = await updateSettings(mapped);
  return NextResponse.json({ settings });
}
