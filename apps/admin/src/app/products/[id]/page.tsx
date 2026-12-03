import { notFound } from "next/navigation";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import type { Product3DConfig, ProductDTO } from "@zkart/core/catalog-types";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductDetailAdmin } from "@/components/admin/product-detail-admin";

export const dynamic = "force-dynamic";

export default async function AdminProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const session = await requireAdminPage("products:read");
  await ensureSeeded();

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const row = await prisma.product.findUnique({ where: { id } });
  if (!row) {
    notFound();
  }

  const product: ProductDTO = {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    category: row.category,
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

  return (
    <AdminShell
      title={product.title}
      subtitle={`Manage SKU ${product.sku}, international HS customs metadata, and 3D assets.`}
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <ProductDetailAdmin
        product={product}
        canWrite={hasPermission(session, "products:write")}
        canArchive={hasPermission(session, "products:archive")}
        justCreated={query.created === "1"}
      />
    </AdminShell>
  );
}
