import React from "react";
import Link from "next/link";
import { AurivaMonogram, AurivaWordmark } from "./Logo";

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
    <footer className="bg-[#302720] text-[#F8F5EF] pt-16 pb-24 px-4 sm:px-5 lg:px-6 border-t border-[#D8C5A5]/20">
      <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#F8F5EF]/15">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <AurivaMonogram size={28} dark={false} />
            <AurivaWordmark dark={false} />
          </div>
          <p className="text-xs text-[#D8C5A5] tracking-[0.14em] uppercase mb-3">
            Elegance, Woven in Tradition.
          </p>
          <p className="text-sm text-[#F8F5EF]/75 leading-relaxed">
            Premium Pakistani women&apos;s clothing crafted for timeless grace across Faisalabad, Lahore, Islamabad, Rawalpindi, and Karachi.
          </p>
        </div>

        <div>
          <h3 className="text-xs tracking-[0.2em] uppercase text-[#D8C5A5] mb-4">Shop</h3>
          <ul className="space-y-2.5 text-sm text-[#F8F5EF]/80">
            <li><Link href="/shop" className="hover:text-[#D8C5A5] transition-colors">Shop All</Link></li>
            <li><Link href="/collections/new-arrivals" className="hover:text-[#D8C5A5] transition-colors">New Arrivals</Link></li>
            <li><Link href="/collections/best-sellers" className="hover:text-[#D8C5A5] transition-colors">Best Sellers</Link></li>
            <li><Link href="/collections/3-piece" className="hover:text-[#D8C5A5] transition-colors">3 Piece Collection</Link></li>
            <li><Link href="/collections/2-piece" className="hover:text-[#D8C5A5] transition-colors">2 Piece Collection</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs tracking-[0.2em] uppercase text-[#D8C5A5] mb-4">Customer Care</h3>
          <ul className="space-y-2.5 text-sm text-[#F8F5EF]/80">
            <li><Link href="/contact" className="hover:text-[#D8C5A5] transition-colors">Contact Us</Link></li>
            <li><Link href="/faq" className="hover:text-[#D8C5A5] transition-colors">FAQs</Link></li>
            <li><Link href="/policies/shipping" className="hover:text-[#D8C5A5] transition-colors">Shipping Policy</Link></li>
            <li><Link href="/policies/returns" className="hover:text-[#D8C5A5] transition-colors">Return &amp; Exchange Policy</Link></li>
            <li><Link href="/track-order" className="hover:text-[#D8C5A5] transition-colors">Order Tracking</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs tracking-[0.2em] uppercase text-[#D8C5A5] mb-4">About &amp; Connect</h3>
          <ul className="space-y-2.5 text-sm text-[#F8F5EF]/80 mb-5">
            <li><Link href="/about" className="hover:text-[#D8C5A5] transition-colors">Our Story</Link></li>
            <li><Link href="/policies/privacy" className="hover:text-[#D8C5A5] transition-colors">Privacy Policy</Link></li>
            <li><Link href="/policies/terms" className="hover:text-[#D8C5A5] transition-colors">Terms &amp; Conditions</Link></li>
            <li>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#D8C5A5] transition-colors"
              >
                WhatsApp Support
              </a>
            </li>
          </ul>
          <div className="flex items-center gap-4 text-xs tracking-[0.14em] uppercase text-[#D8C5A5]">
            {instagramUrl ? (
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">Instagram</a>
            ) : null}
            {facebookUrl ? (
              <a href={facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">Facebook</a>
            ) : null}
            {tiktokUrl ? (
              <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">TikTok</a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:pr-32 text-xs text-[#F8F5EF]/65">
        <p>© 2026 AURIVA. All Rights Reserved.</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="border border-[#F8F5EF]/25 px-2.5 py-1">Cash on Delivery</span>
          <span className="border border-[#F8F5EF]/25 px-2.5 py-1">Bank Transfer</span>
          <span className="border border-[#F8F5EF]/25 px-2.5 py-1">Easypaisa</span>
          <span className="border border-[#F8F5EF]/25 px-2.5 py-1">JazzCash</span>
        </div>
      </div>
    </footer>
  );
}
