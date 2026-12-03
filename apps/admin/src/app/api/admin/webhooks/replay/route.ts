import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

const ReplaySchema = z.object({
  provider: z.enum(["stripe", "dhl_express", "clerk", "razorpay"]),
  eventType: z.string().min(3).max(80),
  payloadSummary: z.string().min(4).max(240),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi("integrations:read");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = ReplaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook replay payload" }, { status: 400 });
  }

  const evt = await prisma.webhookEvent.create({
    data: {
      provider: parsed.data.provider,
      eventType: parsed.data.eventType,
      externalId: `dev_replay_${Date.now().toString(36)}`,
      status: "processed",
      payloadSummary: `[DEV REPLAY] ${parsed.data.payloadSummary}`,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "webhooks:dev_replay",
      resource: evt.externalId,
      detail: `Dispatched ${evt.provider} -> ${evt.eventType}`,
    },
  });

  return NextResponse.json(evt, { status: 201 });
}
