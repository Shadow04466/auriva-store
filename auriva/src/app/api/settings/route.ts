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
      // Payment account details (shown on checkout & order confirmation)
      jazzcash_title: settings.jazzcash_title,
      jazzcash_number: settings.jazzcash_number,
      easypaisa_title: settings.easypaisa_title,
      easypaisa_number: settings.easypaisa_number,
      bank_name: settings.bank_name,
      bank_account_title: settings.bank_account_title,
      bank_account_number: settings.bank_account_number,
      payment_qr_url: settings.payment_qr_url,
      cod_instructions: settings.cod_instructions,
    },
  });
}
