import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { requireAdminApi } from "@/lib/admin-auth";

const CRM_STAGES = ["lead", "active", "vip", "at_risk"] as const;

const CreateContactSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(100),
  phone: z.string().max(40).optional().default(""),
  company: z.string().max(100).optional().default(""),
  crmStage: z.enum(CRM_STAGES).optional().default("lead"),
  crmOwner: z.string().max(80).optional().default("Elena Vance"),
  crmTags: z.string().max(160).optional().default(""),
  crmNotes: z.string().max(1000).optional().default(""),
});

const PatchContactSchema = z.object({
  id: z.string().min(1).optional(),
  ids: z.array(z.string().min(1)).optional(),
  fullName: z.string().min(2).max(100).optional(),
  phone: z.string().max(40).optional(),
  company: z.string().max(100).optional(),
  crmStage: z.enum(CRM_STAGES).optional(),
  crmOwner: z.string().max(80).optional(),
  crmTags: z.string().max(160).optional(),
  crmNotes: z.string().max(1000).optional(),
  loyaltyPoints: z.number().int().min(0).optional(),
});

const DeleteContactSchema = z.object({
  id: z.string().min(1),
});

function canEditCrm(role: string): boolean {
  return role === "org:admin" || role === "org:support" || role === "org:warehouse_ops";
}

export async function GET() {
  const auth = await requireAdminApi("analytics:read");
  if (!auth.ok) return auth.response;

  await ensureSeeded();

  const [customers, orders] = await Promise.all([
    prisma.user.findMany({
      where: { role: "customer" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const enriched = customers.map((c) => {
    const custOrders = orders.filter((o) => o.customerEmail === c.email);
    const ltvUsdCents = custOrders.reduce((s, o) => s + o.totalUsdCents, 0);
    return {
      id: c.id,
      email: c.email,
      fullName: c.fullName,
      phone: c.phone,
      company: c.company,
      crmStage: c.crmStage,
      crmOwner: c.crmOwner,
      crmTags: c.crmTags,
      crmNotes: c.crmNotes,
      loyaltyPoints: c.loyaltyPoints,
      orderCount: custOrders.length,
      ltvUsdCents,
      lastContactAt: c.lastContactAt?.toISOString() ?? null,
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("analytics:read");
  if (!auth.ok) return auth.response;
  if (!canEditCrm(auth.session.role)) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const body: unknown = await request.json();
  const parsed = CreateContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid contact details" },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "A contact with this email already exists." },
      { status: 409 },
    );
  }

  const created = await prisma.user.create({
    data: {
      email,
      fullName: parsed.data.fullName.trim(),
      role: "customer",
      phone: parsed.data.phone.trim(),
      company: parsed.data.company.trim(),
      crmStage: parsed.data.crmStage,
      crmOwner: parsed.data.crmOwner.trim() || auth.session.fullName,
      crmTags: parsed.data.crmTags.trim(),
      crmNotes: parsed.data.crmNotes.trim(),
      lastContactAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "crm:create_contact",
      resource: created.email,
      detail: `Added CRM contact ${created.fullName} (${created.crmStage})`,
    },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("analytics:read");
  if (!auth.ok) return auth.response;
  if (!canEditCrm(auth.session.role)) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const body: unknown = await request.json();
  const parsed = PatchContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  if (parsed.data.ids && parsed.data.ids.length > 0 && parsed.data.crmStage) {
    await prisma.user.updateMany({
      where: { id: { in: parsed.data.ids }, role: "customer" },
      data: { crmStage: parsed.data.crmStage, lastContactAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: "crm:bulk_stage",
        resource: `${parsed.data.ids.length} contacts`,
        detail: `Updated ${parsed.data.ids.length} contacts to ${parsed.data.crmStage}`,
      },
    });

    return NextResponse.json({ updatedCount: parsed.data.ids.length });
  }

  if (!parsed.data.id) {
    return NextResponse.json({ error: "Contact ID required" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
  if (!target || target.role !== "customer") {
    return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.fullName !== undefined ? { fullName: parsed.data.fullName.trim() } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone.trim() } : {}),
      ...(parsed.data.company !== undefined ? { company: parsed.data.company.trim() } : {}),
      ...(parsed.data.crmStage !== undefined ? { crmStage: parsed.data.crmStage } : {}),
      ...(parsed.data.crmOwner !== undefined ? { crmOwner: parsed.data.crmOwner.trim() } : {}),
      ...(parsed.data.crmTags !== undefined ? { crmTags: parsed.data.crmTags.trim() } : {}),
      ...(parsed.data.crmNotes !== undefined ? { crmNotes: parsed.data.crmNotes.trim() } : {}),
      ...(parsed.data.loyaltyPoints !== undefined ? { loyaltyPoints: parsed.data.loyaltyPoints } : {}),
      lastContactAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "crm:update_contact",
      resource: updated.email,
      detail: `Updated CRM profile for ${updated.fullName} (${updated.crmStage})`,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("analytics:read");
  if (!auth.ok) return auth.response;
  if (auth.session.role !== "org:admin") {
    return NextResponse.json({ error: "Only admins can remove contacts" }, { status: 403 });
  }

  const body: unknown = await request.json();
  const parsed = DeleteContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid contact ID" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
  if (!target || target.role !== "customer") {
    return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  }

  await prisma.user.delete({ where: { id: target.id } });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "crm:delete_contact",
      resource: target.email,
      detail: `Removed CRM contact ${target.fullName}`,
    },
  });

  return NextResponse.json({ deletedId: target.id });
}
