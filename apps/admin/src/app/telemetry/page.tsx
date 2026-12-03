import { prisma } from "@zkart/core/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { TelemetryClient } from "@/components/admin/telemetry-client";

export const dynamic = "force-dynamic";

export default async function AdminTelemetryPage() {
  const session = await requireAdminPage("analytics:read");
  const rows = await prisma.customerTelemetry.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return (
    <AdminShell
      title="Customer Activity"
      subtitle="Track product views, finish selections, and audience segments."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <TelemetryClient
        events={rows.map((r) => ({
          id: r.id,
          sessionId: r.sessionId,
          customerEmail: r.customerEmail,
          eventType: r.eventType,
          path: r.path,
          productTitle: r.productTitle,
          category: r.category,
          audience: r.audience,
          finishName: r.finishName,
          scrollDepth: r.scrollDepth,
          dwellSeconds: r.dwellSeconds,
          locale: r.locale,
          currency: r.currency,
          deviceType: r.deviceType,
          metadataJson: r.metadataJson,
          createdAt: r.createdAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}
