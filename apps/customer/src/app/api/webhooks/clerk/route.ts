import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { prisma } from "@zkart/core/prisma";

interface ClerkWebhookPayload {
  type: string;
  data: {
    id?: string;
    email_addresses?: { email_address: string }[];
    first_name?: string | null;
    last_name?: string | null;
  };
}

export async function POST(request: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CLERK_WEBHOOK_SECRET is not configured" },
      { status: 503 },
    );
  }

  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing Svix headers" }, { status: 400 });
  }

  const rawBody = await request.text();
  let evt: ClerkWebhookPayload;
  try {
    const wh = new Webhook(secret);
    evt = wh.verify(rawBody, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid Clerk signature" }, { status: 400 });
  }

  if (evt.type === "user.created" || evt.type === "user.updated") {
    const email = evt.data.email_addresses?.[0]?.email_address;
    const clerkUserId = evt.data.id;
    const fullName =
      [evt.data.first_name, evt.data.last_name].filter(Boolean).join(" ") ||
      "Zkart Member";

    if (email && clerkUserId) {
      await prisma.user.upsert({
        where: { email },
        update: { clerkUserId, fullName },
        create: {
          clerkUserId,
          email,
          fullName,
          role: "customer",
        },
      });
    }
  }

  await prisma.webhookEvent.create({
    data: {
      provider: "clerk",
      eventType: evt.type,
      externalId: svixId,
      status: "processed",
      payloadSummary: `Clerk event ${evt.type} for ${evt.data.id ?? "unknown"}`,
    },
  });

  return NextResponse.json({ received: true });
}
