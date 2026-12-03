import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@zkart/core/prisma";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secrets are not configured" },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  const rawBody = await request.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    const intent = event.data.object as Stripe.PaymentIntent;
    await prisma.order.updateMany({
      where: { paymentIntentId: intent.id },
      data: { status: "paid" },
    });
  }

  await prisma.webhookEvent.create({
    data: {
      provider: "stripe",
      eventType: event.type,
      externalId: event.id,
      status: "processed",
      payloadSummary: `Stripe webhook ${event.type}`,
    },
  });

  return NextResponse.json({ received: true });
}
