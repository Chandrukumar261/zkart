import { listCategories } from "@zkart/core/catalog-repo";
import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductCreateForm } from "@/components/admin/product-create-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const session = await requireAdminPage("products:write");
  const categories = await listCategories({ includeInactive: true });

  return (
    <AdminShell
      title="Create Product"
      subtitle="Add a product with category, selling price & MRP, stock quantity, uploaded images, and tags."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <ProductCreateForm categories={categories} />
    </AdminShell>
  );
}
