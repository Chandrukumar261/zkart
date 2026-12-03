import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { listProducts } from "@zkart/core/catalog-repo";
import type { ModelArchetype, Product3DConfig } from "@zkart/core/catalog-types";
import { requireAdminApi } from "@/lib/admin-auth";

const CreateProductSchema = z.object({
  title: z.string().min(2).max(120),
  subtitle: z.string().min(2).max(180).optional(),
  description: z.string().min(4).max(1500).optional(),
  sku: z.string().min(3).max(40),
  category: z.string().min(2).max(60),
  hsCode: z.string().min(4).max(20),
  originCountry: z.string().min(2).max(4).default("US"),
  weightGrams: z.number().int().positive().default(1200),
  priceUsdCents: z.number().int().positive(),
  isFeatured: z.boolean().default(false),
  archetype: z.enum([
    "headphones",
    "desk-lamp",
    "smart-speaker",
    "espresso-machine",
    "chronograph-watch",
    "ergonomic-chair",
  ]),
});

const PatchProductSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  isArchived: z.boolean().optional(),
  title: z.string().min(2).max(120).optional(),
  subtitle: z.string().min(2).max(180).optional(),
  description: z.string().min(4).max(1500).optional(),
  category: z.string().min(2).max(60).optional(),
  hsCode: z.string().min(4).max(20).optional(),
  originCountry: z.string().min(2).max(4).optional(),
  weightGrams: z.number().int().positive().optional(),
  priceUsdCents: z.number().int().positive().optional(),
  isFeatured: z.boolean().optional(),
});

const DeleteProductSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export async function GET() {
  const auth = await requireAdminApi("products:read");
  if (!auth.ok) return auth.response;

  const products = await listProducts({ includeArchived: true });
  return NextResponse.json(products);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  try {
    const json: unknown = await request.json();
    const parsed = CreateProductSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product payload" },
        { status: 400 },
      );
    }

    const {
      title,
      subtitle,
      description,
      sku,
      category,
      hsCode,
      originCountry,
      weightGrams,
      priceUsdCents,
      isFeatured,
      archetype,
    } = parsed.data;

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const threeD: Product3DConfig = {
      archetype: archetype as ModelArchetype,
      glbUrl: null,
      usdzUrl: null,
      dimensionsCm: "22.0 × 18.0 × 14.0 cm",
      polyCount: "21,000 tris (Draco)",
      dracoSizeMb: "1.6 MB",
      hotspots: [
        {
          id: "hs-primary",
          label: "Precision Housing",
          detail: "Machined enclosure engineered for international shipping.",
          position: [0.45, 0.35, 0.25],
        },
      ],
      finishes: [
        {
          id: "anodized-carbon",
          name: "Anodized Carbon",
          primaryColor: "#26292e",
          secondaryColor: "#52525b",
          accentColor: "#1d4ed8",
          metalness: 0.72,
          roughness: 0.32,
          priceDeltaCents: 0,
          skuSuffix: "CRB",
        },
        {
          id: "mineral-silver",
          name: "Mineral Silver",
          primaryColor: "#cbd5e1",
          secondaryColor: "#334155",
          accentColor: "#1d4ed8",
          metalness: 0.85,
          roughness: 0.24,
          priceDeltaCents: 2000,
          skuSuffix: "SLV",
        },
      ],
    };

    const stockByHub = {
      "US-East": 25,
      "EU-Central": 20,
      "APAC-SG": 15,
      "IN-MUM": 10,
    };

    const created = await prisma.product.create({
      data: {
        slug,
        sku: sku.trim().toUpperCase(),
        title: title.trim(),
        subtitle: subtitle?.trim() || `Global ${category} hardware edition`,
        description:
          description?.trim() ||
          `${title.trim()} configured for international fulfillment under HS ${hsCode}.`,
        category: category.trim(),
        hsCode: hsCode.trim(),
        originCountry: originCountry.trim().toUpperCase(),
        weightGrams,
        priceUsdCents,
        isFeatured,
        has3D: true,
        hasAR: true,
        isArchived: false,
        threeDJson: JSON.stringify(threeD),
        stockByHubJson: JSON.stringify(stockByHub),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorEmail: auth.session.email,
        actorRole: auth.session.role,
        action: "products:create",
        resource: created.sku,
        detail: `Created '${created.title}' ($${(created.priceUsdCents / 100).toFixed(2)})`,
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        slug: created.slug,
        sku: created.sku,
        title: created.title,
        subtitle: created.subtitle,
        description: created.description,
        category: created.category,
        hsCode: created.hsCode,
        originCountry: created.originCountry,
        weightGrams: created.weightGrams,
        priceUsdCents: created.priceUsdCents,
        rating: created.rating,
        reviewCount: created.reviewCount,
        isFeatured: created.isFeatured,
        has3D: created.has3D,
        hasAR: created.hasAR,
        isArchived: created.isArchived,
        threeD,
        stockByHub,
        updatedAt: created.updatedAt.toISOString(),
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create product (SKU may already exist)" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  const json: unknown = await request.json();
  const parsed = PatchProductSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product update payload" },
      { status: 400 },
    );
  }

  const requiredPerm =
    parsed.data.isArchived !== undefined ? "products:archive" : "products:write";
  const auth = await requireAdminApi(requiredPerm);
  if (!auth.ok) return auth.response;

  const { ids, ...fields } = parsed.data;
  const updateData: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) {
      updateData[k] = v;
    }
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "No fields provided to update" }, { status: 400 });
  }

  await prisma.product.updateMany({
    where: { id: { in: ids } },
    data: updateData,
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action:
        parsed.data.isArchived !== undefined
          ? parsed.data.isArchived
            ? "products:archive"
            : "products:restore"
          : "products:update",
      resource: `${ids.length} product(s)`,
      detail: `Updated fields: ${Object.keys(updateData).join(", ")}`,
    },
  });

  return NextResponse.json({ ok: true, updatedCount: ids.length });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi("products:archive");
  if (!auth.ok) return auth.response;

  const json: unknown = await request.json();
  const parsed = DeleteProductSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide product IDs to permanently delete" },
      { status: 400 },
    );
  }

  const existing = await prisma.product.findMany({
    where: { id: { in: parsed.data.ids } },
    select: { id: true, sku: true, title: true },
  });

  if (existing.length === 0) {
    return NextResponse.json({ error: "Products not found" }, { status: 404 });
  }

  await prisma.product.deleteMany({
    where: { id: { in: parsed.data.ids } },
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "products:delete_permanent",
      resource: existing.map((p) => p.sku).join(", "),
      detail: `Permanently deleted ${existing.length} product(s): ${existing
        .map((p) => p.title)
        .join(", ")}`,
    },
  });

  return NextResponse.json({ ok: true, deletedCount: existing.length });
}
