"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AurivaWordmark } from "@/components/Logo";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/admin/login")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) router.replace("/admin/dashboard");
        if (d.totpEnabled) setTotpEnabled(true);
      })
      .catch(() => {});
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, totpCode }),
      });
      const data = await res.json();
      if (res.ok) {
        router.replace("/admin/dashboard");
      } else {
        setError(data.error || "Invalid password.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#302720] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8 flex flex-col items-center">
          <AurivaWordmark dark={false} className="mb-2" />
          <p className="text-[#A39482] text-xs tracking-[0.2em] uppercase">Admin Dashboard</p>
        </div>
        <form onSubmit={handleLogin} className="bg-[#F8F5EF] p-8 space-y-4">
          <h1 className="font-serif-luxury text-2xl text-[#302720] mb-2">Sign In</h1>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin Password"
            autoFocus
            className="w-full border border-[#D8C5A5] px-4 py-2.5 text-sm bg-[#F1E9DC] focus:outline-none focus:border-[#302720]"
          />
          {totpEnabled && (
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="6-Digit 2FA Code"
              className="w-full border border-[#D8C5A5] px-4 py-2.5 text-sm bg-[#F1E9DC] focus:outline-none focus:border-[#302720]"
            />
          )}
          {error && <p className="text-xs text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#302720] text-[#F8F5EF] py-3 text-xs tracking-[0.18em] uppercase hover:bg-[#493b31] disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>
        <p className="text-center text-[#A39482] text-xs mt-4">Contact your administrator for access.</p>
      </div>
    </div>
  );
}
