"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { trackEvent } from "@/lib/track";
import { trackMetaPageView } from "@/lib/meta-pixel";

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
  const firstPathname = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || isAdmin) return;
    trackEvent({ eventType: "pageview", path: pathname });
    // Meta base code fires PageView on first load only. Fire one per
    // client-side route change after that, so Meta can tell which pages
    // (Shop, New Arrivals, Festive Edit, suit, checkout) were visited.
    if (firstPathname.current === null) {
      firstPathname.current = pathname;
    } else if (firstPathname.current !== pathname) {
      firstPathname.current = pathname;
      trackMetaPageView(pathname);
    }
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
