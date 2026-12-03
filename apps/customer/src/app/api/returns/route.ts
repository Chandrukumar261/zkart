import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

const CreateReturnSchema = z.object({
  orderNumber: z.string().min(4),
  reason: z.string().min(4),
  resolution: z.string().min(4),
});

export async function POST(request: Request) {
  const body: unknown = await request.json();
  const parsed = CreateReturnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid return request" }, { status: 400 });
  }

  const session = await getCustomerSession();
  const rmaNumber = `RMA-2026-${Math.floor(300 + Math.random() * 699)}`;
  const created = await prisma.returnRequest.create({
    data: {
      rmaNumber,
      orderNumber: parsed.data.orderNumber,
      customerEmail: session.email,
      reason: parsed.data.reason,
      resolution: parsed.data.resolution,
      status: "label_issued",
      refundUsdCents: 0,
    },
  });

  return NextResponse.json(
    {
      id: created.id,
      rmaNumber: created.rmaNumber,
      orderNumber: created.orderNumber,
      reason: created.reason,
      resolution: created.resolution,
      status: created.status,
      createdAt: created.createdAt.toISOString(),
    },
    { status: 201 },
  );
}
