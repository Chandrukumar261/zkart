import { listProducts } from "@zkart/core/catalog-repo";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsAdminClient } from "@/components/admin/products-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await requireAdminPage("products:read");
  const products = await listProducts({ includeArchived: true });

  return (
    <AdminShell
      title="Products"
      subtitle="Manage catalog items, pricing, and product availability."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <ProductsAdminClient
        initialProducts={products}
        canWrite={hasPermission(session, "products:write")}
        canArchive={hasPermission(session, "products:archive")}
      />
    </AdminShell>
  );
}
