import { listCategories, listProducts } from "@zkart/core/catalog-repo";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { CategoriesAdminClient } from "@/components/admin/categories-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const session = await requireAdminPage("products:read");
  const [categories, products] = await Promise.all([
    listCategories({ includeInactive: true }),
    listProducts({ includeArchived: true }),
  ]);

  const counts: Record<string, number> = {};
  for (const product of products) {
    counts[product.category] = (counts[product.category] ?? 0) + 1;
  }

  return (
    <AdminShell
      title="Categories"
      subtitle="Create, edit, upload images for, and organize store product categories."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <CategoriesAdminClient
        initialCategories={categories}
        productCountsByCategory={counts}
        canWrite={hasPermission(session, "products:write")}
        canArchive={hasPermission(session, "products:archive")}
      />
    </AdminShell>
  );
}
