import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions for shopping with AURIVA.",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-5">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482]">Policies</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720]">Terms &amp; Conditions</h1>
      <p className="text-sm sm:text-base text-[#302720]/85 leading-relaxed">
        All prices listed on AURIVA are in Pakistani Rupees (PKR). Orders placed via Cash on Delivery may require phone or WhatsApp confirmation prior to dispatch. Slight color variations may occur due to natural lighting and screen calibration.
      </p>
    </div>
  );
}
