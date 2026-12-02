"use client";

import React from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#F1E9DC] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#F8F5EF] border border-[#D8C5A5] p-6 space-y-4">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482]">AURIVA Admin</p>
        <h1 className="font-serif-luxury text-2xl text-[#302720]">Something went wrong</h1>
        <p className="text-xs text-[#302720]/80 break-words">
          {error.message || "Unexpected error loading admin page."}
          {error.digest ? ` (Digest: ${error.digest})` : ""}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider"
          >
            Try Again
          </button>
          <a
            href="/admin"
            className="px-4 py-2 border border-[#302720] text-[#302720] text-xs uppercase tracking-wider"
          >
            Back to Sign In
          </a>
        </div>
      </div>
    </div>
  );
}
