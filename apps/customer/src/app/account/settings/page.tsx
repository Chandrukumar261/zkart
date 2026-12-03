import { ensureSeeded } from "@zkart/core/catalog-repo";
import { prisma } from "@zkart/core/prisma";
import { getCustomerSession } from "@/lib/customer-auth";
import { AccountShell } from "@/components/account/account-shell";
import type { AddressItem } from "@/components/account/addresses-client";
import {
  SettingsClient,
  type PaymentMethodItem,
} from "@/components/account/settings-client";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  await ensureSeeded();
  const session = await getCustomerSession();

  const [user, orders] = await Promise.all([
    prisma.user.findUnique({ where: { email: session.email } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const activeUser =
    user ??
    (await prisma.user.findUnique({
      where: { email: "alex.rivera@zkart.global" },
    }));

  const addresses: AddressItem[] = activeUser
    ? (JSON.parse(activeUser.addressesJson) as AddressItem[])
    : [];
  const paymentMethods: PaymentMethodItem[] = activeUser
    ? (JSON.parse(activeUser.paymentMethodsJson) as PaymentMethodItem[])
    : [];

  return (
    <AccountShell
      title="Account Settings"
      subtitle="Update your name, avatar, password, international addresses, saved payment methods, and orders."
    >
      <SettingsClient
        initialName={activeUser?.fullName ?? session.fullName}
        email={activeUser?.email ?? session.email}
        initialAvatarUrl={activeUser?.avatarUrl ?? null}
        initialHasPassword={Boolean(activeUser?.passwordHash)}
        initialAddresses={addresses}
        initialPayments={paymentMethods}
        recentOrders={orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          displayTotalFormatted: o.displayTotalFormatted,
          carrier: o.carrier,
          trackingNumber: o.trackingNumber,
          createdAt: o.createdAt.toISOString(),
        }))}
      />
    </AccountShell>
  );
}
