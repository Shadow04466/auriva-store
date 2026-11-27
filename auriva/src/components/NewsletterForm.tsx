"use client";

import React, { useState } from "react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(data.message || "Welcome to the AURIVA Circle.");
        setEmail("");
      } else {
        setStatus(data.error || "Unable to subscribe.");
      }
    } catch {
      setStatus("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 bg-[#F8F5EF] border border-[#D8C5A5] px-4 py-3 text-sm text-[#302720] placeholder:text-[#A39482] focus:outline-none focus:border-[#302720]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase hover:bg-[#4a3c31] transition-colors disabled:opacity-50"
        >
          {loading ? "Joining..." : "Join Us"}
        </button>
      </div>
      {status && <p className="mt-3 text-xs text-[#8C9583] tracking-wide">{status}</p>}
    </form>
  );
}
