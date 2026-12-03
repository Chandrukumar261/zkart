import { ensureSeeded } from "@zkart/core/catalog-repo";
import { prisma } from "@zkart/core/prisma";
import { getCustomerSession } from "@/lib/customer-auth";
import { AccountShell } from "@/components/account/account-shell";
import {
  AddressesClient,
  type AddressItem,
} from "@/components/account/addresses-client";

export const dynamic = "force-dynamic";

export default async function AccountAddressesPage() {
  await ensureSeeded();
  const session = await getCustomerSession();
  const user = await prisma.user.findUnique({
    where: { email: session.email },
  });
  const addresses: AddressItem[] = user
    ? (JSON.parse(user.addressesJson) as AddressItem[])
    : [];

  return (
    <AccountShell
      title="Address Book & Wallet"
      subtitle="Manage cross-border delivery addresses and tokenized payment methods."
    >
      <AddressesClient initialAddresses={addresses} />
    </AccountShell>
  );
}
