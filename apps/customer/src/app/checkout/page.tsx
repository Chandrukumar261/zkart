"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";
import { useCommerce } from "@/components/providers/commerce-provider";
import { formatFromUsdCents } from "@zkart/core/i18n";
import {
  generateIdempotencyKey,
  getShippingOptions,
  PAYMENT_ROUTES,
  type PaymentMethodCode,
} from "@zkart/core/payments";

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if ((window as RazorpayWindow).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { region, cart, promoCode, clearCart } = useCommerce();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [shippingId, setShippingId] = useState("ship_dhl_express");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>(
    region.recommendedPayment,
  );
  const [upiId, setUpiId] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gatewayCfg, setGatewayCfg] = useState<{
    razorpayConfigured: boolean;
    mode: string;
    merchantName: string;
    themeColor: string;
    enableCard: boolean;
    enableUpi: boolean;
    enableCod: boolean;
  }>({
    razorpayConfigured: false,
    mode: "test",
    merchantName: "Zkart",
    themeColor: "#2563eb",
    enableCard: true,
    enableUpi: true,
    enableCod: true,
  });

  useEffect(() => {
    fetch("/api/checkout/gateway-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!cfg) return;
        setGatewayCfg(cfg);
        setPaymentMethod((current) => {
          if (current === "card" && !cfg.enableCard) {
            return cfg.enableUpi ? "upi" : "cod";
          }
          if (current === "upi" && !cfg.enableUpi) {
            return cfg.enableCard ? "card" : "cod";
          }
          if (current === "cod" && !cfg.enableCod) {
            return cfg.enableCard ? "card" : "upi";
          }
          return current;
        });
      })
      .catch(() => {});
  }, []);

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
          upiId: paymentMethod === "upi" ? upiId.trim() : undefined,
          idempotencyKey,
          displayTotalFormatted: formatFromUsdCents(grandTotalCents, region),
          items: cart,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderNumber?: string;
        mode?: string;
        razorpayOrderId?: string;
        razorpayKeyId?: string;
        merchantName?: string;
        themeColor?: string;
        amountMinorUnits?: number;
        currency?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Unable to process checkout");
      }

      if (
        data.mode === "live_razorpay" &&
        data.razorpayOrderId &&
        data.razorpayKeyId
      ) {
        const loaded = await loadRazorpayScript();
        const RzpCtor = (window as RazorpayWindow).Razorpay;
        if (!loaded || !RzpCtor) {
          throw new Error("Unable to load Razorpay Checkout script.");
        }

        await new Promise<void>((resolve, reject) => {
          const rzp = new RzpCtor({
            key: data.razorpayKeyId,
            amount: data.amountMinorUnits,
            currency: data.currency ?? region.currency,
            name: data.merchantName ?? gatewayCfg.merchantName ?? "Zkart",
            description: `Order ${data.orderNumber ?? ""}`,
            order_id: data.razorpayOrderId,
            prefill: {
              name: fullName,
              email,
            },
            theme: {
              color: data.themeColor ?? gatewayCfg.themeColor ?? "#2563eb",
            },
            modal: {
              ondismiss: () =>
                reject(new Error("Razorpay payment was cancelled.")),
            },
            handler: async (rzpRes: RazorpaySuccessResponse) => {
              try {
                const verifyRes = await fetch("/api/checkout/razorpay/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderNumber: data.orderNumber,
                    razorpay_order_id: rzpRes.razorpay_order_id,
                    razorpay_payment_id: rzpRes.razorpay_payment_id,
                    razorpay_signature: rzpRes.razorpay_signature,
                  }),
                });
                const verifyJson = (await verifyRes.json()) as {
                  verified?: boolean;
                  error?: string;
                };
                if (!verifyRes.ok || !verifyJson.verified) {
                  reject(
                    new Error(
                      verifyJson.error ?? "Razorpay verification failed.",
                    ),
                  );
                  return;
                }
                resolve();
              } catch (err) {
                reject(err);
              }
            },
          });
          rzp.open();
        });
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
          Checkout
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-slate)]">
          Pay securely with Cards, UPI Payments, or Cash on Delivery · Settling in{" "}
          {region.currency} · Hub {region.defaultHub}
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
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">Email for tracking & invoice</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs sm:col-span-2">
                <span className="font-medium text-[var(--ink-carbon)]">Street address</span>
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">City</span>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">Postal code</span>
                <input
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
                />
              </label>
            </div>
          </section>

          <section className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Truck className="h-4 w-4 text-[var(--accent-cobalt)]" />
              2. Shipping Method
            </h2>
            <div className="space-y-2.5">
              {shippingOptions.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-xs ${
                    shippingId === opt.id
                      ? "border-[var(--accent-cobalt)] bg-[var(--surface-card)] shadow-sm"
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
              3. Payment Method (Cards, UPI &amp; Cash on Delivery)
            </h2>
            <div className="space-y-3">
              {(Object.entries(PAYMENT_ROUTES) as [PaymentMethodCode, typeof PAYMENT_ROUTES[PaymentMethodCode]][])
                .filter(([code]) => {
                  if (code === "card") return gatewayCfg.enableCard;
                  if (code === "upi") return gatewayCfg.enableUpi;
                  if (code === "cod") return gatewayCfg.enableCod;
                  return true;
                })
                .map(([code, route]) => {
                  const Icon =
                    code === "card"
                      ? CreditCard
                      : code === "upi"
                        ? Smartphone
                        : Banknote;
                  const selected = paymentMethod === code;
                  return (
                    <div
                      key={code}
                      className={`rounded-xl border transition-colors ${
                        selected
                          ? "border-[var(--accent-cobalt)] bg-[var(--surface-card)] shadow-sm"
                          : "border-[var(--border-hairline)] bg-[var(--surface-stone)]/50"
                      }`}
                    >
                      <label className="flex cursor-pointer items-center justify-between p-4 text-xs">
                        <span className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={selected}
                            onChange={() => setPaymentMethod(code)}
                          />
                          <Icon className="h-4 w-4 text-[var(--accent-violet)]" />
                          <span>
                            <strong className="block text-sm text-[var(--ink-carbon)]">
                              {route.methodLabel}
                            </strong>
                            <span className="text-[var(--ink-slate)]">
                              {route.supportedRegions}
                            </span>
                          </span>
                        </span>
                        <span className="rounded-full bg-[var(--surface-stone)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-carbon)]">
                          {route.badge}
                        </span>
                      </label>

                      {selected && code === "card" && (
                        gatewayCfg.razorpayConfigured ? (
                          <div className="border-t border-[var(--border-hairline)] p-4 text-xs text-[var(--ink-slate)]">
                            Card details (Visa, Mastercard, RuPay, Amex) will be securely collected inside the <strong className="text-[var(--ink-carbon)]">Razorpay Checkout ({gatewayCfg.mode.toUpperCase()})</strong> window when you submit.
                          </div>
                        ) : (
                          <div className="grid gap-3 border-t border-[var(--border-hairline)] p-4 text-xs sm:grid-cols-2">
                            <label className="space-y-1">
                              <span className="font-medium text-[var(--ink-slate)]">
                                Card number
                              </span>
                              <input
                                required
                                value={cardNumber}
                                onChange={(e) => setCardNumber(e.target.value)}
                                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-xs"
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="font-medium text-[var(--ink-slate)]">
                                Expiry (MM/YY)
                              </span>
                              <input
                                required
                                value={cardExpiry}
                                onChange={(e) => setCardExpiry(e.target.value)}
                                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-xs"
                              />
                            </label>
                          </div>
                        )
                      )}

                      {selected && code === "upi" && (
                        <div className="space-y-2.5 border-t border-[var(--border-hairline)] p-4 text-xs">
                          <label className="block space-y-1">
                            <span className="font-medium text-[var(--ink-slate)]">
                              UPI ID {gatewayCfg.razorpayConfigured ? "(Optional — or scan QR in Razorpay modal)" : "(Google Pay, PhonePe, Paytm, BHIM)"}
                            </span>
                            <input
                              required={!gatewayCfg.razorpayConfigured}
                              placeholder="yourname@okicici"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 font-mono text-xs"
                            />
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {["@okicici", "@ybl", "@paytm", "@oksbi"].map((suffix) => (
                              <button
                                key={suffix}
                                type="button"
                                onClick={() =>
                                  setUpiId((prev) => `${prev.split("@")[0] || "user"}${suffix}`)
                                }
                                className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-stone)] px-2 py-0.5 font-mono text-[11px] hover:border-[var(--accent-cobalt)]"
                              >
                                {suffix}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {selected && code === "cod" && (
                        <div className="border-t border-[var(--border-hairline)] p-4 text-xs text-[var(--ink-slate)]">
                          Pay with <strong className="text-[var(--ink-carbon)]">Cash</strong> or scan a <strong className="text-[var(--ink-carbon)]">UPI QR code</strong> upon doorstep delivery. Zero upfront charge today.
                        </div>
                      )}
                    </div>
                  );
                },
              )}
            </div>
          </section>
        </div>

        <aside className="bg-card-gradient h-fit rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm lg:col-span-5">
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
            className="bg-brand-gradient mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Confirming order…"
              : paymentMethod === "cod"
                ? `Place COD Order (${formatFromUsdCents(grandTotalCents, region)})`
                : `Pay ${formatFromUsdCents(grandTotalCents, region)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
