import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { requireAdminApi } from "@/lib/admin-auth";

const CreateOrderSchema = z.object({
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  country: z.string().min(2),
  city: z.string().min(1),
  line1: z.string().min(2),
  postalCode: z.string().min(1),
  currency: z.string().min(3).default("USD"),
  carrier: z.string().min(2).default("DHL Express Worldwide"),
  totalUsdCents: z.number().int().positive(),
  itemTitle: z.string().min(2),
  itemSku: z.string().min(2),
  quantity: z.number().int().positive().default(1),
});

const UpdateOrdersSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  status: z.enum(["paid", "packed", "customs_cleared", "delivered", "refunded"]).optional(),
  carrier: z.string().min(2).optional(),
  trackingNumber: z.string().min(4).optional(),
});

const DeleteOrdersSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export async function GET() {
  const auth = await requireAdminApi("orders:read");
  if (!auth.ok) return auth.response;

  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(orders);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("orders:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = CreateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid manual order payload" },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const orderNumber = `ZKT-2026-${Math.floor(2000 + Math.random() * 7900)}`;
  const trackingNumber = `DHL-${Math.floor(1000000000 + Math.random() * 8999999999)}`;
  const displayTotalFormatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: d.currency,
  }).format(d.totalUsdCents / 100);

  const created = await prisma.order.create({
    data: {
      orderNumber,
      userId: "usr_manual_admin",
      customerEmail: d.customerEmail.toLowerCase(),
      customerName: d.customerName,
      shippingAddressJson: JSON.stringify({
        line1: d.line1,
        city: d.city,
        postalCode: d.postalCode,
        country: d.country,
      }),
      locale: "en-US",
      currency: d.currency,
      status: "paid",
      subtotalUsdCents: d.totalUsdCents,
      shippingUsdCents: 0,
      taxUsdCents: 0,
      dutyUsdCents: 0,
      totalUsdCents: d.totalUsdCents,
      displayTotalFormatted,
      carrier: d.carrier,
      trackingNumber,
      paymentProvider: "manual_b2b",
      paymentMethod: "invoice_wire",
      paymentIntentId: `manual_${orderNumber.toLowerCase()}`,
      itemsJson: JSON.stringify([
        {
          sku: d.itemSku,
          title: d.itemTitle,
          finishName: "Standard",
          quantity: d.quantity,
          unitPriceUsdCents: Math.round(d.totalUsdCents / d.quantity),
        },
      ]),
    },
  });

  await prisma.ledgerEntry.createMany({
    data: [
      {
        orderId: created.id,
        entryType: "debit",
        account: "receivable:manual_b2b",
        amountUsdCents: d.totalUsdCents,
        currency: d.currency,
        reference: orderNumber,
      },
      {
        orderId: created.id,
        entryType: "credit",
        account: "revenue:merchandise",
        amountUsdCents: d.totalUsdCents,
        currency: d.currency,
        reference: orderNumber,
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "orders:create_manual",
      resource: orderNumber,
      detail: `Created manual B2B order for ${d.customerEmail} (${displayTotalFormatted})`,
    },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("orders:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = UpdateOrdersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order update payload" }, { status: 400 });
  }

  const updateData: { status?: string; carrier?: string; trackingNumber?: string } = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.carrier !== undefined) updateData.carrier = parsed.data.carrier;
  if (parsed.data.trackingNumber !== undefined) {
    updateData.trackingNumber = parsed.data.trackingNumber;
  }

  await prisma.order.updateMany({
    where: { id: { in: parsed.data.ids } },
    data: updateData,
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "orders:update",
      resource: `${parsed.data.ids.length} order(s)`,
      detail: `Updated fields: ${Object.entries(updateData)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ")}`,
    },
  });

  return NextResponse.json({ ok: true, count: parsed.data.ids.length });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("orders:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = DeleteOrdersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide order IDs to delete" }, { status: 400 });
  }

  const targetOrders = await prisma.order.findMany({
    where: { id: { in: parsed.data.ids } },
    select: { id: true, orderNumber: true },
  });

  await prisma.ledgerEntry.deleteMany({
    where: { orderId: { in: parsed.data.ids } },
  });
  await prisma.order.deleteMany({
    where: { id: { in: parsed.data.ids } },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "orders:delete",
      resource: targetOrders.map((o) => o.orderNumber).join(", "),
      detail: `Deleted ${targetOrders.length} order(s) and linked ledger entries`,
    },
  });

  return NextResponse.json({ ok: true, deletedCount: targetOrders.length });
}
