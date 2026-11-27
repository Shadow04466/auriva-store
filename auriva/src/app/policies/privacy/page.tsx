import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How AURIVA collects and protects customer information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-5">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482]">Policies</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720]">Privacy Policy</h1>
      <p className="text-sm sm:text-base text-[#302720]/85 leading-relaxed">
        AURIVA respects your privacy. Customer details such as your name, phone number, city, and shipping address are used solely to process, confirm, and deliver your orders across Pakistan. We never sell or share customer data with unauthorized third parties.
      </p>
    </div>
  );
}
