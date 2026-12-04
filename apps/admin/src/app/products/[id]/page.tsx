import { notFound } from "next/navigation";
import { prisma } from "@zkart/core/prisma";
import {
  ensureSeeded,
  listCategories,
  mapRowToProduct,
} from "@zkart/core/catalog-repo";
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
  const [row, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    listCategories({ includeInactive: true }),
  ]);
  if (!row) {
    notFound();
  }

  const product = mapRowToProduct(row);

  return (
    <AdminShell
      title={product.title}
      subtitle={`Manage SKU ${product.sku}, pricing, stock, images, tags, and 3D assets.`}
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <ProductDetailAdmin
        product={product}
        categories={categories}
        canWrite={hasPermission(session, "products:write")}
        canArchive={hasPermission(session, "products:archive")}
        justCreated={query.created === "1"}
      />
    </AdminShell>
  );
}
