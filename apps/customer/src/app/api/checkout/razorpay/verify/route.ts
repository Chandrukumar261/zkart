import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import {
  getRazorpayConfig,
  verifyRazorpayPaymentSignature,
} from "@zkart/core/payment-gateway";

const VerifySchema = z.object({
  orderNumber: z.string().min(4),
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(8),
});

export async function POST(request: Request) {
  const body: unknown = await request.json();
  const parsed = VerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Missing Razorpay payment confirmation fields." },
      { status: 400 },
    );
  }

  const {
    orderNumber,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = parsed.data;

  const rzpConfig = await getRazorpayConfig();
  const valid = verifyRazorpayPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    secret: rzpConfig.keySecret,
  });

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid Razorpay payment signature." },
      { status: 400 },
    );
  }

  await prisma.order.updateMany({
    where: {
      orderNumber,
      paymentIntentId: razorpay_order_id,
    },
    data: {
      status: "paid",
      paymentProvider: "razorpay",
      paymentIntentId: razorpay_payment_id,
    },
  });

  await prisma.webhookEvent.create({
    data: {
      provider: "razorpay",
      eventType: "payment.captured",
      externalId: razorpay_payment_id,
      status: "processed",
      payloadSummary: `Verified Razorpay payment ${razorpay_payment_id} for order ${orderNumber}`,
    },
  });

  return NextResponse.json({
    verified: true,
    orderNumber,
    paymentId: razorpay_payment_id,
  });
}
