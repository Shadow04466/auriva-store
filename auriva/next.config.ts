import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Sirf `next dev` ke liye: Cloudflare bindings local dev mein available
// karata hai. Production build/deploy par is ka koi asar nahi.
initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  poweredByHeader: false, // Remove X-Powered-By: Next.js header

  images: {
    // Cloudflare Workers/OpenNext: Next image optimizer /_next/image
    // product API images par 404 deta hai (verified live 2026-12-21),
    // jabke /api/product-images direct 200 JPEG deta hai. Is liye
    // optimizer OFF — images direct serve hongi.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1600],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 600],
    minimumCacheTTL: 86400,
  },

  experimental: {
    // Tree-shake lucide-react imports instead of bundling the whole icon set.
    optimizePackageImports: ["lucide-react"],
  },

  async redirects() {
    return [
      {
        source: "/products/sana-cream-linen-2pc",
        destination: "/products/sana-cream-lawn-2pc",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(self), usb=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              process.env.NODE_ENV === "development"
                ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://connect.facebook.net https://www.googletagmanager.com"
                : "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://connect.facebook.net https://www.googletagmanager.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https:",
              "connect-src 'self' https:",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      {
        // Static images are content-hashed by Next or versioned files:
        // cache them for a year on the CDN / browser.
        source: "/images/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Extra: prevent admin routes from being cached by CDN
        source: "/admin/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate",
          },
        ],
      },
      {
        // No-cache for all API routes
        source: "/api/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
