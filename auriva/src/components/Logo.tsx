import React from "react";

export function AurivaWordmark({
  dark = true,
  showMonogram = true,
  className = "",
}: {
  dark?: boolean;
  showMonogram?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 select-none ${className}`}>
      {showMonogram && (
        <img
          src={dark ? "/images/auriva-logo-light.png" : "/images/auriva-logo-dark.png"}
          alt=""
          aria-hidden="true"
          className="h-11 sm:h-12 w-auto object-contain shrink-0"
        />
      )}
      <span className={`flex flex-col leading-none ${showMonogram ? "text-left" : "text-center items-center"}`}>
        <span
          style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
          className={`text-2xl sm:text-[28px] tracking-[0.28em] uppercase font-normal ${
            dark ? "text-[#1C1C18]" : "text-[#F8F5EF]"
          }`}
        >
          AURIVA
        </span>
        <span
          style={{ fontFamily: "var(--font-sans), sans-serif" }}
          className={`hidden sm:block text-[8px] sm:text-[9px] tracking-[0.24em] uppercase mt-1 ${
            dark ? "text-[#6C5C48]" : "text-[#D8C5A5]"
          }`}
        >
          Elegance in Every Thread
        </span>
      </span>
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
