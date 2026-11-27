"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X, Check } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import type { FaqItem } from "@/lib/types";

export default function AdminFaqsPage() {
  const router = useRouter();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [editing, setEditing] = useState<{ id: number | null; question: string; answer: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/faqs");
    if (res.status === 401) { router.replace("/admin"); return; }
    const data = await res.json();
    setFaqs(data.faqs || []);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    setEditing(null);
    await load();
    setSaving(false);
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this FAQ?")) return;
    await fetch(`/api/admin/faqs?id=${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Manage</p>
          <h1 className="font-serif-luxury text-3xl text-[#302720]">FAQs</h1>
        </div>
        <button type="button" onClick={() => setEditing({ id: null, question: "", answer: "" })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider">
          <Plus className="w-4 h-4" /> Add FAQ
        </button>
      </div>

      {editing && (
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5 mb-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-serif-luxury text-xl">{editing.id ? "Edit FAQ" : "New FAQ"}</h2>
            <button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5 text-[#A39482]" /></button>
          </div>
          <input
            value={editing.question}
            onChange={(e) => setEditing((f) => ({ ...f!, question: e.target.value }))}
            placeholder="Question"
            className="w-full border border-[#D8C5A5] bg-[#F1E9DC] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={editing.answer}
            onChange={(e) => setEditing((f) => ({ ...f!, answer: e.target.value }))}
            placeholder="Answer"
            className="w-full border border-[#D8C5A5] bg-[#F1E9DC] px-3 py-2 text-sm"
          />
          <div className="flex gap-3">
            <button type="button" onClick={save} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider disabled:opacity-50">
              <Check className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-5 py-2.5 border border-[#D8C5A5] text-xs uppercase">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {faqs.length === 0 && <p className="text-sm text-[#A39482]">No FAQs yet.</p>}
        {faqs.map((faq) => (
          <div key={faq.id} className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-4">
            <div className="flex justify-between items-start gap-3">
              <div className="flex-1">
                <p className="font-medium text-sm">{faq.question}</p>
                <p className="text-xs text-[#302720]/75 mt-1">{faq.answer}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button type="button" onClick={() => setEditing({ id: faq.id, question: faq.question, answer: faq.answer })}
                  className="text-[#A39482] hover:text-[#302720]"><Pencil className="w-4 h-4" /></button>
                <button type="button" onClick={() => remove(faq.id)}
                  className="text-red-400 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
