import { prisma } from "./prisma";
import type {
  CategoryDTO,
  Product3DConfig,
  ProductAudience,
  ProductDTO,
  StoreMenuItemDTO,
} from "./catalog-types";

let seedPromise: Promise<void> | null = null;
let menuSeedPromise: Promise<void> | null = null;

export const DEFAULT_STORE_MENU_ITEMS: Array<{
  id: string;
  label: string;
  href: string;
  sortOrder: number;
  isVisible: boolean;
  openInNewTab: boolean;
}> = [
  {
    id: "menu_new_arrivals",
    label: "New Arrivals",
    href: "/collections/new-arrivals",
    sortOrder: 0,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "menu_mens",
    label: "Men's",
    href: "/collections/mens",
    sortOrder: 1,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "menu_womens",
    label: "Women's",
    href: "/collections/womens",
    sortOrder: 2,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "menu_collections",
    label: "Collections",
    href: "/collections",
    sortOrder: 3,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "menu_catalog",
    label: "Catalog",
    href: "/catalog",
    sortOrder: 4,
    isVisible: true,
    openInNewTab: false,
  },
  {
    id: "menu_portal",
    label: "Portal",
    href: "/account",
    sortOrder: 5,
    isVisible: true,
    openInNewTab: false,
  },
];

function safeJsonArray(raw: string | undefined | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function mapRowToProduct(row: {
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
  compareAtUsdCents?: number | null;
  imagesJson?: string;
  tagsJson?: string;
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
    compareAtUsdCents: row.compareAtUsdCents ?? null,
    images: safeJsonArray(row.imagesJson),
    tags: safeJsonArray(row.tagsJson),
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

export async function ensureStoreMenuInitialized(): Promise<void> {
  if (menuSeedPromise) {
    return menuSeedPromise;
  }

  menuSeedPromise = (async () => {
    const [count, initLog] = await Promise.all([
      prisma.storeMenuItem.count(),
      prisma.auditLog.count({ where: { action: "store_menu:init" } }),
    ]);

    if (count === 0 && initLog === 0) {
      for (const item of DEFAULT_STORE_MENU_ITEMS) {
        await prisma.storeMenuItem.upsert({
          where: { id: item.id },
          update: {},
          create: item,
        });
      }
      await prisma.auditLog.upsert({
        where: { id: "audit_store_menu_init" },
        update: {},
        create: {
          id: "audit_store_menu_init",
          actorEmail: "system@zkart.global",
          actorRole: "org:admin",
          action: "store_menu:init",
          resource: "store-menu",
          detail: "Initialized default customer portal navigation menu items.",
        },
      });
    }
  })().catch((err) => {
    menuSeedPromise = null;
    throw err;
  });

  return menuSeedPromise;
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

export async function listCategories(options?: {
  includeInactive?: boolean;
}): Promise<CategoryDTO[]> {
  await ensureSeeded();
  const rows = await prisma.category.findMany({
    where: options?.includeInactive ? undefined : { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.imageUrl,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function listStoreMenuItems(options?: {
  includeHidden?: boolean;
}): Promise<StoreMenuItemDTO[]> {
  await ensureSeeded();
  await ensureStoreMenuInitialized();
  const rows = await prisma.storeMenuItem.findMany({
    where: options?.includeHidden ? undefined : { isVisible: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    href: row.href,
    sortOrder: row.sortOrder,
    isVisible: row.isVisible,
    openInNewTab: row.openInNewTab,
    updatedAt: row.updatedAt.toISOString(),
  }));
}
