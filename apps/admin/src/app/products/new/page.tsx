import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductCreateForm } from "@/components/admin/product-create-form";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const session = await requireAdminPage("products:write");

  return (
    <AdminShell
      title="Create 3D Product"
      subtitle="Add a new international SKU with HS customs classification and PBR 3D viewer template."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <ProductCreateForm />
    </AdminShell>
  );
}
