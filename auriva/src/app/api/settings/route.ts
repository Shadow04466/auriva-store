import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";

export async function GET() {
  const settings = await getSettings();
  return NextResponse.json({
    settings: {
      whatsapp_number: settings.whatsapp_number,
      default_shipping_pkr: settings.default_shipping_pkr,
      free_shipping_threshold_pkr: settings.free_shipping_threshold_pkr,
      city_shipping: settings.city_shipping,
      payment_methods: settings.payment_methods,
    },
  });
}
