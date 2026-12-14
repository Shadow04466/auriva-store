"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { Order, StoreSettings } from "@/lib/types";
import { trackMetaInitiateCheckout, trackMetaPurchase } from "@/lib/meta-pixel";
import { trackGaBeginCheckout, trackGaPurchase } from "@/lib/ga";

const CITIES = ["Faisalabad", "Lahore", "Islamabad", "Rawalpindi", "Karachi", "Other Cities"];

type PaymentType = "jazzcash" | "easypaisa" | "bank" | "cod";

function getPaymentType(method: string): PaymentType {
  const pm = method.toLowerCase();
  if (pm.includes("jazz")) return "jazzcash";
  if (pm.includes("easy")) return "easypaisa";
  if (pm.includes("bank")) return "bank";
  return "cod";
}

function PaymentDetailsBlock({
  type,
  settings,
  amountPkr,
  orderNumber,
}: {
  type: PaymentType;
  settings: StoreSettings;
  amountPkr?: number;
  orderNumber?: string;
}) {
  const qrUrl = settings.payment_qr_url || process.env.NEXT_PUBLIC_PAYMENT_QR_URL || "";

  if (type === "cod") {
    return (
      <div className="space-y-1 text-xs">
        <p className="font-semibold text-[#302720]">🚚 Cash on Delivery (COD)</p>
        <p className="text-[#302720]/70">
          {settings.cod_instructions || "Pay the rider when your order arrives. No advance required."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 text-xs">
      {type === "jazzcash" && (
        <div className="space-y-1">
          <p className="font-semibold text-[#302720]">📱 JazzCash Payment Details</p>
          {settings.jazzcash_title && (
            <p><span className="text-[#A39482]">Account Name:</span> {settings.jazzcash_title}</p>
          )}
          <p>
            <span className="text-[#A39482]">JazzCash Number:</span>{" "}
            <strong>{settings.jazzcash_number || "Not configured"}</strong>
          </p>
        </div>
      )}

      {type === "easypaisa" && (
        <div className="space-y-1">
          <p className="font-semibold text-[#302720]">📱 Easypaisa Payment Details</p>
          {settings.easypaisa_title && (
            <p><span className="text-[#A39482]">Account Name:</span> {settings.easypaisa_title}</p>
          )}
          <p>
            <span className="text-[#A39482]">Easypaisa Number:</span>{" "}
            <strong>{settings.easypaisa_number || "Not configured"}</strong>
          </p>
        </div>
      )}

      {type === "bank" && (
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-[#302720]">🏦 Bank Deposit</p>
          <p>
            <span className="text-[#A39482]">Bank Name:</span>{" "}
            <strong className="text-[#302720]">{settings.bank_name || "Set in Admin → Settings"}</strong>
          </p>
          <p>
            <span className="text-[#A39482]">Account Title:</span>{" "}
            <strong className="text-[#302720]">{settings.bank_account_title || "AURIVA"}</strong>
          </p>
          <p>
            <span className="text-[#A39482]">Account Number / IBAN:</span>{" "}
            <strong className="text-[#302720]">{settings.bank_account_number || "Set in Admin → Settings"}</strong>
          </p>
        </div>
      )}

      {amountPkr !== undefined && (
        <p className="text-[#A39482]">
          Amount to Pay: <strong className="text-[#302720]">PKR {amountPkr.toLocaleString()}</strong>
        </p>
      )}
      <p className="text-[#302720]/70">
        📸 {orderNumber
          ? `Please send payment screenshot on WhatsApp after paying (Order: ${orderNumber}).`
          : "Transfer the amount and send payment screenshot on WhatsApp after placing your order."}
      </p>
      {qrUrl && (
        <div className="pt-2">
          <p className="text-[#A39482] mb-1.5">Scan QR to Pay:</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrUrl}
            alt="Payment QR Code"
            className="w-36 h-36 object-contain border border-[#D8C5A5] bg-white p-1"
          />
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const { cart, cartSubtotal, clearCart } = useStore();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Faisalabad");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery (COD)");
  const [couponCode, setCouponCode] = useState("");
  const [discountPkr, setDiscountPkr] = useState(0);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [showPaymentPopup, setShowPaymentPopup] = useState(false);
  const initiateCheckoutFired = useRef(false);

  // Meta Pixel: InitiateCheckout once, when checkout first shows a non-empty
  // cart (cart hydrates from localStorage after mount).
  useEffect(() => {
    if (initiateCheckoutFired.current || cart.length === 0) return;
    initiateCheckoutFired.current = true;
    trackMetaInitiateCheckout(cart);
    trackGaBeginCheckout(cart);
  }, [cart]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCoupon = params.get("coupon");
    if (initialCoupon) {
      setCouponCode(initialCoupon);
    }
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setSettings(d.settings);
          if (d.settings.payment_methods?.length) {
            setPaymentMethod(d.settings.payment_methods[0]);
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!couponCode.trim() || cartSubtotal <= 0) {
      setDiscountPkr(0);
      setCouponMsg(null);
      return;
    }
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.valid) {
          setDiscountPkr(data.discountPkr);
          setCouponMsg(data.message);
        } else {
          setDiscountPkr(0);
          setCouponMsg(data.message || "Invalid or expired coupon code.");
        }
      })
      .catch(() => {});
  }, [cart, cartSubtotal, couponCode]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      setDiscountPkr(0);
      setCouponMsg(null);
      return;
    }
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
      }),
    });
    const data = await res.json();
    setCouponMsg(data.message);
    setDiscountPkr(data.valid ? data.discountPkr : 0);
  };

  const cityRate = settings?.city_shipping?.[city] ?? settings?.default_shipping_pkr ?? 250;
  const freeThreshold = settings?.free_shipping_threshold_pkr ?? 6000;
  const shippingPkr = cartSubtotal >= freeThreshold || cartSubtotal === 0 ? 0 : cityRate;
  const totalPkr = Math.max(0, cartSubtotal - discountPkr + shippingPkr);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = phone.replace(/\D/g, "");
    if (!/^(\+?92|0)?3\d{9}$/.test(digits) && !(digits.length >= 10 && digits.length <= 13)) {
      setError("Please enter a valid Pakistani mobile number (e.g. 0300-1234567).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          phone,
          email,
          city,
          area,
          address,
          postal_code: postalCode,
          payment_method: paymentMethod,
          coupon_code: couponCode,
          items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to place order.");
      } else {
        // Meta Pixel: Purchase once per order (deduped by order number).
        trackMetaPurchase(data.order);
        trackGaPurchase(data.order);
        setPlacedOrder(data.order);
        clearCart();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    const orderPayType = getPaymentType(placedOrder.payment_method);

    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#8C9583] mb-3">Order Received</p>
        <h1 className="font-serif-luxury text-4xl text-[#302720] mb-4">Thank You, {placedOrder.customer_name}</h1>
        <p className="text-sm text-[#302720]/80 mb-6">
          Your order <strong>{placedOrder.order_number}</strong> has been placed for{" "}
          <strong>PKR {placedOrder.total_pkr.toLocaleString()}</strong> ({placedOrder.payment_method}).
        </p>
        <div className="bg-[#F1E9DC] border border-[#D8C5A5] p-6 text-left text-xs space-y-2 mb-4">
          <p><strong>City:</strong> {placedOrder.city}</p>
          <p><strong>Delivery Address:</strong> {placedOrder.address}</p>
          <p><strong>Status:</strong> {placedOrder.status}</p>
        </div>

        {/* Payment instructions after order placement */}
        {orderPayType !== "cod" && settings && (
          <div className="bg-[#F8F5EF] border border-[#D8C5A5] p-5 text-left mb-6">
            <PaymentDetailsBlock
              type={orderPayType}
              settings={settings}
              amountPkr={placedOrder.total_pkr}
              orderNumber={placedOrder.order_number}
            />
          </div>
        )}

        <div className="flex justify-center gap-4">
          <Link
            href={`/track-order?order=${encodeURIComponent(placedOrder.order_number)}`}
            className="px-6 py-3 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase"
          >
            Track Order
          </Link>
          <Link href="/shop" className="px-6 py-3 border border-[#302720] text-xs tracking-[0.18em] uppercase">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-5 lg:px-6 py-12 sm:py-16">
      <h1 className="font-serif-luxury text-3xl sm:text-4xl text-[#302720] mb-8">Checkout (Pakistan)</h1>

      {cart.length === 0 ? (
        <div className="bg-[#F1E9DC]/60 p-10 text-center border border-[#D8C5A5]/50">
          <p className="mb-4 text-sm">Your shopping bag is empty.</p>
          <Link href="/shop" className="inline-block px-6 py-3 bg-[#302720] text-[#F8F5EF] text-xs uppercase tracking-wider">
            Explore Collection
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-serif-luxury text-2xl border-b border-[#D8C5A5]/50 pb-2">Shipping Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">Phone Number (03xx) *</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">Area / Sector</label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Peoples Colony, Gulberg, DHA"
                  className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider mb-1.5">Postal Code (Optional)</label>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider mb-1.5">Complete Shipping Address *</label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House no, street, landmark..."
                className="w-full bg-[#F8F5EF] border border-[#D8C5A5] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="pt-3">
              <h2 className="font-serif-luxury text-2xl border-b border-[#D8C5A5]/50 pb-2">Payment</h2>
              <p className="text-xs text-[#A39482] mt-2 mb-3">All transactions are secure and encrypted.</p>
              <div className="border border-[#D8C5A5] divide-y divide-[#D8C5A5] bg-[#F8F5EF]">
                {(settings?.payment_methods || ["Cash on Delivery (COD)", "Bank Deposit", "Easypaisa", "JazzCash"]).map(
                  (rawMethod) => {
                    const method = rawMethod === "Bank Transfer" ? "Bank Deposit" : rawMethod;
                    const isSelected =
                      paymentMethod === rawMethod ||
                      (method === "Bank Deposit" && (paymentMethod === "Bank Deposit" || paymentMethod === "Bank Transfer"));
                    const payType = getPaymentType(method);

                    return (
                      <div
                        key={rawMethod}
                        className={`transition-colors ${
                          isSelected ? "bg-[#F1E9DC]/80 ring-1 ring-inset ring-[#302720]" : "bg-[#F8F5EF]"
                        }`}
                      >
                        <label className="flex items-center gap-3 p-4 cursor-pointer text-xs font-medium text-[#302720]">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={isSelected}
                            onChange={() => setPaymentMethod(method)}
                            className="accent-[#302720]"
                          />
                          <span>{method}</span>
                        </label>

                        {isSelected && settings && (
                          <div className="px-4 pb-4 pt-1 border-t border-[#D8C5A5]/60 bg-[#F1E9DC]/50">
                            <PaymentDetailsBlock
                              type={payType}
                              settings={settings}
                              amountPkr={totalPkr}
                            />
                            {payType !== "cod" && (
                              <button
                                type="button"
                                onClick={() => setShowPaymentPopup(true)}
                                className="mt-2.5 text-[11px] underline text-[#302720] hover:text-[#A39482] tracking-wider uppercase"
                              >
                                View All Bank &amp; Payment Details
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F1E9DC]/70 p-6 border border-[#D8C5A5]/50 h-fit">
            <h2 className="font-serif-luxury text-2xl mb-4">Order Summary</h2>
            <div className="space-y-3 mb-5 max-h-60 overflow-y-auto">
              {cart.map((i) => (
                <div key={i.product_id} className="flex justify-between text-xs">
                  <span>{i.name} × {i.quantity}</span>
                  <span>PKR {(i.price_pkr * i.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Coupon code"
                className="flex-1 bg-[#F8F5EF] border border-[#D8C5A5] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={applyCoupon}
                className="px-4 py-2 bg-[#302720] text-[#F8F5EF] text-[11px] uppercase tracking-wider"
              >
                Apply
              </button>
            </div>
            {couponMsg && <p className="text-xs text-[#8C9583] mb-3">{couponMsg}</p>}

            <div className="space-y-2 text-sm border-t border-[#D8C5A5]/50 pt-4 mb-6">
              <div className="flex justify-between"><span>Subtotal</span><span>PKR {cartSubtotal.toLocaleString()}</span></div>
              {discountPkr > 0 && (
                <div className="flex justify-between text-[#8C9583]"><span>Discount</span><span>-PKR {discountPkr.toLocaleString()}</span></div>
              )}
              <div className="flex justify-between">
                <span>Delivery ({city})</span>
                <span>{shippingPkr === 0 ? "Complimentary" : `PKR ${shippingPkr}`}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#D8C5A5]/50">
                <span>Total (PKR)</span>
                <span>PKR {totalPkr.toLocaleString()}</span>
              </div>
            </div>

            {error && <p className="text-xs text-red-700 mb-3">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#302720] text-[#F8F5EF] py-3.5 text-xs tracking-[0.18em] uppercase hover:bg-[#493b31] disabled:opacity-50"
            >
              {submitting ? "Placing Order..." : "Place Order"}
            </button>
          </div>
        </form>
      )}

      {/* ── Payment & Bank Details Popup Modal ── */}
      {showPaymentPopup && settings && (
        <div
          className="fixed inset-0 z-[150] bg-[#302720]/60 flex items-center justify-center p-4"
          onClick={() => setShowPaymentPopup(false)}
        >
          <div
            className="bg-[#F8F5EF] border border-[#D8C5A5] max-w-md w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl relative text-xs space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#D8C5A5]/60 pb-3">
              <h3 className="font-serif-luxury text-xl text-[#302720]">
                Payment &amp; Bank Details
              </h3>
              <button
                type="button"
                aria-label="Close popup"
                onClick={() => setShowPaymentPopup(false)}
                className="p-1 text-[#302720] hover:text-[#A39482]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#F1E9DC] border border-[#D8C5A5] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#A39482] mb-1">Selected Method: {paymentMethod}</p>
              <p className="font-semibold text-[#302720]">Amount to Pay: PKR {totalPkr.toLocaleString()}</p>
            </div>

            <div className="space-y-3">
              {settings.jazzcash_number && (
                <div className={`p-3.5 border ${getPaymentType(paymentMethod) === "jazzcash" ? "border-[#302720] bg-[#F1E9DC]/70" : "border-[#D8C5A5]"}`}>
                  <p className="font-semibold text-[#302720] mb-1">📱 JazzCash</p>
                  {settings.jazzcash_title && <p><span className="text-[#A39482]">Account Name:</span> {settings.jazzcash_title}</p>}
                  <p><span className="text-[#A39482]">Number:</span> <strong>{settings.jazzcash_number}</strong></p>
                </div>
              )}

              {settings.easypaisa_number && (
                <div className={`p-3.5 border ${getPaymentType(paymentMethod) === "easypaisa" ? "border-[#302720] bg-[#F1E9DC]/70" : "border-[#D8C5A5]"}`}>
                  <p className="font-semibold text-[#302720] mb-1">📱 Easypaisa</p>
                  {settings.easypaisa_title && <p><span className="text-[#A39482]">Account Name:</span> {settings.easypaisa_title}</p>}
                  <p><span className="text-[#A39482]">Number:</span> <strong>{settings.easypaisa_number}</strong></p>
                </div>
              )}

              {(settings.bank_name || settings.bank_account_number || settings.bank_account_title) && (
                <div className={`p-3.5 border ${getPaymentType(paymentMethod) === "bank" ? "border-[#302720] bg-[#F1E9DC]/70" : "border-[#D8C5A5]"}`}>
                  <p className="font-semibold text-[#302720] mb-1">🏦 Bank Deposit</p>
                  {settings.bank_name && <p><span className="text-[#A39482]">Bank:</span> {settings.bank_name}</p>}
                  {settings.bank_account_title && <p><span className="text-[#A39482]">Account Holder:</span> {settings.bank_account_title}</p>}
                  {settings.bank_account_number && <p><span className="text-[#A39482]">Account / IBAN:</span> <strong>{settings.bank_account_number}</strong></p>}
                </div>
              )}

              {settings.payment_qr_url && (
                <div className="p-3.5 border border-[#D8C5A5] text-center">
                  <p className="text-[#A39482] mb-2">Scan QR Code to Pay:</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={settings.payment_qr_url}
                    alt="Payment QR Code"
                    className="w-40 h-40 mx-auto object-contain border border-[#D8C5A5] bg-white p-1"
                  />
                </div>
              )}
            </div>

            <p className="text-[#302720]/70">
              📸 Transfer ke baad payment screenshot WhatsApp par bhej dein.
            </p>

            <button
              type="button"
              onClick={() => setShowPaymentPopup(false)}
              className="w-full bg-[#302720] text-[#F8F5EF] py-2.5 text-xs tracking-[0.18em] uppercase hover:bg-[#493b31]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
