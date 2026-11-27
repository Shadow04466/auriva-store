import React from "react";

export function AurivaWordmark({ dark = true }: { dark?: boolean }) {
  return (
    <span
      className={`font-serif-luxury inline-block text-2xl sm:text-3xl tracking-[0.28em] uppercase font-medium select-none ${
        dark ? "text-[#302720]" : "text-[#F8F5EF]"
      }`}
    >
      AURIVA
    </span>
  );
}

export function AurivaMonogram({ size = 32, dark = true }: { size?: number; dark?: boolean }) {
  const stroke = dark ? "#302720" : "#F8F5EF";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-label="AURIVA Monogram">
      <rect x="2" y="2" width="36" height="36" stroke={stroke} strokeWidth="1" opacity="0.4" />
      <path d="M20 9L11 31M20 9L29 31M14.5 23.5H25.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="square" />
    </svg>
  );
}
