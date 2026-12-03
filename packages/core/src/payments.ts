import Stripe from "stripe";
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
    provider: "stripe",
    methodLabel: "Credit / Debit Cards",
    supportedRegions: "Visa, Mastercard, RuPay & Amex",
    settlementCurrency: "INR / USD / Global",
    badge: "3DS2 Secured",
  },
  upi: {
    provider: "razorpay",
    methodLabel: "UPI Payments",
    supportedRegions: "GPay, PhonePe, Paytm & UPI ID",
    settlementCurrency: "INR / Instant UPI",
    badge: "Instant UPI",
  },
  cod: {
    provider: "cod",
    methodLabel: "Cash on Delivery",
    supportedRegions: "Pay by cash or UPI on doorstep delivery",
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

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `zkart_${crypto.randomUUID()}`;
  }
  return `zkart_${Date.now().toString(36)}`;
}

export async function createGatewayIntent(params: {
  orderNumber: string;
  amountMinorUnits: number;
  currency: string;
  method: PaymentMethodCode;
  idempotencyKey: string;
  upiId?: string;
}): Promise<{
  provider: string;
  intentId: string;
  clientSecret: string;
  mode: "live_stripe" | "sandbox_orchestrator" | "cash_on_delivery";
}> {
  const route = PAYMENT_ROUTES[params.method];

  if (params.method === "cod") {
    return {
      provider: "cod",
      intentId: `cod_${params.orderNumber.toLowerCase()}_${Date.now().toString(36)}`,
      clientSecret: "",
      mode: "cash_on_delivery",
    };
  }

  if (params.method === "card" && process.env.STRIPE_SECRET_KEY) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const intent = await stripe.paymentIntents.create(
      {
        amount: Math.max(50, params.amountMinorUnits),
        currency: params.currency.toLowerCase(),
        payment_method_types: ["card"],
        metadata: {
          orderNumber: params.orderNumber,
          method: params.method,
        },
      },
      { idempotencyKey: params.idempotencyKey },
    );

    return {
      provider: "stripe",
      intentId: intent.id,
      clientSecret: intent.client_secret ?? "",
      mode: "live_stripe",
    };
  }

  return {
    provider: route.provider,
    intentId: `${route.provider}_${params.method}_${params.orderNumber.toLowerCase()}_${Date.now().toString(36)}`,
    clientSecret: `zkart_intent_${params.idempotencyKey.slice(0, 12)}`,
    mode: "sandbox_orchestrator",
  };
}
