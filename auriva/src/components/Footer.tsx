import React from "react";
import Link from "next/link";
import { AurivaWordmark } from "./Logo";

export function Footer({
  whatsappNumber,
  instagramUrl,
  facebookUrl,
  tiktokUrl,
}: {
  whatsappNumber: string;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
}) {
  return (
    <footer className="bg-[#FDF9F2] text-[#1C1C18] border-t border-[#D0C4BD] pt-10 pb-24 px-4 sm:px-6 lg:px-12">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-6 pb-8 border-b border-[#D0C4BD]">
        <Link href="/" className="inline-flex items-center">
          <AurivaWordmark className="h-16 sm:h-20 w-auto" />
        </Link>
        <p className="text-[14px] text-[#4D4540]">
          Cash on Delivery · Easypaisa · JazzCash · 7-Day Exchange
        </p>
        <p className="text-[11px] font-bold tracking-[1.4px] uppercase text-[#4D4540]">
          © 2026 AURIVA
        </p>
      </div>

      <div className="max-w-[1600px] mx-auto pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#4D4540]">
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/shop" className="hover:text-[#1C1C18]">Shop All</Link>
          <Link href="/track-order" className="hover:text-[#1C1C18]">Track Order</Link>
          <Link href="/about" className="hover:text-[#1C1C18]">Our Story</Link>
          <Link href="/contact" className="hover:text-[#1C1C18]">Contact Us</Link>
          <Link href="/faq" className="hover:text-[#1C1C18]">FAQs</Link>
          <Link href="/policies/shipping" className="hover:text-[#1C1C18]">Shipping</Link>
          <Link href="/policies/returns" className="hover:text-[#1C1C18]">Returns</Link>
        </div>

        <div className="flex items-center gap-4 uppercase tracking-[1.2px] text-[11px] font-bold text-[#6C5C48]">
          {instagramUrl ? (
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1C18]">Instagram</a>
          ) : null}
          {facebookUrl ? (
            <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1C18]">Facebook</a>
          ) : null}
          {tiktokUrl ? (
            <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1C18]">TikTok</a>
          ) : null}
          <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="hover:text-[#1C1C18]">
            WhatsApp
          </a>
        </div>
      </div>
    </footer>
  );
}
