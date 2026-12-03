import { prisma } from "@zkart/core/prisma";
import { hasPermission, requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { OrdersAdminClient } from "@/components/admin/orders-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await requireAdminPage("orders:read");
  const canReadLedger = hasPermission(session, "ledger:read");

  const [orders, returns, ledgerEntries] = await Promise.all([
    prisma.order.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.returnRequest.findMany({ orderBy: { createdAt: "desc" } }),
    canReadLedger
      ? prisma.ledgerEntry.findMany({ orderBy: { createdAt: "desc" }, take: 30 })
      : Promise.resolve([]),
  ]);

  return (
    <AdminShell
      title="Orders"
      subtitle="Track customer orders, returns, and payment records."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <OrdersAdminClient
        initialOrders={orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          customerEmail: o.customerEmail,
          currency: o.currency,
          status: o.status,
          totalUsdCents: o.totalUsdCents,
          displayTotalFormatted: o.displayTotalFormatted,
          carrier: o.carrier,
          trackingNumber: o.trackingNumber,
          paymentProvider: o.paymentProvider,
        }))}
        initialReturns={returns.map((r) => ({
          id: r.id,
          rmaNumber: r.rmaNumber,
          orderNumber: r.orderNumber,
          customerEmail: r.customerEmail,
          reason: r.reason,
          resolution: r.resolution,
          status: r.status,
        }))}
        ledgerEntries={ledgerEntries.map((l) => ({
          id: l.id,
          orderId: l.orderId,
          entryType: l.entryType,
          account: l.account,
          amountUsdCents: l.amountUsdCents,
          currency: l.currency,
          reference: l.reference,
        }))}
        canWrite={hasPermission(session, "orders:write")}
        canReadLedger={canReadLedger}
      />
    </AdminShell>
  );
}
