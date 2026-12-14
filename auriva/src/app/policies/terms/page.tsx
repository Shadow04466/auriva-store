import type { Metadata } from "next";
import { WhatsAppLink } from "@/components/WhatsAppLink";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions for shopping with AURIVA.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif-luxury text-2xl text-[#302720]">{title}</h2>
      <div className="space-y-3 text-sm sm:text-base text-[#302720]/85 leading-relaxed">
        {children}
      </div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-8">
      <div className="space-y-5">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482]">Policies</p>
        <h1 className="font-serif-luxury text-4xl text-[#302720]">Terms &amp; Conditions</h1>
        <p className="text-xs uppercase tracking-wider text-[#A39482]">
          Last updated: 12 December 2026
        </p>
        <p className="text-sm sm:text-base text-[#302720]/85 leading-relaxed">
          Welcome to AURIVA. By visiting auriva.store or placing an order with us, you agree
          to these Terms &amp; Conditions and to our{" "}
          <a className="underline" href="/policies/privacy">
            Privacy Policy
          </a>
          . Please read them before ordering.
        </p>
      </div>

      <Section title="Products and prices">
        <p>
          AURIVA sells premium unstitched women&apos;s suits. All prices listed on this
          website are in Pakistani Rupees (PKR). Sale prices apply while the offer is shown
          on the product page. Product availability is subject to stock, and many designs
          are available in limited quantity. Slight colour variations may occur due to
          natural lighting, photography and screen calibration, so the fabric you receive
          may differ slightly in shade from the photos.
        </p>
      </Section>

      <Section title="Orders and confirmation">
        <p>
          When you place an order, please provide accurate details, including your name,
          phone or WhatsApp number, city and complete shipping address. Orders placed via
          Cash on Delivery may require phone or WhatsApp confirmation prior to dispatch. If
          we cannot reach you to confirm, or if an item is no longer in stock, we may cancel
          the order and will inform you.
        </p>
      </Section>

      <Section title="Payment">
        <p>
          We offer Cash on Delivery nationwide in Pakistan, and other payment methods shown
          at checkout, such as bank deposit, Easypaisa or JazzCash, where available. For
          Cash on Delivery, please keep the order amount ready to pay the rider on delivery.
        </p>
      </Section>

      <Section title="Delivery">
        <p>
          We deliver across Pakistan, normally within 2–4 working days in major cities and
          3–5 working days nationwide. Shipping charges, where they apply, are shown at
          checkout; delivery is free on orders above PKR 6,000. Delivery times are estimates
          and may vary due to courier delays, weather or public holidays. See our{" "}
          <a className="underline" href="/policies/shipping">
            Shipping Policy
          </a>{" "}
          for details.
        </p>
      </Section>

      <Section title="Exchanges and returns">
        <p>
          If you receive a damaged or incorrect article, you may request an exchange or
          return within 7 days of delivery, provided the fabric is unwashed, unused and in
          its original packaging with tags intact. See our{" "}
          <a className="underline" href="/policies/returns">
            Returns Policy
          </a>{" "}
          for how to request an exchange.
        </p>
      </Section>

      <Section title="Your information and advertising">
        <p>
          The information you provide, such as your name, phone number, email address, city
          and address, is used to process, confirm and deliver your order. Our website also
          uses cookies and the Meta Pixel, including automatic advanced matching, which may
          share hashed customer information with Meta Platforms to measure our advertising
          and show relevant AURIVA ads. By using this website and placing an order, you
          agree to this processing as described in our{" "}
          <a className="underline" href="/policies/privacy">
            Privacy Policy
          </a>
          .
        </p>
      </Section>

      <Section title="Use of this website">
        <p>
          All content on this website, including the AURIVA name, logo, product photos and
          descriptions, belongs to AURIVA and may not be copied or used commercially without
          our permission. You agree not to misuse this website, place false orders, or
          interfere with its operation.
        </p>
      </Section>

      <Section title="Liability and governing law">
        <p>
          We work to keep product information, prices and availability accurate, but errors
          may occasionally occur; if an error affects your order, we will contact you before
          dispatch. To the extent permitted by law, AURIVA is not liable for indirect losses
          arising from use of this website or delayed delivery by third-party couriers.
          These terms are governed by the laws of Pakistan.
        </p>
      </Section>

      <Section title="Changes to these terms">
        <p>
          We may update these Terms &amp; Conditions from time to time. The updated version
          will be posted on this page with a new &ldquo;last updated&rdquo; date, and will
          apply to orders placed after that date.
        </p>
      </Section>

      <Section title="Contact us">
        <p>
          AURIVA, Faisalabad, Pakistan.
          <br />
          Email:{" "}
          <a className="underline" href="mailto:support@auriva.store">
            support@auriva.store
          </a>
          <br />
          WhatsApp:{" "}
          <WhatsAppLink className="underline" href="https://wa.me/923060446659" source="terms">
            +92 306 0446659
          </WhatsAppLink>
        </p>
      </Section>
    </div>
  );
}
