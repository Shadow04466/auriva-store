"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { trackEvent } from "@/lib/track";

export function StorefrontShell({
  children,
  announcementText,
  announcementEnabled,
  whatsappNumber,
  instagramUrl,
  facebookUrl,
  tiktokUrl,
}: {
  children: React.ReactNode;
  announcementText: string;
  announcementEnabled: boolean;
  whatsappNumber: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    if (!pathname || isAdmin) return;
    trackEvent({ eventType: "pageview", path: pathname });
  }, [pathname, isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <Header
        announcementText={announcementText}
        announcementEnabled={announcementEnabled}
      />
      <main className="flex-1">{children}</main>
      <Footer
        whatsappNumber={whatsappNumber}
        instagramUrl={instagramUrl}
        facebookUrl={facebookUrl}
        tiktokUrl={tiktokUrl}
      />
      <WhatsAppButton whatsappNumber={whatsappNumber} />
    </>
  );
}
