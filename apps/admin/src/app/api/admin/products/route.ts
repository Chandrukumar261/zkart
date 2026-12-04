import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { listProducts, mapRowToProduct } from "@zkart/core/catalog-repo";
import type { ModelArchetype, Product3DConfig } from "@zkart/core/catalog-types";
import { requireAdminApi } from "@/lib/admin-auth";

const StockByHubSchema = z.record(z.string().min(1), z.number().int().nonnegative());

const CreateProductSchema = z.object({
  title: z.string().min(2).max(120),
  subtitle: z.string().max(180).optional(),
  description: z.string().max(2500).optional(),
  sku: z.string().min(3).max(40),
  category: z.string().min(1).max(60),
  audience: z.enum(["mens", "womens", "unisex"]).default("unisex"),
  isNewArrival: z.boolean().default(true),
  hsCode: z.string().min(2).max(20).default("6205.20.00"),
  originCountry: z.string().min(2).max(4).default("IN"),
  weightGrams: z.number().int().positive().default(500),
  priceUsdCents: z.number().int().positive(),
  compareAtUsdCents: z.number().int().positive().nullable().optional(),
  images: z.array(z.string().min(1)).max(12).default([]),
  tags: z.array(z.string().min(1).max(40)).max(50).default([]),
  stockByHub: StockByHubSchema.optional(),
  isFeatured: z.boolean().default(false),
  archetype: z
    .enum([
      "headphones",
      "desk-lamp",
      "smart-speaker",
      "espresso-machine",
      "chronograph-watch",
      "ergonomic-chair",
    ])
    .default("smart-speaker"),
});

const PatchProductSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
  isArchived: z.boolean().optional(),
  title: z.string().min(2).max(120).optional(),
  subtitle: z.string().max(180).optional(),
  description: z.string().max(2500).optional(),
  category: z.string().min(1).max(60).optional(),
  audience: z.enum(["mens", "womens", "unisex"]).optional(),
  isNewArrival: z.boolean().optional(),
  hsCode: z.string().min(2).max(20).optional(),
  originCountry: z.string().min(2).max(4).optional(),
  weightGrams: z.number().int().positive().optional(),
  priceUsdCents: z.number().int().positive().optional(),
  compareAtUsdCents: z.number().int().positive().nullable().optional(),
  images: z.array(z.string().min(1)).max(12).optional(),
  tags: z.array(z.string().min(1).max(40)).max(50).optional(),
  stockByHub: StockByHubSchema.optional(),
  isFeatured: z.boolean().optional(),
});

const DeleteProductSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

function sanitizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const clean = raw.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

async function ensureCategoryExists(categoryName: string) {
  const trimmed = categoryName.trim();
  if (!trimmed) return;
  const slug =
    trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `cat-${Date.now().toString(36)}`;
  const existingByName = await prisma.category.findUnique({ where: { name: trimmed } });
  if (existingByName) return;
  const existingBySlug = await prisma.category.findUnique({ where: { slug } });
  if (existingBySlug) return;
  await prisma.category.create({
    data: {
      name: trimmed,
      slug,
      description: "",
      imageUrl: "",
      sortOrder: 0,
      isActive: true,
    },
  });
}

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
      audience,
      isNewArrival,
      hsCode,
      originCountry,
      weightGrams,
      priceUsdCents,
      compareAtUsdCents,
      images,
      tags,
      stockByHub: rawStockByHub,
      isFeatured,
      archetype,
    } = parsed.data;

    const cleanTags = sanitizeTags(tags);
    const slugBase =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "product";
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
          label: "Studio Craftsmanship",
          detail: "Configured for global multi-hub fulfillment.",
          position: [0.45, 0.35, 0.25],
        },
      ],
      finishes: [
        {
          id: "anodized-carbon",
          name: "Default Edition",
          primaryColor: "#26292e",
          secondaryColor: "#52525b",
          accentColor: "#1d4ed8",
          metalness: 0.72,
          roughness: 0.32,
          priceDeltaCents: 0,
          skuSuffix: "STD",
        },
        {
          id: "mineral-silver",
          name: "Signature Finish",
          primaryColor: "#cbd5e1",
          secondaryColor: "#334155",
          accentColor: "#1d4ed8",
          metalness: 0.85,
          roughness: 0.24,
          priceDeltaCents: 0,
          skuSuffix: "SIG",
        },
      ],
    };

    const stockByHub: Record<string, number> = rawStockByHub && Object.keys(rawStockByHub).length > 0
      ? rawStockByHub
      : {
          "US-East": 10,
          "EU-Central": 10,
          "APAC-SG": 10,
          "IN-MUM": 25,
        };

    const collectionTag =
      audience === "mens"
        ? "atelier-mens"
        : audience === "womens"
          ? "atelier-womens"
          : "studio-core";

    await ensureCategoryExists(category);

    const created = await prisma.product.create({
      data: {
        slug,
        sku: sku.trim().toUpperCase(),
        title: title.trim(),
        subtitle: subtitle?.trim() || `${category.trim()} · ${audience}`,
        description:
          description?.trim() ||
          `${title.trim()} available in ${category.trim()}.`,
        category: category.trim(),
        audience,
        collectionTag,
        isNewArrival,
        hsCode: hsCode.trim(),
        originCountry: originCountry.trim().toUpperCase(),
        weightGrams,
        priceUsdCents,
        compareAtUsdCents: compareAtUsdCents ?? null,
        imagesJson: JSON.stringify(images),
        tagsJson: JSON.stringify(cleanTags),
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
        detail: `Created '${created.title}' ($${(created.priceUsdCents / 100).toFixed(2)}) in ${created.category}`,
      },
    });

    return NextResponse.json(mapRowToProduct(created), { status: 201 });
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

  const { ids, images, tags, stockByHub, ...fields } = parsed.data;
  const updateData: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) {
      updateData[k] = v;
    }
  }
  if (fields.category) {
    await ensureCategoryExists(fields.category);
  }
  if (fields.audience) {
    updateData.collectionTag =
      fields.audience === "mens"
        ? "atelier-mens"
        : fields.audience === "womens"
          ? "atelier-womens"
          : "studio-core";
  }
  if (images !== undefined) {
    updateData.imagesJson = JSON.stringify(images);
  }
  if (tags !== undefined) {
    updateData.tagsJson = JSON.stringify(sanitizeTags(tags));
  }
  if (stockByHub !== undefined) {
    updateData.stockByHubJson = JSON.stringify(stockByHub);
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
