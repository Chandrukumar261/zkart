import Link from "next/link";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await requireAdminPage("analytics:read");
  await ensureSeeded();

  const [orders, productCount, customers, auditLogs] = await Promise.all([
    prisma.order.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.product.count({ where: { isArchived: false } }),
    prisma.user.findMany({
      where: { role: "customer" },
      orderBy: { loyaltyPoints: "desc" },
    }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const gmvUsdCents = orders.reduce((sum, o) => sum + o.totalUsdCents, 0);
  const gmvFormatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(gmvUsdCents / 100);
  const vipCount = customers.filter((c) => c.crmStage === "vip").length;

  return (
    <AdminShell
      title="Dashboard"
      subtitle="Revenue, customer pipeline, orders, and team activity."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Total Revenue</p>
          <p className="text-brand-gradient tabular-nums font-mono mt-1 text-2xl font-bold">
            {gmvFormatted}
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">CRM Contacts</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold">
            {customers.length}{" "}
            <span className="text-xs font-semibold text-[var(--accent-violet)]">
              ({vipCount} VIP)
            </span>
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Active Products</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold">
            {productCount}
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Orders</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold">
            {orders.length}
          </p>
        </div>
      </div>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">
              Customer Pipeline
            </h2>
            <Link
              href="/crm"
              className="text-xs font-semibold text-[var(--accent-cobalt)] hover:underline"
            >
              Open CRM
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[var(--border-hairline)]">
            {customers.slice(0, 5).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[var(--ink-carbon)]">
                    {c.fullName}
                  </p>
                  <p className="text-[var(--ink-slate)]">
                    {c.company || c.email}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-right">
                  <span className="rounded-full bg-[var(--accent-violet)]/12 px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--accent-violet)]">
                    {c.crmStage.replace("_", " ")}
                  </span>
                  <span className="tabular-nums font-mono text-[var(--ink-slate)]">
                    {c.loyaltyPoints} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">
              Recent Orders
            </h2>
            <Link
              href="/orders"
              className="text-xs font-semibold text-[var(--accent-cobalt)] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[var(--border-hairline)]">
            {orders.slice(0, 5).map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <div>
                  <p className="font-mono font-semibold">{o.orderNumber}</p>
                  <p className="text-[var(--ink-slate)]">
                    {o.customerName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular-nums font-mono font-semibold">
                    {o.displayTotalFormatted}
                  </p>
                  <p className="capitalize text-[var(--ink-slate)]">
                    {o.status.replace("_", " ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6">
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">
              Recent Activity
            </h2>
            <Link
              href="/integrations"
              className="text-xs font-semibold text-[var(--accent-cobalt)] hover:underline"
            >
              Full log
            </Link>
          </div>
          <div className="mt-4 divide-y divide-[var(--border-hairline)]">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <span className="font-medium text-[var(--ink-carbon)]">
                  {log.detail}
                </span>
                <span className="text-[11px] text-[var(--ink-slate)]">
                  {log.actorEmail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
