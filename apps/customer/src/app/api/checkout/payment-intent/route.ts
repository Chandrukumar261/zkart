import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { getRegion } from "@zkart/core/i18n";
import {
  computeCurrencyMinorUnits,
  type PaymentMethodCode,
} from "@zkart/core/payments";
import {
  createGatewayIntent,
  getRazorpayConfig,
} from "@zkart/core/payment-gateway";

const CheckoutSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  shippingAddress: z.object({
    line1: z.string().min(2),
    city: z.string().min(1),
    postalCode: z.string().min(1),
    country: z.string().min(2),
  }),
  locale: z.string().min(2),
  currency: z.string().min(3),
  shippingCarrier: z.string().min(2),
  shippingUsdCents: z.number().int().nonnegative(),
  taxUsdCents: z.number().int().nonnegative(),
  dutyUsdCents: z.number().int().nonnegative(),
  discountUsdCents: z.number().int().nonnegative().default(0),
  paymentMethod: z.enum(["card", "upi", "cod"]),
  upiId: z.string().trim().max(100).optional(),
  idempotencyKey: z.string().min(6),
  displayTotalFormatted: z.string().min(1),
  items: z
    .array(
      z.object({
        sku: z.string(),
        title: z.string(),
        finishName: z.string(),
        quantity: z.number().int().positive(),
        unitPriceUsdCents: z.number().int().positive(),
      }),
    )
    .min(1),
});

export async function POST(request: Request) {
  await ensureSeeded();

  const body: unknown = await request.json();
  const parsed = CheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const rzpCfg = await getRazorpayConfig();
  const isLiveRzp = Boolean(rzpCfg.enabled && rzpCfg.keyId && rzpCfg.keySecret);
  if (
    data.paymentMethod === "upi" &&
    !isLiveRzp &&
    (!data.upiId || !data.upiId.includes("@"))
  ) {
    return NextResponse.json(
      { error: "Enter a valid UPI ID (for example, name@okicici)." },
      { status: 400 },
    );
  }

  const rawSubtotal = data.items.reduce(
    (sum, item) => sum + item.unitPriceUsdCents * item.quantity,
    0,
  );
  const netMerchandise = Math.max(0, rawSubtotal - data.discountUsdCents);
  const totalUsdCents =
    netMerchandise +
    data.shippingUsdCents +
    data.taxUsdCents +
    data.dutyUsdCents;

  const region = getRegion(data.locale);
  const currencyMinorUnits = computeCurrencyMinorUnits(totalUsdCents, region);

  const orderNumber = `ZKT-2026-${Math.floor(1100 + Math.random() * 8800)}`;
  let gatewayResult;
  try {
    gatewayResult = await createGatewayIntent({
      orderNumber,
      amountMinorUnits: currencyMinorUnits,
      currency: data.currency,
      method: data.paymentMethod as PaymentMethodCode,
      idempotencyKey: data.idempotencyKey,
      upiId: data.upiId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment gateway error." },
      { status: 400 },
    );
  }

  const trackingNumber = `${data.shippingCarrier.startsWith("DHL") ? "DHL" : "FDX"}-${Math.floor(
    1000000000 + Math.random() * 8999999999,
  )}`;

  const orderStatus =
    data.paymentMethod === "cod"
      ? "cod_pending"
      : gatewayResult.mode === "live_razorpay"
        ? "awaiting_payment"
        : "paid";

  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId: "usr_demo_global_01",
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      shippingAddressJson: JSON.stringify(data.shippingAddress),
      locale: data.locale,
      currency: data.currency,
      status: orderStatus,
      subtotalUsdCents: netMerchandise,
      shippingUsdCents: data.shippingUsdCents,
      taxUsdCents: data.taxUsdCents,
      dutyUsdCents: data.dutyUsdCents,
      totalUsdCents,
      displayTotalFormatted: data.displayTotalFormatted,
      carrier: data.shippingCarrier,
      trackingNumber,
      paymentProvider: gatewayResult.provider,
      paymentMethod: data.paymentMethod,
      paymentIntentId: gatewayResult.intentId,
      itemsJson: JSON.stringify(data.items),
    },
  });

  const debitAccount =
    data.paymentMethod === "cod"
      ? "receivable:cash_on_delivery"
      : `clearing:${gatewayResult.provider}_${data.paymentMethod}`;

  await prisma.ledgerEntry.createMany({
    data: [
      {
        orderId: order.id,
        entryType: "debit",
        account: debitAccount,
        amountUsdCents: totalUsdCents,
        currency: data.currency,
        reference: gatewayResult.intentId,
      },
      {
        orderId: order.id,
        entryType: "credit",
        account: "revenue:merchandise_shipping",
        amountUsdCents: netMerchandise + data.shippingUsdCents,
        currency: data.currency,
        reference: orderNumber,
      },
      {
        orderId: order.id,
        entryType: "credit",
        account: "liability:tax_duty",
        amountUsdCents: data.taxUsdCents + data.dutyUsdCents,
        currency: data.currency,
        reference: orderNumber,
      },
    ],
  });

  const eventType =
    data.paymentMethod === "cod"
      ? "cod.order_confirmed"
      : gatewayResult.mode === "live_razorpay"
        ? "razorpay.order_created"
        : "payment_intent.succeeded";
  const summary =
    data.paymentMethod === "cod"
      ? `Cash on Delivery confirmed (${data.displayTotalFormatted}) for ${orderNumber}`
      : gatewayResult.mode === "live_razorpay"
        ? `Razorpay order ${gatewayResult.razorpayOrderId} awaiting customer authorization (${orderNumber})`
        : data.paymentMethod === "upi"
          ? `Razorpay UPI (${data.upiId}) settled ${data.displayTotalFormatted} for ${orderNumber}`
          : `${gatewayResult.provider.toUpperCase()} Card settled ${data.displayTotalFormatted} (${data.currency}) for ${orderNumber}`;

  await prisma.webhookEvent.create({
    data: {
      provider: gatewayResult.provider,
      eventType,
      externalId: gatewayResult.intentId,
      status: "processed",
      payloadSummary: summary,
    },
  });

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: orderStatus,
    paymentMethod: data.paymentMethod,
    paymentProvider: gatewayResult.provider,
    paymentIntentId: gatewayResult.intentId,
    mode: gatewayResult.mode,
    razorpayOrderId: gatewayResult.razorpayOrderId,
    razorpayKeyId: gatewayResult.razorpayKeyId,
    merchantName: gatewayResult.merchantName,
    themeColor: gatewayResult.themeColor,
    amountMinorUnits: gatewayResult.amountMinorUnits,
    currency: gatewayResult.currency ?? data.currency,
  });
}
