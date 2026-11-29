import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your AURIVA order with nationwide Cash on Delivery, Bank Transfer, Easypaisa, or JazzCash.",
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
