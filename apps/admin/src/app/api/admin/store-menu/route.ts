import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import {
  DEFAULT_STORE_MENU_ITEMS,
  listStoreMenuItems,
} from "@zkart/core/catalog-repo";
import { requireAdminApi } from "@/lib/admin-auth";

const CreateMenuSchema = z.object({
  label: z.string().min(1).max(40),
  href: z.string().min(1).max(200),
  sortOrder: z.number().int().optional(),
  isVisible: z.boolean().default(true),
  openInNewTab: z.boolean().default(false),
});

const ResetMenuSchema = z.object({
  action: z.literal("reset_defaults"),
});

const PatchMenuSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(40).optional(),
  href: z.string().min(1).max(200).optional(),
  sortOrder: z.number().int().optional(),
  isVisible: z.boolean().optional(),
  openInNewTab: z.boolean().optional(),
});

const ReorderMenuSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

const DeleteMenuSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

function normalizeHref(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}

export async function GET() {
  const auth = await requireAdminApi("products:read");
  if (!auth.ok) return auth.response;

  const items = await listStoreMenuItems({ includeHidden: true });
  return NextResponse.json(items);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();

  const resetCheck = ResetMenuSchema.safeParse(json);
  if (resetCheck.success) {
    await prisma.storeMenuItem.deleteMany();
    for (const item of DEFAULT_STORE_MENU_ITEMS) {
      await prisma.storeMenuItem.upsert({
        where: { id: item.id },
        update: item,
        create: item,
      });
    }
    await prisma.auditLog.create({
      data: {
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: "store_menu:reset",
        resource: "store-menu",
        detail: "Restored default customer portal menu bar links.",
      },
    });
    const items = await listStoreMenuItems({ includeHidden: true });
    return NextResponse.json({ ok: true, items });
  }

  const parsed = CreateMenuSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid menu item" },
      { status: 400 },
    );
  }

  const currentItems = await listStoreMenuItems({ includeHidden: true });
  const nextOrder =
    parsed.data.sortOrder ??
    (currentItems.length > 0
      ? Math.max(...currentItems.map((i) => i.sortOrder)) + 1
      : 0);

  const created = await prisma.storeMenuItem.create({
    data: {
      label: parsed.data.label.trim(),
      href: normalizeHref(parsed.data.href),
      sortOrder: nextOrder,
      isVisible: parsed.data.isVisible,
      openInNewTab: parsed.data.openInNewTab,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "store_menu:create",
      resource: created.label,
      detail: `Added customer menu link '${created.label}' -> ${created.href}`,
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
  const parsed = PatchMenuSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid menu update" },
      { status: 400 },
    );
  }

  const { id, ...fields } = parsed.data;
  const updateData: Record<string, unknown> = {};
  if (fields.label !== undefined) updateData.label = fields.label.trim();
  if (fields.href !== undefined) updateData.href = normalizeHref(fields.href);
  if (fields.sortOrder !== undefined) updateData.sortOrder = fields.sortOrder;
  if (fields.isVisible !== undefined) updateData.isVisible = fields.isVisible;
  if (fields.openInNewTab !== undefined) updateData.openInNewTab = fields.openInNewTab;

  const updated = await prisma.storeMenuItem.update({
    where: { id },
    data: updateData,
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "store_menu:update",
      resource: updated.label,
      detail: `Updated customer menu link '${updated.label}'`,
    },
  });

  return NextResponse.json({
    ...updated,
    updatedAt: updated.updatedAt.toISOString(),
  });
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = ReorderMenuSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide orderedIds array" },
      { status: 400 },
    );
  }

  await Promise.all(
    parsed.data.orderedIds.map((id, idx) =>
      prisma.storeMenuItem.update({
        where: { id },
        data: { sortOrder: idx },
      }),
    ),
  );

  const items = await listStoreMenuItems({ includeHidden: true });
  return NextResponse.json({ ok: true, items });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = DeleteMenuSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide menu item IDs to remove" },
      { status: 400 },
    );
  }

  await prisma.storeMenuItem.deleteMany({
    where: { id: { in: parsed.data.ids } },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "store_menu:delete",
      resource: `${parsed.data.ids.length} item(s)`,
      detail: `Removed ${parsed.data.ids.length} customer menu link(s).`,
    },
  });

  return NextResponse.json({ ok: true });
}
