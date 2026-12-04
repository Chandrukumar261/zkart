import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { listCategories } from "@zkart/core/catalog-repo";
import { requireAdminApi } from "@/lib/admin-auth";

const CreateCategorySchema = z.object({
  name: z.string().min(1).max(60),
  slug: z.string().min(1).max(80).optional(),
  description: z.string().max(300).default(""),
  imageUrl: z.string().default(""),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const PatchCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(60).optional(),
  slug: z.string().min(1).max(80).optional(),
  description: z.string().max(300).optional(),
  imageUrl: z.string().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
  renameProducts: z.boolean().optional(),
});

const DeleteCategorySchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

function toSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `cat-${Date.now().toString(36)}`
  );
}

export async function GET() {
  const auth = await requireAdminApi("products:read");
  if (!auth.ok) return auth.response;

  const categories = await listCategories({ includeInactive: true });
  return NextResponse.json(categories);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = CreateCategorySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid category data" },
      { status: 400 },
    );
  }

  const name = parsed.data.name.trim();
  const slug = toSlug(parsed.data.slug?.trim() || name);

  const dupName = await prisma.category.findUnique({ where: { name } });
  if (dupName) {
    return NextResponse.json(
      { error: `Category '${name}' already exists` },
      { status: 409 },
    );
  }

  const dupSlug = await prisma.category.findUnique({ where: { slug } });
  if (dupSlug) {
    return NextResponse.json(
      { error: `Slug '${slug}' is already used by another category` },
      { status: 409 },
    );
  }

  const created = await prisma.category.create({
    data: {
      name,
      slug,
      description: parsed.data.description.trim(),
      imageUrl: parsed.data.imageUrl.trim(),
      sortOrder: parsed.data.sortOrder,
      isActive: parsed.data.isActive,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "categories:create",
      resource: created.slug,
      detail: `Created category '${created.name}'`,
    },
  });

  return NextResponse.json(
    {
      ...created,
      updatedAt: created.updatedAt.toISOString(),
    },
    { status: 201 },
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = PatchCategorySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid category update" },
      { status: 400 },
    );
  }

  const { id, renameProducts, ...fields } = parsed.data;
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (fields.name !== undefined) updateData.name = fields.name.trim();
  if (fields.slug !== undefined) updateData.slug = toSlug(fields.slug);
  if (fields.description !== undefined) updateData.description = fields.description.trim();
  if (fields.imageUrl !== undefined) updateData.imageUrl = fields.imageUrl.trim();
  if (fields.sortOrder !== undefined) updateData.sortOrder = fields.sortOrder;
  if (fields.isActive !== undefined) updateData.isActive = fields.isActive;

  const updated = await prisma.category.update({
    where: { id },
    data: updateData,
  });

  if (renameProducts && fields.name && fields.name.trim() !== existing.name) {
    await prisma.product.updateMany({
      where: { category: existing.name },
      data: { category: fields.name.trim() },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "categories:update",
      resource: updated.slug,
      detail: `Updated category '${updated.name}'`,
    },
  });

  return NextResponse.json({
    ...updated,
    updatedAt: updated.updatedAt.toISOString(),
  });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("products:archive");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = DeleteCategorySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide category IDs to delete" },
      { status: 400 },
    );
  }

  await prisma.category.deleteMany({
    where: { id: { in: parsed.data.ids } },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "categories:delete",
      resource: `${parsed.data.ids.length} category(s)`,
      detail: `Deleted ${parsed.data.ids.length} category record(s).`,
    },
  });

  return NextResponse.json({ ok: true });
}
