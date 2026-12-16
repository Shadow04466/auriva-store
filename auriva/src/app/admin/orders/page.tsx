"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import type { Order, OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = [
  "Pending", "Confirmed", "Processing", "Dispatched", "Delivered", "Cancelled", "Returned",
];

const STATUS_COLORS: Record<string, string> = {
  Pending: "bg-yellow-100 text-yellow-800",
  Confirmed: "bg-blue-100 text-blue-800",
  Processing: "bg-purple-100 text-purple-800",
  Dispatched: "bg-orange-100 text-orange-800",
  Delivered: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-800",
  Returned: "bg-gray-200 text-gray-700",
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [updating, setUpdating] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | "all" | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/orders");
    if (res.status === 401) { router.replace("/admin"); return; }
    const data = await res.json();
    setOrders(data.orders || []);
    setLoading(false);
  }, [router]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const updateStatus = async (id: number, status: OrderStatus) => {
    setUpdating(id);
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadOrders();
    setUpdating(null);
  };

  // Delete is offered ONLY for cancelled orders; the server enforces this too.
  const deleteOrder = async (o: Order) => {
    if (!confirm(`Delete order ${o.order_number}? Yeh cancelled order hamesha ke liye delete ho jayega aur wapas nahi aayega.`)) return;
    setDeleting(o.id);
    const res = await fetch(`/api/orders/${o.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Order delete nahi ho saka.");
    }
    if (expanded === o.id) setExpanded(null);
    await loadOrders();
    setDeleting(null);
  };

  const cancelledCount = orders.filter((o) => o.status === "Cancelled").length;

  const deleteAllCancelled = async () => {
    if (!confirm(`Delete all ${cancelledCount} cancelled orders? Yeh sab hamesha ke liye delete ho jayenge aur wapas nahi aayenge.`)) return;
    setDeleting("all");
    const res = await fetch("/api/orders?scope=cancelled", { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Cancelled orders delete nahi ho sakay.");
    }
    setExpanded(null);
    await loadOrders();
    setDeleting(null);
  };

  const filtered = filterStatus === "all" ? orders : orders.filter((o) => o.status === filterStatus);

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Manage</p>
          <h1 className="font-serif-luxury text-3xl text-[#302720]">Orders</h1>
        </div>
        <div className="flex items-center gap-2">
          {cancelledCount > 0 && (
            <button
              type="button"
              onClick={deleteAllCancelled}
              disabled={deleting !== null}
              className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              {deleting === "all" ? "Deleting..." : `Delete all cancelled (${cancelledCount})`}
            </button>
          )}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-xs"
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#A39482]">Loading orders...</p>
      ) : (
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1E9DC]">
                <tr className="border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
                  <th className="px-4 py-3 tracking-wider uppercase">Order</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Customer</th>
                  <th className="px-4 py-3 tracking-wider uppercase">City</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Payment</th>
                  <th className="px-4 py-3 tracking-wider uppercase text-right">Total</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Status</th>
                  <th className="px-4 py-3 tracking-wider uppercase">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C5A5]/30">
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-[#A39482]">No orders found.</td></tr>
                )}
                {filtered.map((o) => (
                  <React.Fragment key={o.id}>
                    <tr
                      className="hover:bg-[#F1E9DC]/50 cursor-pointer"
                      onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                    >
                      <td className="px-4 py-3 font-medium">{o.order_number}</td>
                      <td className="px-4 py-3">
                        {o.customer_name}<br />
                        <span className="text-[#A39482]">{o.phone}</span>
                      </td>
                      <td className="px-4 py-3">{o.city}</td>
                      <td className="px-4 py-3">
                        <span>{o.payment_method}</span>
                        {o.notes && o.notes.includes("Payment SS received") && (
                          <span className="ml-2 inline-block px-2 py-0.5 bg-green-100 text-green-800 text-[10px] rounded font-medium">
                            📸 SS Received
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">PKR {Number(o.total_pkr).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 text-[10px] uppercase tracking-wider rounded ${STATUS_COLORS[o.status] || ""}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={o.status}
                          disabled={updating === o.id}
                          onChange={(e) => updateStatus(o.id, e.target.value as OrderStatus)}
                          className="border border-[#D8C5A5] bg-[#F8F5EF] px-2 py-1 text-[11px]"
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        {o.status === "Cancelled" && (
                          <button
                            type="button"
                            onClick={() => deleteOrder(o)}
                            disabled={deleting !== null}
                            className="ml-2 border border-red-300 bg-red-50 px-2 py-1 text-[11px] text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            {deleting === o.id ? "Deleting..." : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                    {expanded === o.id && o.items && (
                      <tr className="bg-[#F1E9DC]/60">
                        <td colSpan={7} className="px-6 py-4">
                          <p className="font-medium mb-2 text-[#302720]">Order Items — {o.address}, {o.city}</p>
                          <div className="space-y-1.5">
                            {o.items.map((item) => (
                              <div key={item.id} className="flex justify-between text-xs">
                                <span>{item.product_name} ({item.product_code}) × {item.quantity}</span>
                                <span>PKR {(item.price_pkr * item.quantity).toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                          {o.coupon_code && <p className="mt-2 text-xs text-[#8C9583]">Coupon: {o.coupon_code} (-PKR {Number(o.discount_pkr).toLocaleString()})</p>}
                          {o.notes && <p className="mt-2 text-xs text-[#A39482]">Note: {o.notes.replace(/\s*\[SS_MEDIA:[^\]]+\]/g, "")}</p>}
                          {(() => {
                            const match = o.notes?.match(/\[SS_MEDIA:([a-zA-Z0-9_-]+)\]/);
                            if (!match) return null;
                            const mediaUrl = `/api/admin/whatsapp-media/${match[1]}`;
                            return (
                              <div className="mt-3">
                                <p className="text-xs font-medium text-[#302720] mb-1.5">Payment Screenshot:</p>
                                <a href={mediaUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
                                  <img
                                    src={mediaUrl}
                                    alt={`Payment screenshot for ${o.order_number}`}
                                    className="max-w-xs max-h-64 border border-[#D8C5A5] bg-[#F8F5EF] object-contain"
                                  />
                                </a>
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
