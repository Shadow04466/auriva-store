import type { Metadata } from "next";
import { getSettings } from "@/lib/db";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy",
  description: "AURIVA nationwide delivery timelines and shipping charges across Pakistan.",
};

export const dynamic = "force-dynamic";

export default async function ShippingPolicyPage() {
  const settings = await getSettings();
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-5">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482]">Policies</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720]">Shipping &amp; Delivery Policy</h1>
      <p className="text-sm sm:text-base text-[#302720]/85 leading-relaxed">{settings.shipping_policy_text}</p>
      <div className="bg-[#F1E9DC]/60 p-6 border border-[#D8C5A5]/50 text-sm space-y-2">
        <p><strong>Complimentary Delivery Threshold:</strong> PKR {settings.free_shipping_threshold_pkr.toLocaleString()}</p>
        <p><strong>Standard Cities:</strong> Faisalabad, Lahore, Islamabad, Rawalpindi, Karachi, and nationwide.</p>
      </div>
    </div>
  );
}
