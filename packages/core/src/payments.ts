import Stripe from "stripe";
import type { RegionConfig } from "./i18n";

export type PaymentMethodCode =
  | "stripe_card"
  | "apple_google_pay"
  | "paypal"
  | "razorpay_upi"
  | "klarna";

export interface PaymentProviderRoute {
  provider: "stripe" | "paypal" | "razorpay";
  methodLabel: string;
  supportedRegions: string;
  settlementCurrency: string;
  scaEnabled: boolean;
}

export const PAYMENT_ROUTES: Record<PaymentMethodCode, PaymentProviderRoute> = {
  stripe_card: {
    provider: "stripe",
    methodLabel: "Credit / Debit Card (3DS2)",
    supportedRegions: "Global (135+ currencies)",
    settlementCurrency: "Local / USD",
    scaEnabled: true,
  },
  apple_google_pay: {
    provider: "stripe",
    methodLabel: "Apple Pay / Google Pay",
    supportedRegions: "Global Mobile & Safari/Chrome",
    settlementCurrency: "Local / USD",
    scaEnabled: true,
  },
  paypal: {
    provider: "paypal",
    methodLabel: "PayPal Wallet & Pay Later",
    supportedRegions: "North America, EU, UK, APAC",
    settlementCurrency: "USD / EUR / GBP",
    scaEnabled: true,
  },
  razorpay_upi: {
    provider: "razorpay",
    methodLabel: "UPI / RuPay / NetBanking",
    supportedRegions: "India (INR local acquiring)",
    settlementCurrency: "INR",
    scaEnabled: true,
  },
  klarna: {
    provider: "stripe",
    methodLabel: "Klarna Pay in 3 / SEPA",
    supportedRegions: "EU, UK, US",
    settlementCurrency: "EUR / GBP / USD",
    scaEnabled: true,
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
      service: "DDP Priority Air (Duties Pre-Cleared)",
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
}): Promise<{
  provider: string;
  intentId: string;
  clientSecret: string;
  mode: "live_stripe" | "sandbox_orchestrator";
}> {
  const route = PAYMENT_ROUTES[params.method];

  if (route.provider === "stripe" && process.env.STRIPE_SECRET_KEY) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const intent = await stripe.paymentIntents.create(
      {
        amount: Math.max(50, params.amountMinorUnits),
        currency: params.currency.toLowerCase(),
        automatic_payment_methods: { enabled: true },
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
    intentId: `${route.provider}_pi_${params.orderNumber.toLowerCase()}_${Date.now().toString(36)}`,
    clientSecret: `zkart_sandbox_secret_${params.idempotencyKey.slice(0, 12)}`,
    mode: "sandbox_orchestrator",
  };
}
