import { ensureSeeded } from "@zkart/core/catalog-repo";
import { prisma } from "@zkart/core/prisma";
import { AccountShell } from "@/components/account/account-shell";
import { ReturnsClient } from "@/components/account/returns-client";

export const dynamic = "force-dynamic";

export default async function AccountReturnsPage() {
  await ensureSeeded();
  const [returnsRows, orderRows] = await Promise.all([
    prisma.returnRequest.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      select: { orderNumber: true },
    }),
  ]);

  return (
    <AccountShell
      title="Returns & Exchanges"
      subtitle="Submit a self-service RMA, generate prepaid return labels, or swap 3D hardware finishes."
    >
      <ReturnsClient
        initialReturns={returnsRows.map((r) => ({
          id: r.id,
          rmaNumber: r.rmaNumber,
          orderNumber: r.orderNumber,
          reason: r.reason,
          resolution: r.resolution,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        }))}
        orderNumbers={orderRows.map((o) => o.orderNumber)}
      />
    </AccountShell>
  );
}
