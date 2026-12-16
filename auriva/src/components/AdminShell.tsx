"use client";

import React, { ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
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
  const [pendingCount, setPendingCount] = useState(0);
  const prevPendingRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await fetch("/api/admin/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          pendingCount: number;
          latest: { order_number: string; customer_name: string; city: string; total_pkr: number }[];
        };
        if (cancelled) return;
        const prev = prevPendingRef.current;
        prevPendingRef.current = data.pendingCount;
        setPendingCount(data.pendingCount);
        if (prev !== null && data.pendingCount > prev) {
          const newest = data.latest[0];
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            new Notification("AURIVA — Naya Order! 🛎️", {
              body: newest
                ? `${newest.order_number} • ${newest.customer_name} (${newest.city}) • PKR ${Number(newest.total_pkr).toLocaleString()}`
                : `${data.pendingCount} pending orders`,
            });
          }
        }
      } catch {
        // Notification polling must never break the admin panel.
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pathname]);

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
            {href === "/admin/orders" && pendingCount > 0 && (
              <span className="ml-auto bg-red-600 text-white text-[10px] font-bold leading-none px-1.5 py-1 rounded-full">
                {pendingCount}
              </span>
            )}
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
          <div className="flex items-center gap-4">
            <Link
              href="/admin/orders"
              className="relative text-[#302720] hover:text-black"
              title={pendingCount > 0 ? `${pendingCount} pending orders` : "No pending orders"}
              onClick={() => {
                if (typeof Notification !== "undefined" && Notification.permission === "default") {
                  Notification.requestPermission().catch(() => {});
                }
              }}
            >
              <Bell className="w-5 h-5" strokeWidth={1.5} />
              {pendingCount > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[10px] font-bold leading-none px-1.5 py-0.5 rounded-full">
                  {pendingCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs text-[#A39482] hover:text-[#302720] flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-5 sm:p-7">{children}</main>
      </div>
    </div>
  );
}
