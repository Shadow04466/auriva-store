import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/db";
import { StoreProvider } from "@/components/StoreProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
});

const sans = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AURIVA — Premium Pakistani Women's Unstitched Fashion",
    template: "%s | AURIVA",
  },
  description:
    "Discover AURIVA — luxury Pakistani women's unstitched 2-piece and 3-piece lawn, cotton, and festive ensembles. Nationwide Cash on Delivery across Pakistan.",
  keywords: [
    "Pakistani unstitched suits",
    "Women's lawn suits Pakistan",
    "3 piece unstitched suits",
    "Premium Pakistani lawn",
    "Unstitched dresses online Pakistan",
    "Pakistani women's fashion",
    "Luxury lawn suits Pakistan",
  ],
  openGraph: {
    type: "website",
    siteName: "AURIVA",
    title: "AURIVA — Elegance, Woven in Tradition.",
    description: "Premium Pakistani women's unstitched clothing delivered across Pakistan.",
  },
  twitter: {
    card: "summary_large_image",
    title: "AURIVA — Premium Pakistani Women's Fashion",
    description: "Elegance, Woven in Tradition.",
  },
  icons: {
    icon: "/images/cat-3piece.svg",
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AURIVA",
    url: siteUrl,
    slogan: "Elegance, Woven in Tradition.",
    areaServed: "PK",
  };

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <StoreProvider>
          <Header
            announcementText={settings.announcement_text}
            announcementEnabled={settings.announcement_enabled}
          />
          <main className="flex-1">{children}</main>
          <Footer whatsappNumber={settings.whatsapp_number} />
          <WhatsAppButton whatsappNumber={settings.whatsapp_number} />
        </StoreProvider>
      </body>
    </html>
  );
}
