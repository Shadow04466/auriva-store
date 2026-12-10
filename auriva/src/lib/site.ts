// Single source of truth for the public site URL.
// NEXT_PUBLIC_SITE_URL must be set on Vercel; the auriva.store default
// keeps metadata, sitemap, robots and schema correct even if it is not.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://auriva.store";
