import type { RegionConfig } from "./i18n";

export type PaymentMethodCode = "card" | "upi" | "cod";

export interface PaymentProviderRoute {
  provider: "stripe" | "razorpay" | "cod";
  methodLabel: string;
  supportedRegions: string;
  settlementCurrency: string;
  badge: string;
}

export const PAYMENT_ROUTES: Record<PaymentMethodCode, PaymentProviderRoute> = {
  card: {
    provider: "razorpay",
    methodLabel: "Credit / Debit Cards",
    supportedRegions: "Visa, Mastercard, RuPay & Amex",
    settlementCurrency: "INR / USD / Global",
    badge: "Razorpay / Stripe",
  },
  upi: {
    provider: "razorpay",
    methodLabel: "UPI Payments",
    supportedRegions: "GPay, PhonePe, Paytm & UPI ID",
    settlementCurrency: "INR Instant UPI",
    badge: "Razorpay UPI",
  },
  cod: {
    provider: "cod",
    methodLabel: "Cash on Delivery",
    supportedRegions: "Pay by cash or UPI QR at doorstep",
    settlementCurrency: "Pay on Delivery",
    badge: "COD",
  },
};

export interface ShippingOption {
  id: string;
  carrier: string;
  service: string;
  etaDays: string;
  usdCents: number;
}

export function getShippingOptions(
  region: RegionConfig,
  totalWeightGrams: number,
): ShippingOption[] {
  const weightKg = Math.max(0.5, totalWeightGrams / 1000);
  const internationalMultiplier = region.locale === "en-US" ? 1 : 1.45;
  const standardCents = Math.round((1200 + weightKg * 450) * internationalMultiplier);
  const expressCents = Math.round((2800 + weightKg * 800) * internationalMultiplier);

  return [
    {
      id: "ship_dhl_express",
      carrier: "DHL Express Worldwide",
      service: "Priority Air (Duties Pre-Cleared)",
      etaDays: region.locale === "en-US" ? "2–3 business days" : "3–5 business days",
      usdCents: expressCents,
    },
    {
      id: "ship_fedex_intl",
      carrier: "FedEx International Connect",
      service: "Tracked Cross-Border Standard",
      etaDays: region.locale === "en-US" ? "4–6 business days" : "6–9 business days",
      usdCents: standardCents,
    },
  ];
}

export function computeCurrencyMinorUnits(
  usdCents: number,
  region: RegionConfig,
): number {
  const zeroDecimal = region.currency === "JPY";
  if (zeroDecimal) {
    return Math.max(100, Math.round((usdCents / 100) * region.fxFromUsd));
  }
  return Math.max(100, Math.round(usdCents * region.fxFromUsd));
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `zkart_${crypto.randomUUID()}`;
  }
  return `zkart_${Date.now().toString(36)}`;
}
