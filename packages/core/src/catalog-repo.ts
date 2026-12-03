import { prisma } from "./prisma";
import type {
  Product3DConfig,
  ProductAudience,
  ProductDTO,
} from "./catalog-types";

let seedPromise: Promise<void> | null = null;

function mapRowToProduct(row: {
  id: string;
  slug: string;
  sku: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  audience: string;
  collectionTag: string;
  isNewArrival: boolean;
  hsCode: string;
  originCountry: string;
  weightGrams: number;
  priceUsdCents: number;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  has3D: boolean;
  hasAR: boolean;
  isArchived: boolean;
  threeDJson: string;
  stockByHubJson: string;
  updatedAt: Date;
}): ProductDTO {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    category: row.category,
    audience: (row.audience as ProductAudience) ?? "unisex",
    collectionTag: row.collectionTag ?? "studio-core",
    isNewArrival: row.isNewArrival ?? false,
    hsCode: row.hsCode,
    originCountry: row.originCountry,
    weightGrams: row.weightGrams,
    priceUsdCents: row.priceUsdCents,
    rating: row.rating,
    reviewCount: row.reviewCount,
    isFeatured: row.isFeatured,
    has3D: row.has3D,
    hasAR: row.hasAR,
    isArchived: row.isArchived,
    threeD: JSON.parse(row.threeDJson) as Product3DConfig,
    stockByHub: JSON.parse(row.stockByHubJson) as Record<string, number>,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Ensures the isolated Admin operator account exists for CRM login
 * while keeping the live catalog, categories, and customer list empty
 * until imported or created by the store owner.
 */
export async function ensureSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    const adminExists = await prisma.user.findUnique({
      where: { email: "ops.lead@zkart.global" },
    });
    if (!adminExists) {
      await prisma.user.create({
        data: {
          id: "usr_admin_ops_01",
          email: "ops.lead@zkart.global",
          fullName: "Elena Vance",
          role: "org:admin",
          preferredLocale: "en-US",
          preferredCurrency: "USD",
          loyaltyPoints: 0,
          addressesJson: "[]",
        },
      });
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });

  return seedPromise;
}

export async function listProducts(options?: {
  includeArchived?: boolean;
}): Promise<ProductDTO[]> {
  await ensureSeeded();
  const rows = await prisma.product.findMany({
    where: options?.includeArchived ? undefined : { isArchived: false },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "asc" }],
  });
  return rows.map(mapRowToProduct);
}

export async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
  await ensureSeeded();
  const row = await prisma.product.findUnique({ where: { slug } });
  if (!row || row.isArchived) return null;
  return mapRowToProduct(row);
}
