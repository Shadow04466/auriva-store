import React from "react";
import Link from "next/link";
import { Truck, RotateCcw, Store } from "lucide-react";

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
    <footer className="bg-[#FDF9F2] text-[#1C1C18]">
      {/* Premium 3-Icon Trust Strip (Sapphire / Stitch Style) */}
      <div className="bg-[#F7F3EC] border-t border-[#D0C4BD] py-10 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1100px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <Link href="/track-order" className="group flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full border border-[#D0C4BD] bg-[#FDF9F2] flex items-center justify-center group-hover:border-[#16100C] transition-colors">
              <Truck className="w-5 h-5 text-[#16100C]" strokeWidth={1.35} />
            </div>
            <span className="text-[11px] font-bold tracking-[2px] uppercase text-[#1C1C18] group-hover:text-[#6C5C48] transition-colors">
              Order Tracking
            </span>
          </Link>

          <Link href="/policies/returns" className="group flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full border border-[#D0C4BD] bg-[#FDF9F2] flex items-center justify-center group-hover:border-[#16100C] transition-colors">
              <RotateCcw className="w-5 h-5 text-[#16100C]" strokeWidth={1.35} />
            </div>
            <span className="text-[11px] font-bold tracking-[2px] uppercase text-[#1C1C18] group-hover:text-[#6C5C48] transition-colors">
              Exchanges &amp; Returns
            </span>
          </Link>

          <Link href="/about" className="group flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full border border-[#D0C4BD] bg-[#FDF9F2] flex items-center justify-center group-hover:border-[#16100C] transition-colors">
              <Store className="w-5 h-5 text-[#16100C]" strokeWidth={1.35} />
            </div>
            <span className="text-[11px] font-bold tracking-[2px] uppercase text-[#1C1C18] group-hover:text-[#6C5C48] transition-colors">
              Our Studio
            </span>
          </Link>
        </div>
      </div>

      {/* Main Footer */}
      <div className="border-t border-[#D0C4BD] pt-10 pb-24 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-6 pb-8 border-b border-[#D0C4BD]">
          <Link href="/" className="font-serif-luxury text-[28px] leading-[34px] tracking-widest text-[#1C1C18] uppercase">
            AURIVA
          </Link>

          {/* Payment Badges (Mastercard, Visa, COD, Easypaisa, JazzCash) */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mastercard */}
            <span
              title="Mastercard"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#D0C4BD] rounded-[2px]"
            >
              <svg width="24" height="15" viewBox="0 0 24 15" aria-hidden="true">
                <circle cx="9" cy="7.5" r="6" fill="#EB001B" />
                <circle cx="15" cy="7.5" r="6" fill="#F79E1B" fillOpacity="0.88" />
              </svg>
              <span className="text-[10px] font-bold tracking-wide text-[#1C1C18]">Mastercard</span>
            </span>

            {/* Visa */}
            <span
              title="Visa"
              className="inline-flex items-center px-2.5 py-1 bg-white border border-[#D0C4BD] rounded-[2px]"
            >
              <span className="text-[11px] font-extrabold italic tracking-wider text-[#1A1F71]">VISA</span>
            </span>

            {/* Cash on Delivery */}
            <span className="inline-flex items-center px-2.5 py-1 bg-[#F7F3EC] border border-[#D0C4BD] rounded-[2px] text-[10px] font-bold tracking-wider uppercase text-[#1C1C18]">
              COD
            </span>

            {/* Easypaisa */}
            <span className="inline-flex items-center px-2.5 py-1 bg-[#F7F3EC] border border-[#D0C4BD] rounded-[2px] text-[10px] font-bold tracking-wider uppercase text-[#0B7B3E]">
              Easypaisa
            </span>

            {/* JazzCash */}
            <span className="inline-flex items-center px-2.5 py-1 bg-[#F7F3EC] border border-[#D0C4BD] rounded-[2px] text-[10px] font-bold tracking-wider uppercase text-[#B91C1C]">
              JazzCash
            </span>
          </div>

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
      </div>
    </footer>
  );
}
