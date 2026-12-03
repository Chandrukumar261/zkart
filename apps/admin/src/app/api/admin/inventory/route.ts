import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

const InventoryPatchSchema = z.object({
  productId: z.string().min(1),
  hub: z.string().min(2),
  quantity: z.number().int().nonnegative(),
});

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("inventory:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = InventoryPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inventory update" }, { status: 400 });
  }

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const stock = JSON.parse(product.stockByHubJson) as Record<string, number>;
  stock[parsed.data.hub] = parsed.data.quantity;

  await prisma.product.update({
    where: { id: product.id },
    data: { stockByHubJson: JSON.stringify(stock) },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "inventory:adjust",
      resource: `${product.sku} @ ${parsed.data.hub}`,
      detail: `Set hub stock to ${parsed.data.quantity} units`,
    },
  });

  return NextResponse.json({ ok: true, stockByHub: stock });
}
