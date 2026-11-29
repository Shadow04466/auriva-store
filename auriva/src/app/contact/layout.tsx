import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Reach AURIVA customer support via WhatsApp, email, or our contact form for fabric details and order assistance.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
