"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Truck } from "lucide-react";
import { useCommerce } from "@/components/providers/commerce-provider";
import { formatFromUsdCents } from "@zkart/core/i18n";
import {
  generateIdempotencyKey,
  getShippingOptions,
  PAYMENT_ROUTES,
  type PaymentMethodCode,
} from "@zkart/core/payments";

export default function CheckoutPage() {
  const router = useRouter();
  const { region, cart, promoCode, clearCart } = useCommerce();

  const [fullName, setFullName] = useState("Alex Rivera");
  const [email, setEmail] = useState("alex.rivera@zkart.global");
  const [line1, setLine1] = useState("548 Market Street, Suite 41200");
  const [city, setCity] = useState("San Francisco");
  const [postalCode, setPostalCode] = useState("94104");
  const [shippingId, setShippingId] = useState("ship_dhl_express");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>(
    region.recommendedPayment,
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalWeight = cart.reduce(
    (sum, item) => sum + item.weightGrams * item.quantity,
    0,
  );
  const shippingOptions = useMemo(
    () => getShippingOptions(region, totalWeight),
    [region, totalWeight],
  );
  const activeShipping =
    shippingOptions.find((opt) => opt.id === shippingId) ?? shippingOptions[0];

  const subtotalCents = cart.reduce(
    (sum, item) => sum + item.unitPriceUsdCents * item.quantity,
    0,
  );
  const discountCents =
    promoCode.trim().toUpperCase() === "ZKART10"
      ? Math.round(subtotalCents * 0.1)
      : 0;
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const taxCents = Math.round(discountedSubtotal * region.taxRate);
  const dutyCents = Math.round(discountedSubtotal * region.dutyRate);
  const grandTotalCents =
    discountedSubtotal + (activeShipping?.usdCents ?? 0) + taxCents + dutyCents;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const idempotencyKey = generateIdempotencyKey();
      const res = await fetch("/api/checkout/payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fullName,
          customerEmail: email,
          shippingAddress: {
            line1,
            city,
            postalCode,
            country: region.country,
          },
          locale: region.locale,
          currency: region.currency,
          shippingCarrier: activeShipping.carrier,
          shippingUsdCents: activeShipping.usdCents,
          taxUsdCents: taxCents,
          dutyUsdCents: dutyCents,
          discountUsdCents: discountCents,
          paymentMethod,
          idempotencyKey,
          displayTotalFormatted: formatFromUsdCents(grandTotalCents, region),
          items: cart,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderNumber?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Unable to process checkout");
      }

      clearCart();
      router.push(`/account/orders?placed=${encodeURIComponent(data.orderNumber ?? "")}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment error");
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
        <h1 className="font-display text-2xl font-bold">No items in bag</h1>
        <p className="mt-2 text-sm text-[var(--ink-slate)]">
          Add a configured 3D product before entering global checkout.
        </p>
        <Link
          href="/catalog"
          className="mt-5 inline-block rounded-md bg-[var(--accent-cobalt)] px-5 py-2.5 text-sm font-medium text-white"
        >
          Return to catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-3xl font-bold text-[var(--ink-carbon)]">
          Global Checkout & Payment Orchestrator
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-slate)]">
          PCI-SAQ-A tokenized checkout · Settling in {region.currency} · Hub{" "}
          {region.defaultHub}
        </p>
      </div>

      <form onSubmit={handleCheckout} className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold">
              1. Delivery Destination ({region.country})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">Full name</span>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">Email for tracking & invoice</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-medium text-[var(--ink-carbon)]">Street address</span>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">City</span>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">Postal code</span>
                <input
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-white px-3 py-2 text-sm"
                />
              </label>
            </div>
          </section>

          <section className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Truck className="h-4 w-4 text-[var(--accent-cobalt)]" />
              2. Cross-Border Carrier Service
            </h2>
            <div className="space-y-2.5">
              {shippingOptions.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center justify-between rounded-md border p-3.5 text-xs ${
                    shippingId === opt.id
                      ? "border-[var(--accent-cobalt)] bg-white"
                      : "border-[var(--border-hairline)] bg-[var(--surface-stone)]/50"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingOption"
                      checked={shippingId === opt.id}
                      onChange={() => setShippingId(opt.id)}
                    />
                    <span>
                      <strong className="block text-sm text-[var(--ink-carbon)]">
                        {opt.carrier}
                      </strong>
                      <span className="text-[var(--ink-slate)]">
                        {opt.service} · {opt.etaDays}
                      </span>
                    </span>
                  </span>
                  <span className="tabular-nums text-sm font-semibold">
                    {formatFromUsdCents(opt.usdCents, region)}
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-cobalt)]" />
              3. Payment Gateway Routing
            </h2>
            <div className="space-y-2.5">
              {(Object.entries(PAYMENT_ROUTES) as [PaymentMethodCode, typeof PAYMENT_ROUTES[PaymentMethodCode]][]).map(
                ([code, route]) => (
                  <label
                    key={code}
                    className={`flex cursor-pointer items-center justify-between rounded-md border p-3.5 text-xs ${
                      paymentMethod === code
                        ? "border-[var(--accent-cobalt)] bg-white"
                        : "border-[var(--border-hairline)] bg-[var(--surface-stone)]/50"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === code}
                        onChange={() => setPaymentMethod(code)}
                      />
                      <span>
                        <strong className="block text-sm text-[var(--ink-carbon)]">
                          {route.methodLabel}
                        </strong>
                        <span className="text-[var(--ink-slate)]">
                          Provider: {route.provider.toUpperCase()} · {route.supportedRegions}
                        </span>
                      </span>
                    </span>
                    <span className="rounded bg-[var(--surface-stone)] px-2 py-0.5 text-[11px] font-medium">
                      3DS2 / SCA
                    </span>
                  </label>
                ),
              )}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-lg border border-[var(--border-hairline)] bg-white p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold">
            Landed Cost Summary
          </h2>

          <ul className="mt-4 space-y-2.5 border-b border-[var(--border-hairline)] pb-4 text-xs">
            {cart.map((item) => (
              <li key={item.sku} className="flex justify-between gap-2">
                <span>
                  {item.title} ({item.finishName}) × {item.quantity}
                </span>
                <span className="tabular-nums font-medium">
                  {formatFromUsdCents(
                    item.unitPriceUsdCents * item.quantity,
                    region,
                  )}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-slate)]">Merchandise</dt>
              <dd className="tabular-nums">
                {formatFromUsdCents(discountedSubtotal, region)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-slate)]">{activeShipping.carrier}</dt>
              <dd className="tabular-nums">
                {formatFromUsdCents(activeShipping.usdCents, region)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-slate)]">{region.taxLabel}</dt>
              <dd className="tabular-nums">
                {formatFromUsdCents(taxCents, region)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-slate)]">Customs Duty (DDP)</dt>
              <dd className="tabular-nums">
                {formatFromUsdCents(dutyCents, region)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-hairline)] pt-3 text-base font-bold">
              <dt>Total Due</dt>
              <dd className="tabular-nums">
                {formatFromUsdCents(grandTotalCents, region)}
              </dd>
            </div>
          </dl>

          {errorMsg && (
            <p className="mt-3 rounded border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 p-2.5 text-xs text-[var(--status-danger)]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--accent-cobalt)] px-5 py-3 text-sm font-medium text-white hover:opacity-95 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Authorizing payment…"
              : `Pay ${formatFromUsdCents(grandTotalCents, region)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
