import { NextResponse } from "next/server";
import { prisma } from "@zkart/core/prisma";
import {
  getRazorpayConfig,
  verifyRazorpayWebhookSignature,
} from "@zkart/core/payment-gateway";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        notes?: { orderNumber?: string };
      };
    };
  };
}

export async function POST(request: Request) {
  const rzpConfig = await getRazorpayConfig();
  const webhookSecret = rzpConfig.webhookSecret.trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Razorpay webhook secret is not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing x-razorpay-signature header." },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  const valid = verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    webhookSecret,
  });
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature." },
      { status: 400 },
    );
  }

  const parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  const eventType = parsed.event ?? "payment.captured";
  const entity = parsed.payload?.payment?.entity;
  const paymentId = entity?.id ?? `rzp_evt_${Date.now()}`;
  const razorpayOrderId = entity?.order_id;
  const orderNumber = entity?.notes?.orderNumber;

  if (eventType === "payment.captured" || eventType === "order.paid") {
    if (razorpayOrderId || orderNumber) {
      await prisma.order.updateMany({
        where: {
          OR: [
            ...(razorpayOrderId ? [{ paymentIntentId: razorpayOrderId }] : []),
            ...(orderNumber ? [{ orderNumber }] : []),
          ],
        },
        data: {
          status: "paid",
          paymentProvider: "razorpay",
        },
      });
    }
  }

  await prisma.webhookEvent.create({
    data: {
      provider: "razorpay",
      eventType,
      externalId: paymentId,
      status: "processed",
      payloadSummary: `Razorpay webhook ${eventType} (${orderNumber ?? paymentId})`,
    },
  });

  return NextResponse.json({ received: true });
}
