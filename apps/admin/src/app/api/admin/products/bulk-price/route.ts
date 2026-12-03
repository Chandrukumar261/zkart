import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

const BulkAdjustSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  priceDeltaPercent: z.number().min(-50).max(200).optional(),
  audience: z.enum(["mens", "womens", "unisex"]).optional(),
  isNewArrival: z.boolean().optional(),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = BulkAdjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bulk adjustment payload" }, { status: 400 });
  }

  const rows = await prisma.product.findMany({
    where: { id: { in: parsed.data.ids } },
  });

  for (const row of rows) {
    const nextPrice =
      parsed.data.priceDeltaPercent !== undefined
        ? Math.max(
            100,
            Math.round(
              row.priceUsdCents * (1 + parsed.data.priceDeltaPercent / 100),
            ),
          )
        : row.priceUsdCents;

    await prisma.product.update({
      where: { id: row.id },
      data: {
        priceUsdCents: nextPrice,
        ...(parsed.data.audience ? { audience: parsed.data.audience } : {}),
        ...(parsed.data.isNewArrival !== undefined
          ? { isNewArrival: parsed.data.isNewArrival }
          : {}),
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "products:bulk_adjust",
      resource: `${rows.length} product(s)`,
      detail: `Developer bulk action applied (priceDelta=${parsed.data.priceDeltaPercent ?? 0}%, audience=${parsed.data.audience ?? "unchanged"})`,
    },
  });

  return NextResponse.json({ ok: true, updatedCount: rows.length });
}
