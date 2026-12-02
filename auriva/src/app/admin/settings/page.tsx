"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import type { StoreSettings } from "@/lib/types";
import { STORE_THEMES, type StoreThemeId } from "@/lib/themes";

export default function AdminSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/settings");
    if (res.status === 401) { router.replace("/admin"); return; }
    const data = await res.json();
    setSettings(data.settings);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        announcement_text: settings.announcement_text,
        announcement_enabled: String(settings.announcement_enabled),
        hero_title: settings.hero_title,
        hero_subtitle: settings.hero_subtitle,
        campaign_title: settings.campaign_title,
        whatsapp_number: settings.whatsapp_number,
        default_shipping_pkr: String(settings.default_shipping_pkr),
        free_shipping_threshold_pkr: String(settings.free_shipping_threshold_pkr),
        return_policy_text: settings.return_policy_text,
        shipping_policy_text: settings.shipping_policy_text,
        jazzcash_title: settings.jazzcash_title,
        jazzcash_number: settings.jazzcash_number,
        easypaisa_title: settings.easypaisa_title,
        easypaisa_number: settings.easypaisa_number,
        bank_name: settings.bank_name,
        bank_account_title: settings.bank_account_title,
        bank_account_number: settings.bank_account_number,
        payment_qr_url: settings.payment_qr_url,
        cod_instructions: settings.cod_instructions,
        instagram_url: settings.instagram_url,
        facebook_url: settings.facebook_url,
        tiktok_url: settings.tiktok_url,
        store_theme: settings.store_theme,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const applyTheme = async (themeId: StoreThemeId) => {
    setSettings((s) => s && ({ ...s, store_theme: themeId }));
    setSaving(true);
    setSaved(false);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ store_theme: themeId }),
    });
    document.documentElement.setAttribute("data-theme", themeId);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const saveSocialLinks = async () => {
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        instagram_url: settings.instagram_url,
        facebook_url: settings.facebook_url,
        tiktok_url: settings.tiktok_url,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (!settings) return (
    <AdminShell>
      <p className="text-sm text-[#A39482]">Loading settings...</p>
    </AdminShell>
  );

  return (
    <AdminShell>
      <div className="mb-6">
        <p className="text-[11px] tracking-[0.2em] uppercase text-[#A39482] mb-1">Configuration</p>
        <h1 className="font-serif-luxury text-3xl text-[#302720]">Store Settings</h1>
      </div>

      <form onSubmit={save} className="space-y-6 max-w-3xl">
        <Section title="Store Theme (5 Luxury Palettes)">
          <p className="text-xs text-[#A39482]">
            Apne store ke liye koi bhi theme select karein — click karte hi live store par apply ho jayegi.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STORE_THEMES.map((t) => {
              const active = (settings.store_theme || "ivory-espresso") === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTheme(t.id)}
                  className={`text-left p-4 border transition-all ${
                    active
                      ? "border-[#302720] ring-1 ring-[#302720] bg-[#F1E9DC]"
                      : "border-[#D8C5A5] bg-[#F8F5EF] hover:border-[#302720]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="w-5 h-5 rounded-full border border-black/15" style={{ backgroundColor: t.colors.bg }} />
                    <span className="w-5 h-5 rounded-full border border-black/15" style={{ backgroundColor: t.colors.surface }} />
                    <span className="w-5 h-5 rounded-full border border-black/15" style={{ backgroundColor: t.colors.primary }} />
                    <span className="w-5 h-5 rounded-full border border-black/15" style={{ backgroundColor: t.colors.accent }} />
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-serif-luxury text-base text-[#302720] font-medium">{t.name}</span>
                    {active && (
                      <span className="text-[10px] uppercase tracking-wider bg-[#302720] text-[#F8F5EF] px-2 py-0.5">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A39482] leading-snug">{t.subtitle}</p>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Announcement Bar">
          <label className="flex items-center gap-2 text-xs mb-3">
            <input
              type="checkbox"
              checked={settings.announcement_enabled}
              onChange={(e) => setSettings((s) => s && ({ ...s, announcement_enabled: e.target.checked }))}
              className="accent-[#302720]"
            />
            Show announcement bar
          </label>
          <Field label="Announcement Text">
            <input
              value={settings.announcement_text}
              onChange={(e) => setSettings((s) => s && ({ ...s, announcement_text: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
        </Section>

        <Section title="Hero Section">
          <Field label="Hero Title">
            <input
              value={settings.hero_title}
              onChange={(e) => setSettings((s) => s && ({ ...s, hero_title: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Hero Subtitle">
            <textarea
              rows={2}
              value={settings.hero_subtitle}
              onChange={(e) => setSettings((s) => s && ({ ...s, hero_subtitle: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Campaign Banner Title">
            <input
              value={settings.campaign_title}
              onChange={(e) => setSettings((s) => s && ({ ...s, campaign_title: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
        </Section>

        <Section title="Contact & Delivery">
          <Field label="WhatsApp Number (923xxxxxxxxx)">
            <input
              value={settings.whatsapp_number}
              onChange={(e) => setSettings((s) => s && ({ ...s, whatsapp_number: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Default Shipping (PKR)">
              <input
                type="number"
                value={settings.default_shipping_pkr}
                onChange={(e) => setSettings((s) => s && ({ ...s, default_shipping_pkr: Number(e.target.value) }))}
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Free Delivery Above (PKR)">
              <input
                type="number"
                value={settings.free_shipping_threshold_pkr}
                onChange={(e) => setSettings((s) => s && ({ ...s, free_shipping_threshold_pkr: Number(e.target.value) }))}
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
          </div>
        </Section>

        <Section title="Social Media Links (Footer)">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Instagram URL">
              <input
                value={settings.instagram_url}
                onChange={(e) => setSettings((s) => s && ({ ...s, instagram_url: e.target.value }))}
                placeholder="https://instagram.com/aurivaofficial"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Facebook URL">
              <input
                value={settings.facebook_url}
                onChange={(e) => setSettings((s) => s && ({ ...s, facebook_url: e.target.value }))}
                placeholder="https://facebook.com/aurivaofficial"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="TikTok URL">
              <input
                value={settings.tiktok_url}
                onChange={(e) => setSettings((s) => s && ({ ...s, tiktok_url: e.target.value }))}
                placeholder="https://tiktok.com/@aurivaofficial"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={saveSocialLinks}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider hover:bg-[#493b31] disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Add / Save Social Links"}
            </button>
            <span className="text-[11px] text-[#A39482]">Leave any field blank to hide that icon in the footer.</span>
          </div>
        </Section>

        <Section title="Payment Accounts &amp; QR (Web + WhatsApp Bot)">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="JazzCash Account Holder Name">
              <input
                value={settings.jazzcash_title}
                onChange={(e) => setSettings((s) => s && ({ ...s, jazzcash_title: e.target.value }))}
                placeholder="e.g. Shahbaz Ali"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="JazzCash Number">
              <input
                value={settings.jazzcash_number}
                onChange={(e) => setSettings((s) => s && ({ ...s, jazzcash_number: e.target.value }))}
                placeholder="0305-2837483"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Easypaisa Account Holder Name">
              <input
                value={settings.easypaisa_title}
                onChange={(e) => setSettings((s) => s && ({ ...s, easypaisa_title: e.target.value }))}
                placeholder="e.g. Shahbaz Ali"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Easypaisa Number">
              <input
                value={settings.easypaisa_number}
                onChange={(e) => setSettings((s) => s && ({ ...s, easypaisa_number: e.target.value }))}
                placeholder="0305-2837483"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <Field label="Bank Name">
              <input
                value={settings.bank_name}
                onChange={(e) => setSettings((s) => s && ({ ...s, bank_name: e.target.value }))}
                placeholder="e.g. Meezan Bank / HBL"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Bank Account Holder Name">
              <input
                value={settings.bank_account_title}
                onChange={(e) => setSettings((s) => s && ({ ...s, bank_account_title: e.target.value }))}
                placeholder="Account Title"
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Bank Account / IBAN">
              <input
                value={settings.bank_account_number}
                onChange={(e) => setSettings((s) => s && ({ ...s, bank_account_number: e.target.value }))}
                placeholder="PK00MEZN..."
                className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
              />
            </Field>
          </div>
          <Field label="Payment QR Code Image URL (https://...)">
            <input
              value={settings.payment_qr_url}
              onChange={(e) => setSettings((s) => s && ({ ...s, payment_qr_url: e.target.value }))}
              placeholder="https://auriva.store/images/payment-qr.png"
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="COD Instructions (shown to customer when Cash on Delivery selected)">
            <textarea
              rows={2}
              value={settings.cod_instructions}
              onChange={(e) => setSettings((s) => s && ({ ...s, cod_instructions: e.target.value }))}
              placeholder="Pay the rider when your order arrives. No advance required."
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
        </Section>

        <Section title="Policy Texts">
          <Field label="Shipping Policy">
            <textarea
              rows={4}
              value={settings.shipping_policy_text}
              onChange={(e) => setSettings((s) => s && ({ ...s, shipping_policy_text: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Return & Exchange Policy">
            <textarea
              rows={4}
              value={settings.return_policy_text}
              onChange={(e) => setSettings((s) => s && ({ ...s, return_policy_text: e.target.value }))}
              className="w-full border border-[#D8C5A5] bg-[#F8F5EF] px-3 py-2 text-sm"
            />
          </Field>
        </Section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider disabled:opacity-50"
          >
            <Check className="w-4 h-4" /> {saving ? "Saving..." : "Save Settings"}
          </button>
          {saved && <span className="text-xs text-[#8C9583]">Settings saved successfully.</span>}
        </div>
      </form>
    </AdminShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#F8F5EF] border border-[#D8C5A5]/60 p-5 space-y-4">
      <h2 className="font-serif-luxury text-xl text-[#302720] border-b border-[#D8C5A5]/50 pb-2">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-[#A39482] mb-1">{label}</label>
      {children}
    </div>
  );
}
