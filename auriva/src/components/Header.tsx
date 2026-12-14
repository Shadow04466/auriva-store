"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { AurivaWordmark } from "./Logo";
import { useStore } from "./StoreProvider";
import { trackMetaNavClick } from "@/lib/meta-pixel";
import { trackGaNavClick } from "@/lib/ga";

export function Header({
  announcementText,
  announcementEnabled,
}: {
  announcementText: string;
  announcementEnabled: boolean;
}) {
  const { cartCount, wishlist } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  // Portal needs browser document — wait for mount
  useEffect(() => { setMounted(true); }, []);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    router.push(`/shop?search=${encodeURIComponent(query.trim())}`);
  };

  // Mobile drawer rendered via portal so it escapes header's stacking context
  const mobileDrawer = mounted && mobileOpen
    ? createPortal(
        <div
          className="fixed inset-0 z-[200] lg:hidden"
          style={{ isolation: "isolate" }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-[#302720]/50"
            onClick={() => setMobileOpen(false)}
          />
          {/* Slide-in panel */}
          <div className="absolute left-0 top-0 h-full w-72 max-w-[85vw] bg-[#F8F5EF] shadow-2xl flex flex-col overflow-y-auto">
            <div className="p-6 flex flex-col h-full justify-between">
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-[#D8C5A5]/50">
                  <AurivaWordmark />
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileOpen(false)}
                    className="p-1 text-[#302720]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="mt-6 flex flex-col gap-4 text-xs tracking-[0.18em] uppercase text-[#302720]">
                  {[
                    { label: "Shop All", href: "/shop" },
                    { label: "New Arrivals", href: "/collections/new-arrivals" },
                    { label: "Best Sellers", href: "/collections/best-sellers" },
                    { label: "Lawn Collection", href: "/collections/lawn" },
                    { label: "Premium Collection", href: "/collections/premium" },
                    { label: "3-Piece Suits", href: "/collections/3-piece" },
                    { label: "2-Piece Suits", href: "/collections/2-piece" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        trackMetaNavClick({
                          label: item.label,
                          destination: item.href,
                          source: "header_mobile",
                        });
                        trackGaNavClick({
                          label: item.label,
                          destination: item.href,
                          source: "header_mobile",
                        });
                        setMobileOpen(false);
                      }}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <hr className="border-[#D8C5A5]/40 my-1" />
                  <Link href="/track-order" onClick={() => setMobileOpen(false)}>Order Tracking</Link>
                  <Link href="/account" onClick={() => setMobileOpen(false)}>My Orders</Link>
                  <Link href="/about" onClick={() => setMobileOpen(false)}>About AURIVA</Link>
                  <Link href="/contact" onClick={() => setMobileOpen(false)}>Contact Us</Link>
                </nav>
              </div>
              <p className="text-[11px] text-[#A39482] pt-6">Elegance, Woven in Tradition.</p>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FDF9F2]/95 backdrop-blur-md border-b border-[#D0C4BD]">
        {announcementEnabled && announcementText && (
          <div className="bg-[#2C2520] text-[#F5F1EA] text-center py-2 px-4 text-[11px] sm:text-xs tracking-[1.4px] uppercase font-bold">
            {announcementText}
          </div>
        )}

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 h-20 grid grid-cols-3 items-center">
          {/* Left Nav (Desktop) */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-bold tracking-[1.2px] uppercase text-[#1C1C18]">
            {[
              { label: "Shop", href: "/shop" },
              { label: "New Arrivals", href: "/collections/new-arrivals" },
              { label: "Festive Edit", href: "/collections/premium" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[#6C5C48] transition-colors"
                onClick={() => {
                  trackMetaNavClick({
                    label: item.label,
                    destination: item.href,
                    source: "header_desktop",
                  });
                  trackGaNavClick({
                    label: item.label,
                    destination: item.href,
                    source: "header_desktop",
                  });
                }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Mobile Menu Trigger */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="p-2 text-[#302720]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Center Logo */}
          <Link href="/" className="flex items-center justify-center">
            <AurivaWordmark />
          </Link>

          {/* Right Icons */}
          <div className="flex items-center justify-end gap-3 sm:gap-5 text-[#1C1C18]">
            <button
              type="button"
              aria-label="Search"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-1.5 hover:text-[#A39482] transition-colors"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>
            <Link href="/account" aria-label="Account" className="hidden sm:block p-1.5 hover:text-[#A39482] transition-colors">
              <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </Link>
            <Link href="/wishlist" aria-label="Wishlist" className="relative p-1.5 hover:text-[#A39482] transition-colors">
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#8C9583] text-[#F8F5EF] text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <Link href="/cart" aria-label="Shopping Bag" className="relative p-1.5 hover:text-[#A39482] transition-colors">
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#302720] text-[#F8F5EF] text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#D8C5A5]/40 bg-[#F1E9DC]/70 px-4 py-3">
            <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search suits, fabric, or product code..."
                className="flex-1 bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2 text-sm text-[#302720] placeholder:text-[#A39482] focus:outline-none focus:border-[#302720]"
                autoFocus
              />
              <button
                type="submit"
                className="px-5 py-2 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-[0.15em]"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile drawer portal — renders outside header to escape z-index stacking context */}
      {mobileDrawer}
    </>
  );
}

