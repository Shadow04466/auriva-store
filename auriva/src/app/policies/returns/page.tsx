import type { Metadata } from "next";
import { getSettings } from "@/lib/db";

export const metadata: Metadata = {
  title: "Return & Exchange Policy",
  description: "AURIVA 7-day return and exchange policy for unstitched Pakistani women's suits.",
};

export const dynamic = "force-dynamic";

export default async function ReturnsPolicyPage() {
  const settings = await getSettings();
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-5">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482]">Policies</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720]">Return &amp; Exchange Policy</h1>
      <p className="text-sm sm:text-base text-[#302720]/85 leading-relaxed">{settings.return_policy_text}</p>
    </div>
  );
}
