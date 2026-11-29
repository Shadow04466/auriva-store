import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shopping Bag",
  description: "Review your selected AURIVA unstitched 2-piece and 3-piece ensembles before checkout.",
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
