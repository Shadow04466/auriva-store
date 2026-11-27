"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import type { Coupon } from "@/lib/types";

export default function AdminCouponsPage() {
  const router = useRouter();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState(10);
  const [minOrder, setMinOrder] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/coupons");
    if (res.status === 401) { router.replace("/admin"); return; }
    const data = await res.json();
    setCoupons(data.coupons || []);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, discount_type: type, discount_value: value, min_order_pkr: minOrder }),
    });
    setCode(""); setValue(10); setMinOrder(0);
    await load();
    setSaving(false);
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this coupon?")) return;
    setDeleting(id);
    await fetch(`/api/coupons?id=${id}`, { method: "DELETE" });
    await load();
    setDeleting(null);
  };

  return (
    <AdminShell>
      <div className="mb-6">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Manage</p>
        <h1 className="font-serif-luxury text-3xl text-[#302720]">Discount Coupons</h1>
      </div>

      <form onSubmit={addCoupon} className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">Code</label>
          <input
            required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. EID20"
            className="w-full border border-[#D8C5A5] bg-[#F1E9DC] px-3 py-2 text-xs uppercase"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")}
            className="w-full border border-[#D8C5A5] bg-[#F1E9DC] px-3 py-2 text-xs">
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed (PKR)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">
            Value ({type === "percent" ? "%" : "PKR"})
          </label>
          <input type="number" required min={1} value={value} onChange={(e) => setValue(Number(e.target.value))}
            className="w-full border border-[#D8C5A5] bg-[#F1E9DC] px-3 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">Min Order (PKR)</label>
          <input type="number" min={0} value={minOrder} onChange={(e) => setMinOrder(Number(e.target.value))}
            className="w-full border border-[#D8C5A5] bg-[#F1E9DC] px-3 py-2 text-xs" />
        </div>
        <button type="submit" disabled={saving}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider disabled:opacity-50">
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>

      <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#F1E9DC] border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
            <tr>
              <th className="px-4 py-3 tracking-wider uppercase">Code</th>
              <th className="px-4 py-3 tracking-wider uppercase">Type</th>
              <th className="px-4 py-3 tracking-wider uppercase">Value</th>
              <th className="px-4 py-3 tracking-wider uppercase">Min Order</th>
              <th className="px-4 py-3 tracking-wider uppercase">Status</th>
              <th className="px-4 py-3 tracking-wider uppercase">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8C5A5]/30">
            {coupons.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-[#A39482]">No coupons yet.</td></tr>
            )}
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-[#F1E9DC]/40">
                <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                <td className="px-4 py-3 capitalize">{c.discount_type}</td>
                <td className="px-4 py-3">{c.discount_type === "percent" ? `${c.discount_value}%` : `PKR ${c.discount_value}`}</td>
                <td className="px-4 py-3">PKR {c.min_order_pkr.toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={c.active ? "text-green-700" : "text-red-600"}>{c.active ? "Active" : "Inactive"}</span>
                </td>
                <td className="px-4 py-3">
                  <button type="button" disabled={deleting === c.id} onClick={() => remove(c.id)} className="text-red-400 hover:text-red-700 disabled:opacity-40">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
