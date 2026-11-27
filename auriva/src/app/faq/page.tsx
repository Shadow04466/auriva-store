import type { Metadata } from "next";
import { getFaqs } from "@/lib/db";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers to common questions about AURIVA unstitched suits, delivery across Pakistan, and returns.",
};

export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const faqs = await getFaqs();
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482] mb-2">Customer Care</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720] mb-8">Frequently Asked Questions</h1>
      <div className="divide-y divide-[#D8C5A5]/60 border-t border-b border-[#D8C5A5]/60">
        {faqs.map((faq) => (
          <details key={faq.id} className="py-5">
            <summary className="cursor-pointer font-serif-luxury text-xl text-[#302720]">
              {faq.question}
            </summary>
            <p className="mt-3 text-sm text-[#302720]/80 leading-relaxed">{faq.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
