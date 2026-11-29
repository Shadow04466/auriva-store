"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { Order } from "@/lib/types";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchOrder = useCallback(async (num: string, ph: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (ph.trim()) qs.set("phone", ph.trim());
      const res = await fetch(`/api/orders?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) setError(data.error || "Order not found.");
      else setOrder(data.order);
    } catch {
      setError("Unable to check order status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialOrder = params.get("order");
    if (initialOrder) {
      setOrderNumber(initialOrder);
      fetchOrder(initialOrder, "");
    }
  }, [fetchOrder]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchOrder(orderNumber, phone);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-14 sm:py-20">
      <p className="text-[11px] tracking-[0.22em] uppercase text-[#A39482] mb-2">Customer Care</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720] mb-4">Order Tracking</h1>
      <p className="text-sm text-[#302720]/75 mb-8">
        Enter your AURIVA order number (e.g. AUR-123456) and phone number to view live status.
      </p>

      <form onSubmit={handleTrack} className="space-y-4 bg-[#F1E9DC]/60 p-6 border border-[#D8C5A5]/50 mb-8">
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (e.g. AUR-123456)"
          className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
        />
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone Number * (Used at checkout)"
          className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase"
        >
          {loading ? "Checking..." : "Track Order"}
        </button>
      </form>

      {error && <p className="text-sm text-red-700">{error}</p>}

      {order && (
        <div className="border border-[#D8C5A5] bg-[#F8F5EF] p-6 space-y-3 text-sm">
          <div className="flex justify-between items-center border-b border-[#D8C5A5]/50 pb-3">
            <span className="font-serif-luxury text-2xl">{order.order_number}</span>
            <span className="bg-[#302720] text-[#F8F5EF] px-3 py-1 text-xs uppercase tracking-wider">
              {order.status}
            </span>
          </div>
          <p><strong>Customer:</strong> {order.customer_name}</p>
          <p><strong>City:</strong> {order.city}</p>
          <p><strong>Payment:</strong> {order.payment_method}</p>
          <p><strong>Total:</strong> PKR {order.total_pkr.toLocaleString()}</p>
        </div>
      )}
    </div>
  );
}
