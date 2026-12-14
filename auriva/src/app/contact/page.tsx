"use client";

import React, { useState } from "react";
import { trackGaWhatsAppClick } from "@/lib/ga";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(data.message);
        setName("");
        setEmail("");
        setPhone("");
        setSubject("");
        setMessage("");
      } else {
        setStatus(data.error || "Unable to send message.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482] mb-2">Customer Support</p>
      <h1 className="font-serif-luxury text-4xl text-[#302720] mb-4">Contact AURIVA</h1>
      <p className="text-sm text-[#302720]/75 mb-6">
        Have a question about fabric details, sizing/cutting, or an existing order? Send us a message below or reach us directly.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-xs">
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-4">
          <p className="uppercase tracking-[0.16em] text-[#A39482] mb-1">WhatsApp</p>
          <a href="https://wa.me/923060446659" target="_blank" rel="noopener noreferrer" onClick={() => trackGaWhatsAppClick("contact_page", "https://wa.me/923060446659")} className="text-[#302720] font-medium hover:underline">
            +92 306 0446659
          </a>
        </div>
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-4">
          <p className="uppercase tracking-[0.16em] text-[#A39482] mb-1">Email</p>
          <a href="mailto:support@auriva.store" className="text-[#302720] font-medium hover:underline">
            support@auriva.store
          </a>
        </div>
        <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-4">
          <p className="uppercase tracking-[0.16em] text-[#A39482] mb-1">Studio</p>
          <p className="text-[#302720] font-medium">Faisalabad, Pakistan</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 bg-[#F1E9DC]/60 p-6 sm:p-8 border border-[#D8C5A5]/50">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name *"
            className="bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone / WhatsApp"
            className="bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
          />
        </div>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Your message *"
          className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase"
        >
          {loading ? "Sending..." : "Send Message"}
        </button>
        {status && <p className="text-xs text-[#8C9583] pt-2">{status}</p>}
      </form>
    </div>
  );
}
