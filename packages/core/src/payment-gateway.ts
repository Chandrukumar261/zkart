import crypto from "node:crypto";
import Stripe from "stripe";
import { prisma } from "./prisma";
import { PAYMENT_ROUTES, type PaymentMethodCode } from "./payments";

export interface RazorpayGatewaySettings {
  id: string;
  enabled: boolean;
  mode: "test" | "live";
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  merchantName: string;
  themeColor: string;
  enableCard: boolean;
  enableUpi: boolean;
  enableCod: boolean;
  source: "database" | "env" | "unconfigured";
  updatedAt?: string;
}

export interface PublicRazorpaySettings {
  enabled: boolean;
  mode: "test" | "live";
  keyId: string;
  configured: boolean;
  hasKeySecret: boolean;
  maskedKeySecret: string;
  hasWebhookSecret: boolean;
  merchantName: string;
  themeColor: string;
  enableCard: boolean;
  enableUpi: boolean;
  enableCod: boolean;
  source: "database" | "env" | "unconfigured";
  updatedAt?: string;
}

export interface GatewayIntentResult {
  provider: "stripe" | "razorpay" | "cod";
  intentId: string;
  clientSecret: string;
  mode: "live_stripe" | "live_razorpay" | "sandbox_orchestrator" | "cash_on_delivery";
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  merchantName?: string;
  themeColor?: string;
  amountMinorUnits?: number;
  currency?: string;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim(),
  );
}

function maskSecret(secret: string): string {
  if (!secret) return "";
  if (secret.length <= 6) return "••••••";
  return `${"•".repeat(8)}${secret.slice(-4)}`;
}

export async function getRazorpayConfig(): Promise<RazorpayGatewaySettings> {
  const row = await prisma.paymentGatewayConfig
    .findUnique({ where: { id: "razorpay" } })
    .catch(() => null);

  const envKeyId =
    process.env.RAZORPAY_KEY_ID?.trim() ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    "";
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const envWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";

  const keyId = row?.keyId?.trim() || envKeyId;
  const keySecret = row?.keySecret?.trim() || envKeySecret;
  const webhookSecret = row?.webhookSecret?.trim() || envWebhookSecret;

  const inferredMode: "test" | "live" = keyId.startsWith("rzp_live_")
    ? "live"
    : row?.mode === "live" && !keyId.startsWith("rzp_test_")
      ? "live"
      : "test";

  const source: RazorpayGatewaySettings["source"] =
    row?.keyId?.trim() || row?.keySecret?.trim()
      ? "database"
      : envKeyId && envKeySecret
        ? "env"
        : "unconfigured";

  return {
    id: "razorpay",
    enabled: row?.enabled ?? true,
    mode: inferredMode,
    keyId,
    keySecret,
    webhookSecret,
    merchantName: row?.merchantName?.trim() || "Zkart",
    themeColor: row?.themeColor?.trim() || "#2563eb",
    enableCard: row?.enableCard ?? true,
    enableUpi: row?.enableUpi ?? true,
    enableCod: row?.enableCod ?? true,
    source,
    updatedAt: row?.updatedAt?.toISOString(),
  };
}

export async function getPublicRazorpaySettings(): Promise<PublicRazorpaySettings> {
  const cfg = await getRazorpayConfig();
  return {
    enabled: cfg.enabled,
    mode: cfg.mode,
    keyId: cfg.keyId,
    configured: Boolean(cfg.enabled && cfg.keyId && cfg.keySecret),
    hasKeySecret: Boolean(cfg.keySecret),
    maskedKeySecret: maskSecret(cfg.keySecret),
    hasWebhookSecret: Boolean(cfg.webhookSecret),
    merchantName: cfg.merchantName,
    themeColor: cfg.themeColor,
    enableCard: cfg.enableCard,
    enableUpi: cfg.enableUpi,
    enableCod: cfg.enableCod,
    source: cfg.source,
    updatedAt: cfg.updatedAt,
  };
}

export async function testRazorpayCredentials(params: {
  keyId: string;
  keySecret: string;
}): Promise<{
  ok: boolean;
  status: number;
  mode: "live" | "test";
  message: string;
}> {
  const keyId = params.keyId.trim();
  const keySecret = params.keySecret.trim();
  const mode: "live" | "test" = keyId.startsWith("rzp_live_") ? "live" : "test";

  if (!keyId || !keySecret) {
    return {
      ok: false,
      status: 400,
      mode,
      message: "Both Razorpay Key ID and Key Secret are required.",
    };
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders?count=1", {
    method: "GET",
    headers: {
      Authorization: `Basic ${auth}`,
    },
  });

  if (res.ok) {
    return {
      ok: true,
      status: res.status,
      mode,
      message: `Connected to Razorpay API (${mode.toUpperCase()} mode verified).`,
    };
  }

  const errBody = await res.text().catch(() => "");
  return {
    ok: false,
    status: res.status,
    mode,
    message: `Razorpay API returned HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 140)}` : ""}`,
  };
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
  keyId: string;
  keySecret: string;
  orderNumber: string;
  amountMinorUnits: number;
  currency: string;
  method: PaymentMethodCode;
  upiId?: string;
}): Promise<{ id: string; keyId: string; amount: number; currency: string }> {
  const auth = Buffer.from(`${params.keyId}:${params.keySecret}`).toString("base64");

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
    keyId: params.keyId,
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
  const rzpConfig = await getRazorpayConfig();

  if (params.method === "cod") {
    if (!rzpConfig.enableCod) {
      throw new Error("Cash on Delivery is currently disabled by the store.");
    }
    return {
      provider: "cod",
      intentId: `cod_${params.orderNumber.toLowerCase()}_${Date.now().toString(36)}`,
      clientSecret: "",
      mode: "cash_on_delivery",
    };
  }

  if (params.method === "card" && !rzpConfig.enableCard) {
    throw new Error("Card payments are currently disabled in gateway settings.");
  }
  if (params.method === "upi" && !rzpConfig.enableUpi) {
    throw new Error("UPI payments are currently disabled in gateway settings.");
  }

  const preferStripeForCard =
    params.method === "card" &&
    !rzpConfig.enabled &&
    Boolean(process.env.STRIPE_SECRET_KEY?.trim());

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

  if (rzpConfig.enabled && rzpConfig.keyId && rzpConfig.keySecret) {
    const rzpOrder = await createRazorpayOrder({
      keyId: rzpConfig.keyId,
      keySecret: rzpConfig.keySecret,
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
      merchantName: rzpConfig.merchantName,
      themeColor: rzpConfig.themeColor,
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
    merchantName: rzpConfig.merchantName,
    themeColor: rzpConfig.themeColor,
    amountMinorUnits: params.amountMinorUnits,
    currency: params.currency,
  };
}
