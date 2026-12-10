import type { Metadata } from "next";
import { Baskervville, Cormorant_Garamond, Manrope, PT_Sans } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/db";
import { StoreProvider } from "@/components/StoreProvider";
import { StorefrontShell } from "@/components/StorefrontShell";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  // Logo wordmark + heading fallback only ever render at weight 400.
  weight: ["400"],
  variable: "--font-serif",
});

const sans = Manrope({
  subsets: ["latin"],
  // Tagline + body fallback only ever render at weight 400.
  weight: ["400"],
  variable: "--font-sans",
});

const baskervville = Baskervville({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-baskervville",
});

const ptSans = PT_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-pt-sans",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AURIVA — Premium Pakistani Women's Fashion",
    template: "%s | AURIVA",
  },
  description:
    "Discover AURIVA — luxury Pakistani women's 2-piece and 3-piece lawn, cotton, and festive ensembles. Nationwide Cash on Delivery across Pakistan.",
  keywords: [
    "Pakistani suits",
    "Women's lawn suits Pakistan",
    "3 piece suits",
    "Premium Pakistani lawn",
    "dresses online Pakistan",
    "Pakistani women's fashion",
    "Luxury lawn suits Pakistan",
  ],
  openGraph: {
    type: "website",
    siteName: "AURIVA",
    title: "AURIVA — Elegance, Woven in Tradition.",
    description: "Premium Pakistani women's clothing delivered across Pakistan.",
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

export const revalidate = 300;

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
    <html lang="en" className={`${serif.variable} ${sans.variable} ${baskervville.variable} ${ptSans.variable}`}>
      <body className="min-h-screen flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <StoreProvider>
          <StorefrontShell
            announcementText={settings.announcement_text}
            announcementEnabled={settings.announcement_enabled}
            whatsappNumber={settings.whatsapp_number}
            instagramUrl={settings.instagram_url}
            facebookUrl={settings.facebook_url}
            tiktokUrl={settings.tiktok_url}
          >
            {children}
          </StorefrontShell>
        </StoreProvider>
      </body>
    </html>
  );
}
