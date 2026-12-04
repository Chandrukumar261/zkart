import { NextResponse } from "next/server";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { ACTIVE_DB_BACKEND, prisma } from "@zkart/core/prisma";

export async function GET() {
  await ensureSeeded();
  const [products, orders] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
  ]);
  return NextResponse.json({
    ok: true,
    database: ACTIVE_DB_BACKEND,
    projectId: process.env.FIREBASE_PROJECT_ID || "zkarts-in-store",
    counts: { products, orders },
  });
}
