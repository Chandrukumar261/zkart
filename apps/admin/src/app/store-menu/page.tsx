import { listCategories, listStoreMenuItems } from "@zkart/core/catalog-repo";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { StoreMenuAdminClient } from "@/components/admin/store-menu-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminStoreMenuPage() {
  const session = await requireAdminPage("products:read");
  const [items, categories] = await Promise.all([
    listStoreMenuItems({ includeHidden: true }),
    listCategories({ includeInactive: false }),
  ]);

  return (
    <AdminShell
      title="Customer Menu Bar"
      subtitle="Add, remove, hide, or reorder navigation links shown in the Customer Portal header (New Arrivals, Men's, Women's, Categories)."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <StoreMenuAdminClient
        initialItems={items}
        categories={categories}
        canWrite={hasPermission(session, "products:write")}
      />
    </AdminShell>
  );
}
