import type { Metadata } from "next";
import { WhatsAppLink } from "@/components/WhatsAppLink";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How AURIVA collects, uses and protects customer information, including cookies and the Meta Pixel used for advertising measurement.",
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

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-14 sm:py-20 space-y-8">
      <div className="space-y-5">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482]">Policies</p>
        <h1 className="font-serif-luxury text-4xl text-[#302720]">Privacy Policy</h1>
        <p className="text-xs uppercase tracking-wider text-[#A39482]">
          Last updated: 12 December 2026
        </p>
        <p className="text-sm sm:text-base text-[#302720]/85 leading-relaxed">
          AURIVA respects your privacy. This policy explains what information we collect when
          you visit auriva.store or place an order with us, how we use it, and the choices you
          have. We do not sell your personal information.
        </p>
      </div>

      <Section title="Information you give us">
        <p>
          When you place an order, contact us, or track an order, we may collect your name,
          phone or WhatsApp number, email address (if you provide it), city, area, postal
          code, shipping address, and details of the items you order and the payment method
          you choose. We use this information to process, confirm and deliver your order,
          arrange Cash on Delivery or other payment, handle exchanges, and respond to your
          messages.
        </p>
        <p>
          We do not collect or store debit or credit card details on this website. AURIVA
          does not ask for your date of birth or gender on this website.
        </p>
      </Section>

      <Section title="Information collected automatically">
        <p>
          When you browse our website, we and our service providers may automatically collect
          information such as the pages and products you view, items you add to your bag or
          wishlist, your browser and device type, and general usage information. Your bag
          and wishlist are stored in your browser so they are still there when you return.
        </p>
      </Section>

      <Section title="Cookies, Meta Pixel and advanced matching">
        <p>
          We use cookies and similar technologies, including the Meta Pixel, on auriva.store.
          The Meta Pixel helps us understand how visitors use our website, measure how our
          Facebook and Instagram advertising performs, attribute orders to our ads, and show
          relevant AURIVA ads to people who have visited our website (remarketing) or to
          similar audiences.
        </p>
        <p>
          We have enabled Meta&apos;s automatic advanced matching. This means that where you
          provide customer information on our website — such as your email address, phone
          number, first and last name, town or city, postal code, and country — that
          information may be hashed (converted into a coded form) in your browser and shared
          with Meta Platforms so Meta can match website visitors to Meta user accounts and
          attribute conversions to our advertising. Meta processes this information in
          accordance with its own privacy policy.
        </p>
        <p>
          By using our website and providing your information, you agree to this use of
          cookies and the Meta Pixel as described in this policy.
        </p>
      </Section>

      <Section title="Who we share information with">
        <p>
          We share information only where needed to run our store: with Meta Platforms for
          advertising measurement and remarketing as described above; with courier and
          delivery partners so they can deliver your order; and with the hosting, analytics
          and communication service providers that help us operate this website and confirm
          orders by phone or WhatsApp. We never sell customer data, and we do not share it
          with unauthorized third parties.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can block or delete cookies in your browser settings, although some parts of
          the website, such as your bag, may then not work as expected. You can also control
          how Meta uses your information for ads in your Meta account&apos;s ad preferences
          and privacy settings.
        </p>
        <p>
          You may contact us at any time to ask what personal information we hold about you,
          or to request that we correct or delete it, subject to records we must keep for
          completed orders and legal or accounting purposes.
        </p>
      </Section>

      <Section title="How long we keep information and security">
        <p>
          We keep order information for as long as needed to deliver your order, handle
          exchanges, and meet our legal and accounting obligations. We take reasonable
          measures to protect the information we hold, but no method of transmission or
          storage over the internet is completely secure.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          We may update this policy from time to time, for example when we add new features
          or advertising tools. The updated version will be posted on this page with a new
          &ldquo;last updated&rdquo; date.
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
          <WhatsAppLink className="underline" href="https://wa.me/923060446659" source="privacy_policy">
            +92 306 0446659
          </WhatsAppLink>
        </p>
      </Section>
    </div>
  );
}
