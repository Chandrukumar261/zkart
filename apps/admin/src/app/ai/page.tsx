import { prisma } from "@zkart/core/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { AiCopilotClient } from "@/components/admin/ai-copilot-client";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  const session = await requireAdminPage("analytics:read");

  const [products, orders, telemetry] = await Promise.all([
    prisma.product.count({ where: { isArchived: false } }),
    prisma.order.count(),
    prisma.customerTelemetry.findMany({ take: 100 }),
  ]);

  const avgScroll =
    telemetry.length > 0
      ? Math.round(
          telemetry.reduce((s, t) => s + t.scrollDepth, 0) / telemetry.length,
        )
      : 0;

  return (
    <AdminShell
      title="AI Copilot"
      subtitle="Insights across customers, catalog, inventory, and orders."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <AiCopilotClient
        initialStats={{
          products,
          orders,
          telemetryEvents: telemetry.length,
          avgScroll,
        }}
      />
    </AdminShell>
  );
}
