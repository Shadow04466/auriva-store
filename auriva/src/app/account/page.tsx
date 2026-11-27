"use client";

import React, { useState } from "react";
import type { Order } from "@/lib/types";

export default function AccountPage() {
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);

  const lookupOrders = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/orders?phone=${encodeURIComponent(phone.trim())}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20">
      <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Customer Account</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720] mb-4">Your Order History</h1>
      <p className="text-sm text-[#302720]/75 mb-6">
        Enter the phone number used during checkout to view your AURIVA orders.
      </p>

      <form onSubmit={lookupOrders} className="flex flex-col sm:flex-row gap-3 mb-10">
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0300-1234567"
          className="flex-1 bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
        />
        <button type="submit" disabled={loading} className="px-7 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider">
          {loading ? "Loading..." : "View Orders"}
        </button>
      </form>

      {orders && orders.length === 0 && (
        <p className="text-sm text-[#A39482]">No orders found for this phone number.</p>
      )}

      {orders && orders.length > 0 && (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="border border-[#D8C5A5] bg-[#F1E9DC]/40 p-5 text-sm flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <p className="font-serif-luxury text-xl">{o.order_number}</p>
                <p className="text-xs text-[#A39482]">{o.city} · {o.payment_method}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">PKR {o.total_pkr.toLocaleString()}</p>
                <span className="inline-block mt-1 px-2.5 py-0.5 bg-[#302720] text-[#F8F5EF] text-[10px] uppercase tracking-wider">
                  {o.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
