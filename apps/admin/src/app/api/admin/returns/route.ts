import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

const PatchReturnSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["label_issued", "approved", "inspected", "refunded", "rejected"]),
  refundUsdCents: z.number().int().nonnegative().optional(),
});

const DeleteReturnSchema = z.object({
  id: z.string().min(1),
});

export async function GET() {
  const auth = await requireAdminApi("orders:read");
  if (!auth.ok) return auth.response;

  const rows = await prisma.returnRequest.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(rows);
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("orders:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = PatchReturnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid return update" }, { status: 400 });
  }

  const updated = await prisma.returnRequest.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      ...(parsed.data.refundUsdCents !== undefined
        ? { refundUsdCents: parsed.data.refundUsdCents }
        : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "returns:update",
      resource: updated.rmaNumber,
      detail: `Set RMA status to '${updated.status}'`,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("orders:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = DeleteReturnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide RMA ID to delete" }, { status: 400 });
  }

  const existing = await prisma.returnRequest.findUnique({
    where: { id: parsed.data.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "RMA not found" }, { status: 404 });
  }

  await prisma.returnRequest.delete({ where: { id: existing.id } });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "returns:delete",
      resource: existing.rmaNumber,
      detail: `Deleted RMA record for order ${existing.orderNumber}`,
    },
  });

  return NextResponse.json({ ok: true });
}
