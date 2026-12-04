import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import type { ModelArchetype, Product3DConfig } from "@zkart/core/catalog-types";
import { requireAdminApi } from "@/lib/admin-auth";

const ImportItemSchema = z.object({
  title: z.string().min(2).max(120),
  sku: z.string().min(3).max(40),
  category: z.string().min(2).max(60).default("Audio"),
  audience: z.enum(["mens", "womens", "unisex"]).default("unisex"),
  isNewArrival: z.boolean().default(true),
  hsCode: z.string().min(4).max(20).default("8518.30.20"),
  priceUsdCents: z.number().int().positive(),
  compareAtUsdCents: z.number().int().positive().nullable().optional(),
  images: z.array(z.string().min(1)).max(12).default([]),
  tags: z.array(z.string().min(1).max(40)).max(50).default([]),
  stockByHub: z.record(z.string().min(1), z.number().int().nonnegative()).optional(),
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

const BulkImportSchema = z.object({
  items: z.array(ImportItemSchema).min(1).max(50),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi("products:write");
  if (!auth.ok) return auth.response;

  const body: unknown = await request.json();
  const parsed = BulkImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid import payload" },
      { status: 400 },
    );
  }

  let importedCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];

  for (const item of parsed.data.items) {
    try {
      const sku = item.sku.trim().toUpperCase();
      const existing = await prisma.product.findUnique({ where: { sku } });
      if (existing) {
        skippedCount += 1;
        errors.push(`${sku}: SKU already exists (skipped)`);
        continue;
      }

      const slugBase = item.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

      const threeD: Product3DConfig = {
        archetype: item.archetype as ModelArchetype,
        glbUrl: null,
        usdzUrl: null,
        dimensionsCm: "20.0 × 16.0 × 12.0 cm",
        polyCount: "22,000 tris (Draco)",
        dracoSizeMb: "1.5 MB",
        hotspots: [
          {
            id: "hs-imported",
            label: "Imported 3D Mesh",
            detail: `Auto-configured ${item.category} hardware assembly.`,
            position: [0.4, 0.3, 0.2],
          },
        ],
        finishes: [
          {
            id: "obsidian-matte",
            name: "Obsidian Matte",
            primaryColor: "#1f2937",
            secondaryColor: "#111827",
            accentColor: "#3b82f6",
            metalness: 0.68,
            roughness: 0.34,
            priceDeltaCents: 0,
            skuSuffix: "OBS",
          },
        ],
      };

      await prisma.product.create({
        data: {
          slug,
          sku,
          title: item.title.trim(),
          subtitle: `Imported ${item.audience} ${item.category} listing`,
          description: `${item.title.trim()} bulk-imported under HS ${item.hsCode}.`,
          category: item.category,
          audience: item.audience,
          collectionTag:
            item.audience === "mens"
              ? "atelier-mens"
              : item.audience === "womens"
                ? "atelier-womens"
                : "studio-core",
          isNewArrival: item.isNewArrival,
          hsCode: item.hsCode,
          originCountry: "US",
          weightGrams: 1100,
          priceUsdCents: item.priceUsdCents,
          compareAtUsdCents: item.compareAtUsdCents ?? null,
          imagesJson: JSON.stringify(item.images ?? []),
          tagsJson: JSON.stringify(
            Array.from(
              new Set(
                (item.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
              ),
            ),
          ),
          threeDJson: JSON.stringify(threeD),
          stockByHubJson: JSON.stringify(
            item.stockByHub ?? {
              "US-East": 20,
              "EU-Central": 20,
              "APAC-SG": 15,
              "IN-MUM": 10,
            },
          ),
        },
      });
      importedCount += 1;
    } catch {
      skippedCount += 1;
      errors.push(`${item.sku}: unexpected database error`);
    }
  }

  await prisma.auditLog.create({
    data: {
      actorEmail: auth.session.email,
      actorRole: auth.session.role,
      action: "products:bulk_import",
      resource: `${importedCount} imported`,
      detail: `Bulk import finished: ${importedCount} created, ${skippedCount} skipped`,
    },
  });

  return NextResponse.json({ importedCount, skippedCount, errors });
}
