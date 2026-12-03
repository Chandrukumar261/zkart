import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { ADMIN_ROLES, requireAdminApi } from "@/lib/admin-auth";

const CreateUserSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(100),
  role: z.enum([
    "org:admin",
    "org:merchandiser",
    "org:warehouse_ops",
    "org:finance",
    "org:support",
  ]),
});

const PatchUserSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().min(2).max(100).optional(),
  role: z
    .enum([
      "org:admin",
      "org:merchandiser",
      "org:warehouse_ops",
      "org:finance",
      "org:support",
      "customer",
    ])
    .optional(),
});

const DeleteUserSchema = z.object({
  id: z.string().min(1),
});

export async function GET() {
  const auth = await requireAdminApi("integrations:read");
  if (!auth.ok) return auth.response;

  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json(users);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("integrations:read");
  if (!auth.ok) return auth.response;

  if (auth.session.role !== "org:admin") {
    return NextResponse.json(
      { error: "Only org:admin can provision new staff members." },
      { status: 403 },
    );
  }

  const body: unknown = await request.json();
  const parsed = CreateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid staff payload" },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 },
    );
  }

  const created = await prisma.user.create({
    data: {
      email,
      fullName: parsed.data.fullName.trim(),
      role: parsed.data.role,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "users:create_staff",
      resource: created.email,
      detail: `Provisioned staff account '${created.fullName}' with role ${created.role}`,
    },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("integrations:read");
  if (!auth.ok) return auth.response;

  if (auth.session.role !== "org:admin") {
    return NextResponse.json(
      { error: "Only org:admin can modify RBAC roles." },
      { status: 403 },
    );
  }

  const body: unknown = await request.json();
  const parsed = PatchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user update" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (
    target.email === auth.session.email &&
    parsed.data.role &&
    parsed.data.role !== "org:admin"
  ) {
    return NextResponse.json(
      { error: "You cannot demote your own active org:admin session." },
      { status: 400 },
    );
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.fullName ? { fullName: parsed.data.fullName.trim() } : {}),
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "users:update_role",
      resource: updated.email,
      detail: `Role set to '${updated.role}' (${
        ADMIN_ROLES.includes(updated.role as (typeof ADMIN_ROLES)[number])
          ? "Staff Permitted"
          : "Customer Blocked"
      })`,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("integrations:read");
  if (!auth.ok) return auth.response;

  if (auth.session.role !== "org:admin") {
    return NextResponse.json(
      { error: "Only org:admin can delete user accounts." },
      { status: 403 },
    );
  }

  const body: unknown = await request.json();
  const parsed = DeleteUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide user ID" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: parsed.data.id } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (target.email === auth.session.email) {
    return NextResponse.json(
      { error: "Cannot delete your own currently signed-in admin account." },
      { status: 400 },
    );
  }

  await prisma.user.delete({ where: { id: target.id } });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "users:delete",
      resource: target.email,
      detail: `Removed account '${target.fullName}' (${target.role})`,
    },
  });

  return NextResponse.json({ ok: true });
}
