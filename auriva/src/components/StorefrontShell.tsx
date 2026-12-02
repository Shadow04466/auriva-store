"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";

export function StorefrontShell({
  children,
  announcementText,
  announcementEnabled,
  whatsappNumber,
}: {
  children: React.ReactNode;
  announcementText: string;
  announcementEnabled: boolean;
  whatsappNumber: string;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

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
      <Footer whatsappNumber={whatsappNumber} />
      <WhatsAppButton whatsappNumber={whatsappNumber} />
    </>
  );
}
