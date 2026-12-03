import Link from "next/link";
import Image from "next/image";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { prisma } from "@zkart/core/prisma";
import { getCustomerSession } from "@/lib/customer-auth";
import { AccountShell } from "@/components/account/account-shell";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  await ensureSeeded();
  const session = await getCustomerSession();
  const user = await prisma.user.findUnique({
    where: { email: session.email },
  });
  const recentOrders = user
    ? await prisma.order.findMany({
        where: { customerEmail: user.email },
        orderBy: { createdAt: "desc" },
        take: 3,
      })
    : [];
  const openReturns = user
    ? await prisma.returnRequest.count({
        where: { customerEmail: user.email },
      })
    : 0;

  const activeName = user?.fullName ?? session.fullName;

  return (
    <AccountShell
      title={`Welcome back, ${activeName}`}
      subtitle="Manage global shipments, localized tax invoices, saved 3D finishes, profile avatar, and account settings."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 shadow-sm">
        <div className="flex items-center gap-4">
          {user?.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt={activeName}
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 rounded-full border-2 border-[var(--accent-cobalt)] object-cover"
            />
          ) : (
            <div className="bg-brand-gradient flex h-14 w-14 items-center justify-center rounded-full text-base font-bold text-white">
              {activeName
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase())
                .join("")}
            </div>
          )}
          <div>
            <p className="font-display text-base font-bold">{activeName}</p>
            <p className="text-xs text-[var(--ink-slate)]">{session.email}</p>
          </div>
        </div>
        <Link
          href="/account/settings"
          className="bg-brand-gradient rounded-md px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
        >
          Account Settings & Avatar
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-md border border-[var(--border-hairline)] bg-white p-4">
          <p className="text-xs text-[var(--ink-slate)]">Orders Placed</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-bold">
            {recentOrders.length}
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-hairline)] bg-white p-4">
          <p className="text-xs text-[var(--ink-slate)]">Loyalty Credits</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-bold">
            {user?.loyaltyPoints ?? 1420} pts
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-hairline)] bg-white p-4">
          <p className="text-xs text-[var(--ink-slate)]">Active RMA Requests</p>
          <p className="tabular-nums mt-1 font-display text-2xl font-bold">
            {openReturns}
          </p>
        </div>
      </div>

      <section className="mt-8 rounded-md border border-[var(--border-hairline)] bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="text-xs font-medium text-[var(--accent-cobalt)] hover:underline"
          >
            View all orders
          </Link>
        </div>

        <div className="mt-4 divide-y divide-[var(--border-hairline)]">
          {recentOrders.map((ord) => (
            <div
              key={ord.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div>
                <p className="font-semibold text-[var(--ink-carbon)]">
                  {ord.orderNumber}
                </p>
                <p className="text-[var(--ink-slate)]">
                  {ord.carrier} · Tracking {ord.trackingNumber}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="rounded bg-[var(--surface-stone)] px-2 py-0.5 font-medium capitalize">
                  {ord.status.replace("_", " ")}
                </span>
                <span className="tabular-nums font-semibold">
                  {ord.displayTotalFormatted}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-md border border-[var(--border-hairline)] bg-white p-5 text-xs">
        <h2 className="font-display text-base font-semibold">
          Identity & Notification Preferences
        </h2>
        <p className="mt-1 text-[var(--ink-slate)]">
          Account: <strong>{session.email}</strong> · Auth provider:{" "}
          <strong>
            {session.isClerkActive
              ? "Clerk Global Auth (Live)"
              : "Local Workspace Preview (Clerk SDK ready)"}
          </strong>
        </p>
      </section>
    </AccountShell>
  );
}
