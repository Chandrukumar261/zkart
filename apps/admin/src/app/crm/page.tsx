import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { CrmClient, type CrmContactView } from "@/components/admin/crm-client";

export const dynamic = "force-dynamic";

export default async function AdminCrmPage() {
  const session = await requireAdminPage("analytics:read");
  await ensureSeeded();

  const [customers, orders, returns, telemetry] = await Promise.all([
    prisma.user.findMany({
      where: { role: "customer" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.returnRequest.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.customerTelemetry.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
  ]);

  const contacts: CrmContactView[] = customers.map((c) => {
    const custOrders = orders.filter((o) => o.customerEmail === c.email);
    const custReturns = returns.filter((r) => r.customerEmail === c.email);
    const custSignals = telemetry.filter((t) => t.customerEmail === c.email);
    const ltvUsdCents = custOrders.reduce((s, o) => s + o.totalUsdCents, 0);
    let addressCount = 0;
    try {
      addressCount = (JSON.parse(c.addressesJson) as unknown[]).length;
    } catch {
      addressCount = 0;
    }

    return {
      id: c.id,
      email: c.email,
      fullName: c.fullName,
      phone: c.phone,
      company: c.company,
      crmStage: c.crmStage as CrmContactView["crmStage"],
      crmOwner: c.crmOwner,
      crmTags: c.crmTags,
      crmNotes: c.crmNotes,
      loyaltyPoints: c.loyaltyPoints,
      preferredCurrency: c.preferredCurrency,
      addressCount,
      orderCount: custOrders.length,
      returnsCount: custReturns.length,
      signalsCount: custSignals.length,
      ltvUsdCents,
      lastContactAt: (c.lastContactAt ?? c.updatedAt).toISOString(),
      recentOrders: custOrders.slice(0, 5).map((o) => ({
        orderNumber: o.orderNumber,
        status: o.status,
        totalFormatted: o.displayTotalFormatted,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  });

  const canWrite =
    session.role === "org:admin" ||
    session.role === "org:support" ||
    session.role === "org:warehouse_ops";

  return (
    <AdminShell
      title="Customers"
      subtitle="Manage customer relationships, stages, notes, and lifetime value."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <CrmClient
        initialContacts={contacts}
        staffName={session.fullName}
        canWrite={canWrite}
        isAdmin={session.role === "org:admin"}
      />
    </AdminShell>
  );
}
