import { redirect } from "next/navigation";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; search?: string }>;
}) {
  const sp = await searchParams;
  const query = (sp.q || sp.search || "").trim();
  redirect(query ? `/shop?search=${encodeURIComponent(query)}` : "/shop");
}
