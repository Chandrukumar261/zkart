import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { createGatewayIntent, type PaymentMethodCode } from "@zkart/core/payments";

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
  paymentMethod: z.enum([
    "stripe_card",
    "apple_google_pay",
    "paypal",
    "razorpay_upi",
    "klarna",
  ]),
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

  const orderNumber = `ZKT-2026-${Math.floor(1100 + Math.random() * 8800)}`;
  const gatewayResult = await createGatewayIntent({
    orderNumber,
    amountMinorUnits: totalUsdCents,
    currency: data.currency,
    method: data.paymentMethod as PaymentMethodCode,
    idempotencyKey: data.idempotencyKey,
  });

  const trackingNumber = `${data.shippingCarrier.startsWith("DHL") ? "DHL" : "FDX"}-${Math.floor(
    1000000000 + Math.random() * 8999999999,
  )}`;

  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId: "usr_demo_global_01",
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      shippingAddressJson: JSON.stringify(data.shippingAddress),
      locale: data.locale,
      currency: data.currency,
      status: "paid",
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

  await prisma.ledgerEntry.createMany({
    data: [
      {
        orderId: order.id,
        entryType: "debit",
        account: `psp_clearing:${gatewayResult.provider}`,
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

  await prisma.webhookEvent.create({
    data: {
      provider: gatewayResult.provider,
      eventType: "payment_intent.succeeded",
      externalId: gatewayResult.intentId,
      status: "processed",
      payloadSummary: `Settled ${data.displayTotalFormatted} (${data.currency}) for ${orderNumber}`,
    },
  });

  return NextResponse.json({
    orderNumber: order.orderNumber,
    paymentProvider: gatewayResult.provider,
    paymentIntentId: gatewayResult.intentId,
    mode: gatewayResult.mode,
  });
}
