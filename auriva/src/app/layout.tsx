import type { Metadata } from "next";
import Script from "next/script";
import { Baskervville, Cormorant_Garamond, Manrope, PT_Sans } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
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

const siteUrl = SITE_URL;

// Meta Pixel (Events Manager dataset for AURIVA ads).
const META_PIXEL_ID = "1424279786183019";

// Google Analytics 4 (property "auriva.store", PKR, Pakistan time).
const GA_MEASUREMENT_ID = "G-PF7SENMZQY";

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
  verification: {
    other: {
      "p:domain_verify": "bd39f349f98ce4f217481f24f863ae89",
    },
  },
};

export const revalidate = 300;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "AURIVA",
    url: siteUrl,
    slogan: "Elegance, Woven in Tradition.",
    description:
      "AURIVA is a premium Pakistani women's unstitched clothing brand from Faisalabad — 2-piece and 3-piece lawn, cotton, jacquard and chiffon suits with nationwide Cash on Delivery.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Faisalabad",
      addressCountry: "PK",
    },
    areaServed: "PK",
    sameAs: [settings.instagram_url, settings.facebook_url, settings.tiktok_url].filter(
      (u): u is string => typeof u === "string" && u.length > 0
    ),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: settings.whatsapp_number ? `+${settings.whatsapp_number}` : undefined,
      areaServed: "PK",
      availableLanguage: ["English", "Urdu"],
    },
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: "AURIVA",
    publisher: { "@id": `${siteUrl}/#organization` },
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${baskervville.variable} ${ptSans.variable}`}>
      <body className="min-h-screen flex flex-col">
        {/* Meta Pixel Code */}
        <Script id="meta-pixel" strategy="beforeInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`}
        </Script>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
        {/* End Meta Pixel Code */}
        {/* Google Analytics 4 (gtag.js). Enhanced measurement tracks SPA
            history changes, so no manual pageview code is needed. */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
        </Script>
        {/* End Google Analytics 4 */}
        <JsonLd data={orgSchema} />
        <JsonLd data={websiteSchema} />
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
