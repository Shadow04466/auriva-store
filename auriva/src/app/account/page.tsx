"use client";

import React, { useState } from "react";
import type { Order } from "@/lib/types";

export default function AccountPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const qs = new URLSearchParams({
        orderNumber: orderNumber.trim(),
        phone: phone.trim(),
      });
      const res = await fetch(`/api/orders?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order || null);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20">
      <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Customer Account</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720] mb-4">Your Order Lookup</h1>
      <p className="text-sm text-[#302720]/75 mb-6">
        For your privacy, please enter both your Order Number and the phone number used during checkout.
      </p>

      <form onSubmit={lookupOrder} className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (e.g. AUR-123456)"
          className="bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
        />
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0300-1234567"
          className="bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
        />
        <button type="submit" disabled={loading} className="px-7 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider">
          {loading ? "Loading..." : "View Order"}
        </button>
      </form>

      {error && <p className="text-sm text-red-700">{error}</p>}

      {order && (
        <div className="border border-[#D8C5A5] bg-[#F1E9DC]/40 p-5 text-sm flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <p className="font-serif-luxury text-xl">{order.order_number}</p>
            <p className="text-xs text-[#A39482]">{order.city} · {order.payment_method}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">PKR {order.total_pkr.toLocaleString()}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 bg-[#302720] text-[#F8F5EF] text-[10px] uppercase tracking-wider">
              {order.status}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
