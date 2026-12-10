import React from "react";
import Link from "next/link";
import { Truck, RotateCcw, Store } from "lucide-react";
import {
  FaCcVisa,
  FaFacebookF,
  FaInstagram,
  FaTiktok,
  FaWhatsapp,
} from "react-icons/fa";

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

          {/* Payment methods — logo-only white chips: Visa, Mastercard, PayPak */}
          <div className="flex flex-wrap items-center gap-2.5" aria-label="Accepted payment methods">
            {/* Visa */}
            <span
              title="Visa"
              className="inline-flex h-9 items-center rounded-md border border-[#D0C4BD] bg-white px-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            >
              <FaCcVisa className="h-[22px] w-auto text-[#1A1F71]" aria-hidden="true" />
            </span>

            {/* Mastercard — official two-circle mark */}
            <span
              title="Mastercard"
              className="inline-flex h-9 items-center rounded-md border border-[#D0C4BD] bg-white px-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            >
              <svg width="30" height="18" viewBox="0 0 30 18" aria-hidden="true">
                <circle cx="11" cy="9" r="7" fill="#EB001B" />
                <circle cx="19" cy="9" r="7" fill="#F79E1B" fillOpacity="0.9" />
              </svg>
            </span>

            {/* PayPak */}
            <span
              title="PayPak"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D0C4BD] bg-white px-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            >
              <svg width="20" height="16" viewBox="0 0 20 16" aria-hidden="true">
                <path
                  d="M10 1C4.5 1 1 4.8 1 9c0 2.6 1.4 4.6 3.6 5.6C6.4 11.5 8.2 6.5 10 1Z"
                  fill="#009444"
                />
                <path
                  d="M11.5 1c3.8 1 6.6 4 7.5 7.6-2.8 1-5.6-2.2-7.5-7.6Z"
                  fill="#009444"
                  fillOpacity="0.6"
                />
              </svg>
              <span className="text-[13px] font-extrabold lowercase tracking-tight text-[#009444]">paypak</span>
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

          {/* Social — brand icon buttons */}
          <div className="flex items-center gap-2.5">
            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AURIVA on Instagram"
                title="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D0C4BD] bg-white text-[#1C1C18] transition-colors hover:border-[#16100C] hover:bg-[#16100C] hover:text-white"
              >
                <FaInstagram className="h-[17px] w-[17px]" />
              </a>
            ) : null}
            {facebookUrl ? (
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AURIVA on Facebook"
                title="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D0C4BD] bg-white text-[#1C1C18] transition-colors hover:border-[#16100C] hover:bg-[#16100C] hover:text-white"
              >
                <FaFacebookF className="h-[17px] w-[17px]" />
              </a>
            ) : null}
            {tiktokUrl ? (
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AURIVA on TikTok"
                title="TikTok"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D0C4BD] bg-white text-[#1C1C18] transition-colors hover:border-[#16100C] hover:bg-[#16100C] hover:text-white"
              >
                <FaTiktok className="h-[17px] w-[17px]" />
              </a>
            ) : null}
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with AURIVA on WhatsApp"
              title="WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D0C4BD] bg-white text-[#1C1C18] transition-colors hover:border-[#16100C] hover:bg-[#16100C] hover:text-white"
            >
              <FaWhatsapp className="h-[18px] w-[18px]" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
