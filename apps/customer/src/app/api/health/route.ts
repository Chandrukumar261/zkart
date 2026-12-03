import { NextResponse } from "next/server";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { prisma } from "@zkart/core/prisma";

export async function GET() {
  await ensureSeeded();
  const [products, orders] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
  ]);
  return NextResponse.json({
    ok: true,
    orm: "prisma@7.10.1",
    database: "sqlite",
    counts: { products, orders },
  });
}
