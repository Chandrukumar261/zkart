import crypto from "node:crypto";
import Stripe from "stripe";
import { PAYMENT_ROUTES, type PaymentMethodCode } from "./payments";

export interface GatewayIntentResult {
  provider: "stripe" | "razorpay" | "cod";
  intentId: string;
  clientSecret: string;
  mode: "live_stripe" | "live_razorpay" | "sandbox_orchestrator" | "cash_on_delivery";
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  amountMinorUnits?: number;
  currency?: string;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim(),
  );
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret?: string;
}): boolean {
  const keySecret = params.secret ?? process.env.RAZORPAY_KEY_SECRET ?? "";
  if (!keySecret || !params.signature) return false;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret =
    params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  if (!secret || !params.signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(params.rawBody)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function createRazorpayOrder(params: {
  orderNumber: string;
  amountMinorUnits: number;
  currency: string;
  method: PaymentMethodCode;
  upiId?: string;
}): Promise<{ id: string; keyId: string; amount: number; currency: string }> {
  const keyId = process.env.RAZORPAY_KEY_ID!.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.max(100, Math.round(params.amountMinorUnits)),
      currency: params.currency.toUpperCase(),
      receipt: params.orderNumber,
      notes: {
        orderNumber: params.orderNumber,
        method: params.method,
        ...(params.upiId ? { upiId: params.upiId } : {}),
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${errText}`);
  }

  const order = (await res.json()) as {
    id: string;
    amount: number;
    currency: string;
  };

  return {
    id: order.id,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || keyId,
    amount: order.amount,
    currency: order.currency,
  };
}

export async function createGatewayIntent(params: {
  orderNumber: string;
  amountMinorUnits: number;
  currency: string;
  method: PaymentMethodCode;
  idempotencyKey: string;
  upiId?: string;
}): Promise<GatewayIntentResult> {
  if (params.method === "cod") {
    return {
      provider: "cod",
      intentId: `cod_${params.orderNumber.toLowerCase()}_${Date.now().toString(36)}`,
      clientSecret: "",
      mode: "cash_on_delivery",
    };
  }

  // Prefer Razorpay for UPI, and also support Cards via Razorpay when configured (or Stripe when STRIPE_SECRET_KEY is set).
  const preferStripeForCard =
    params.method === "card" && Boolean(process.env.STRIPE_SECRET_KEY?.trim());

  if (preferStripeForCard) {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
    const intent = await stripe.paymentIntents.create(
      {
        amount: Math.max(50, Math.round(params.amountMinorUnits)),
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

  if (isRazorpayConfigured()) {
    const rzpOrder = await createRazorpayOrder({
      orderNumber: params.orderNumber,
      amountMinorUnits: params.amountMinorUnits,
      currency: params.currency,
      method: params.method,
      upiId: params.upiId,
    });

    return {
      provider: "razorpay",
      intentId: rzpOrder.id,
      clientSecret: "",
      mode: "live_razorpay",
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: rzpOrder.keyId,
      amountMinorUnits: rzpOrder.amount,
      currency: rzpOrder.currency,
    };
  }

  const route = PAYMENT_ROUTES[params.method];
  return {
    provider: route.provider,
    intentId: `${route.provider}_${params.method}_${params.orderNumber.toLowerCase()}_${Date.now().toString(36)}`,
    clientSecret: `zkart_intent_${params.idempotencyKey.slice(0, 12)}`,
    mode: "sandbox_orchestrator",
    amountMinorUnits: params.amountMinorUnits,
    currency: params.currency,
  };
}
