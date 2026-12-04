import { listCategories, listProducts } from "@zkart/core/catalog-repo";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsAdminClient } from "@/components/admin/products-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await requireAdminPage("products:read");
  const [products, categories] = await Promise.all([
    listProducts({ includeArchived: true }),
    listCategories({ includeInactive: true }),
  ]);

  return (
    <AdminShell
      title="Products"
      subtitle="Manage catalog items, pricing, stock, categories, images, and tags."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <ProductsAdminClient
        initialProducts={products}
        initialCategories={categories}
        canWrite={hasPermission(session, "products:write")}
        canArchive={hasPermission(session, "products:archive")}
      />
    </AdminShell>
  );
}
