import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "AURIVA Admin", template: "%s | AURIVA Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#F1E9DC]">{children}</div>;
}
