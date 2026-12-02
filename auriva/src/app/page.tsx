import React from "react";
import { getProducts, getSettings } from "@/lib/db";
import { StitchLookbookHome } from "@/components/StitchLookbookHome";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, allProducts] = await Promise.all([
    getSettings(),
    getProducts(),
  ]);

  return <StitchLookbookHome settings={settings} products={allProducts} />;
}
