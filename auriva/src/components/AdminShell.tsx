"use client";

import React, { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronRight,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  Users,
} from "lucide-react";
import { AurivaWordmark } from "@/components/Logo";

const NAV = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Coupons", href: "/admin/coupons", icon: Tag },
  { label: "Subscribers", href: "/admin/subscribers", icon: Users },
  { label: "FAQs", href: "/admin/faqs", icon: MessageSquare },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.replace("/admin");
  };

  const Sidebar = () => (
    <div className="w-56 shrink-0 bg-[#302720] text-[#F8F5EF] flex flex-col h-full">
      <div className="p-5 border-b border-[#F8F5EF]/10">
        <AurivaWordmark dark={false} />
        <p className="text-[#A39482] text-[10px] tracking-[0.18em] uppercase mt-1">Admin Panel</p>
      </div>
      <nav className="flex-1 py-4 overflow-y-auto">
        {NAV.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-3 px-5 py-3 text-xs tracking-[0.14em] uppercase transition-colors ${
              pathname.startsWith(href)
                ? "bg-[#F8F5EF]/12 text-[#D8C5A5] border-l-2 border-[#D8C5A5]"
                : "text-[#F8F5EF]/75 hover:text-[#F8F5EF] hover:bg-[#F8F5EF]/8"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-[#F8F5EF]/10">
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 text-xs text-[#F8F5EF]/60 hover:text-[#F8F5EF] transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="flex h-full">
            <Sidebar />
          </div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-[#F8F5EF] border-b border-[#D8C5A5]/50 h-14 flex items-center justify-between px-5">
          <button
            type="button"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Layers className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-xs text-[#A39482]">
            <Link href="/" target="_blank" className="hover:text-[#302720]">
              View Store
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#302720] capitalize">
              {pathname.split("/").pop() || "dashboard"}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs text-[#A39482] hover:text-[#302720] flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-5 sm:p-7">{children}</main>
      </div>
    </div>
  );
}
