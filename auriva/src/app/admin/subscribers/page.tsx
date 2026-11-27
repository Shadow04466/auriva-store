"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import AdminShell from "@/components/AdminShell";

export default function AdminSubscribersPage() {
  const router = useRouter();
  const [subs, setSubs] = useState<{ id: number; email: string; created_at: string }[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/newsletter");
    if (res.status === 401) { router.replace("/admin"); return; }
    const data = await res.json();
    setSubs(data.subscribers || []);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const download = () => {
    const csv = ["Email,Date", ...subs.map((s) => `${s.email},${s.created_at}`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "auriva-subscribers.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Manage</p>
          <h1 className="font-serif-luxury text-3xl text-[#302720]">Newsletter Subscribers</h1>
        </div>
        {subs.length > 0 && (
          <button type="button" onClick={download}
            className="flex items-center gap-2 px-5 py-2.5 border border-[#302720] text-xs uppercase tracking-wider hover:bg-[#302720] hover:text-[#F8F5EF]">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        )}
      </div>
      <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#F1E9DC] border-b border-[#D8C5A5]/50 text-[#A39482] text-left">
            <tr>
              <th className="px-4 py-3 tracking-wider uppercase">#</th>
              <th className="px-4 py-3 tracking-wider uppercase">Email</th>
              <th className="px-4 py-3 tracking-wider uppercase">Subscribed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8C5A5]/30">
            {subs.length === 0 && (
              <tr><td colSpan={3} className="px-4 py-6 text-center text-[#A39482]">No subscribers yet.</td></tr>
            )}
            {subs.map((s, i) => (
              <tr key={s.id} className="hover:bg-[#F1E9DC]/40">
                <td className="px-4 py-3 text-[#A39482]">{i + 1}</td>
                <td className="px-4 py-3 font-medium">{s.email}</td>
                <td className="px-4 py-3 text-[#A39482]">{new Date(s.created_at).toLocaleDateString("en-PK")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
