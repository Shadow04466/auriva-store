"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { trackGaWhatsAppClick } from "@/lib/ga";

export function WhatsAppButton({ whatsappNumber }: { whatsappNumber: string }) {
  const href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    "Assalam-o-Alaikum AURIVA! I would like assistance with an outfit."
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with AURIVA on WhatsApp"
      onClick={() => trackGaWhatsAppClick("floating_button", href)}
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-[#302720] text-[#F8F5EF] px-4 py-3 rounded-full shadow-lg border border-[#D8C5A5]/50 hover:bg-[#8C9583] transition-colors"
    >
      <MessageCircle className="w-4 h-4" />
      <span className="text-xs tracking-[0.14em] uppercase hidden sm:inline">WhatsApp</span>
    </a>
  );
}
