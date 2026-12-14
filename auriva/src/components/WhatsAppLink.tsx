"use client";

import React from "react";
import { trackGaWhatsAppClick } from "@/lib/ga";

// WhatsApp anchor with GA4 whatsapp_click tracking, for use inside
// server components (footer, policy pages) that cannot take onClick.
export function WhatsAppLink({
  href,
  source,
  className,
  ariaLabel,
  title,
  children,
}: {
  href: string;
  source: string;
  className?: string;
  ariaLabel?: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={title}
      className={className}
      onClick={() => trackGaWhatsAppClick(source, href)}
    >
      {children}
    </a>
  );
}
