import { listProducts } from "@zkart/core/catalog-repo";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { InventoryAdminClient } from "@/components/admin/inventory-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  const session = await requireAdminPage("inventory:read");
  const products = await listProducts({ includeArchived: false });

  return (
    <AdminShell
      title="Inventory"
      subtitle="Live stock levels across US, EU, APAC, and India hubs."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <InventoryAdminClient
        initialProducts={products}
        canWrite={hasPermission(session, "inventory:write")}
      />
    </AdminShell>
  );
}
