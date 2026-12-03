import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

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

  const session = await getCustomerSession();
  await prisma.user.upsert({
    where: { email: session.email },
    update: { addressesJson: JSON.stringify(parsed.data.addresses) },
    create: {
      email: session.email,
      fullName: session.fullName,
      role: "customer",
      addressesJson: JSON.stringify(parsed.data.addresses),
    },
  });

  return NextResponse.json({ ok: true });
}
