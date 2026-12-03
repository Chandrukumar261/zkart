import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";

const AddressesPayloadSchema = z.object({
  addresses: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      recipient: z.string(),
      line1: z.string(),
      city: z.string(),
      postalCode: z.string(),
      country: z.string(),
      isDefault: z.boolean(),
    }),
  ),
});

export async function PUT(request: Request) {
  const body: unknown = await request.json();
  const parsed = AddressesPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid address book payload" }, { status: 400 });
  }

  await prisma.user.update({
    where: { email: "alex.rivera@zkart.global" },
    data: { addressesJson: JSON.stringify(parsed.data.addresses) },
  });

  return NextResponse.json({ ok: true });
}
