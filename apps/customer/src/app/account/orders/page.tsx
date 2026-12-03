import { ensureSeeded } from "@zkart/core/catalog-repo";
import { prisma } from "@zkart/core/prisma";
import { AccountShell } from "@/components/account/account-shell";
import {
  OrdersClient,
  type OrderRecordView,
} from "@/components/account/orders-client";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string }>;
}) {
  await ensureSeeded();
  const params = await searchParams;
  const rows = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
  });

  const orders: OrderRecordView[] = rows.map((row) => ({
    id: row.id,
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    shippingAddress: JSON.parse(row.shippingAddressJson) as OrderRecordView["shippingAddress"],
    locale: row.locale,
    currency: row.currency,
    status: row.status,
    displayTotalFormatted: row.displayTotalFormatted,
    carrier: row.carrier,
    trackingNumber: row.trackingNumber,
    paymentProvider: row.paymentProvider,
    paymentMethod: row.paymentMethod,
    createdAt: row.createdAt.toISOString(),
    items: JSON.parse(row.itemsJson) as OrderRecordView["items"],
  }));

  return (
    <AccountShell
      title="Orders & Tax Invoices"
      subtitle="Track cross-border shipments, customs clearance milestones, and download localized PDF invoices."
    >
      <OrdersClient orders={orders} placedOrderNumber={params.placed} />
    </AccountShell>
  );
}
